// ============================================
// 🕌 ISLAMIC (naye) — namaz / sehri-iftar / qibla / ayat / surah / hadith
//   .namaz Multan            (.namaz Dubai, UAE)
//   .sehri Lahore            (sehri + iftar time)
//   .qibla Karachi
//   .ayat  | .ayat 2:255     (Arabic + Urdu tarjuma + tilawat)
//   .surah 36 | .surah yaseen   (info + poori surah ki tilawat)
//   .hadith                  (Sahih Bukhari se random hadith, Urdu)
// ============================================
const { cmd } = require('../arslan');
const axios = require('axios');

const HTTP = { timeout: 20000, headers: { 'User-Agent': 'Mozilla/5.0' } };
const DEFAULT_CITY = 'Karachi';

function parsePlace(q) {
    const raw = String(q || '').trim();
    if (!raw) return { city: DEFAULT_CITY, country: 'Pakistan', isDefault: true };
    const [city, country] = raw.split(',').map(s => s.trim());
    return { city, country: country || 'Pakistan', isDefault: false };
}

async function getTimings(place) {
    // method=1 → University of Islamic Sciences, Karachi · school=1 → Hanafi Asr
    const url = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(place.city)}&country=${encodeURIComponent(place.country)}&method=1&school=1`;
    const r = await axios.get(url, HTTP);
    if (!r.data || r.data.code !== 200 || !r.data.data) throw new Error('city nahi mili');
    return r.data.data;
}

const to12 = (t) => {
    const [h, m] = String(t).split(' ')[0].split(':').map(Number);
    if (isNaN(h)) return t;
    return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

cmd({
    pattern: 'namaz',
    alias: ['prayertime', 'prayertimes', 'namaztime', 'salah', 'nimaz', 'azan'],
    desc: 'Aaj ke namaz ke auqaat: .namaz Multan',
    category: 'islamic',
    react: '🕌',
    filename: __filename
}, async (conn, mek, m, { q, reply }) => {
    const place = parsePlace(q);
    try {
        const d = await getTimings(place);
        const t = d.timings;
        const h = d.date.hijri;
        reply(
            `🕌 *Namaz ke Auqaat*\n📍 ${place.city}, ${place.country}\n📅 ${d.date.readable}  •  ${h.day} ${h.month.en} ${h.year} AH\n\n` +
            `🌙 Fajr      : *${to12(t.Fajr)}*\n` +
            `🌅 Tulu-e-Aftab : ${to12(t.Sunrise)}\n` +
            `☀️ Zuhr      : *${to12(t.Dhuhr)}*\n` +
            `🌤️ Asr       : *${to12(t.Asr)}*\n` +
            `🌇 Maghrib  : *${to12(t.Maghrib)}*\n` +
            `🌃 Isha      : *${to12(t.Isha)}*\n\n` +
            `_Hanafi (Karachi method)_` +
            (place.isDefault ? `\n\n💡 Apne shehar ke liye: *.namaz Multan*` : '')
        );
    } catch (e) {
        reply(`❌ "${place.city}" ke auqaat nahi mile. Shehar ka naam English me likhein, jaise:\n.namaz Lahore\n.namaz Dubai, UAE`);
    }
});

cmd({
    pattern: 'sehri',
    alias: ['iftar', 'sehriiftar', 'rozatime', 'sahur'],
    desc: 'Sehri aur iftar ka waqt: .sehri Lahore',
    category: 'islamic',
    react: '🌙',
    filename: __filename
}, async (conn, mek, m, { q, reply }) => {
    const place = parsePlace(q);
    try {
        const d = await getTimings(place);
        reply(
            `🌙 *Sehri / Iftar*\n📍 ${place.city}, ${place.country}\n📅 ${d.date.readable}\n\n` +
            `🍽️ Sehri khatam : *${to12(d.timings.Imsak)}*\n` +
            `🕌 Fajr azan      : ${to12(d.timings.Fajr)}\n` +
            `🌇 Iftar           : *${to12(d.timings.Maghrib)}*\n\n` +
            `🤲 *Sehri ki dua:* وَبِصَوْمِ غَدٍ نَّوَيْتُ مِنْ شَهْرِ رَمَضَانَ\n` +
            `🤲 *Iftar ki dua:* اَللّٰهُمَّ اِنِّی لَکَ صُمْتُ وَبِکَ اٰمَنْتُ وَعَلَیْکَ تَوَکَّلْتُ وَعَلٰی رِزْقِکَ اَفْطَرْتُ` +
            (place.isDefault ? `\n\n💡 Apne shehar ke liye: *.sehri Multan*` : '')
        );
    } catch (e) {
        reply(`❌ "${place.city}" ka waqt nahi mila. Example: .sehri Lahore`);
    }
});

cmd({
    pattern: 'qibla',
    alias: ['qiblah', 'qibladirection'],
    desc: 'Qibla ki simt: .qibla Karachi',
    category: 'islamic',
    react: '🧭',
    filename: __filename
}, async (conn, mek, m, { q, reply }) => {
    const place = parsePlace(q);
    try {
        const d = await getTimings(place);
        const { latitude, longitude } = d.meta;
        const r = await axios.get(`https://api.aladhan.com/v1/qibla/${latitude}/${longitude}`, HTTP);
        const deg = Number(r.data.data.direction);
        const dirs = ['North', 'North-East', 'East', 'South-East', 'South', 'South-West', 'West', 'North-West'];
        const urdu = ['Shimal', 'Shimal-Mashriq', 'Mashriq', 'Junoob-Mashriq', 'Junoob', 'Junoob-Maghrib', 'Maghrib', 'Shimal-Maghrib'];
        const i = Math.round(deg / 45) % 8;
        reply(
            `🧭 *Qibla ki Simt*\n📍 ${place.city}, ${place.country}\n\n` +
            `🕋 North se *${deg.toFixed(1)}°* (clockwise)\n➡️ Yani taqreeban *${dirs[i]}* (${urdu[i]})\n\n` +
            `💡 Phone ka compass kholein, ${deg.toFixed(0)}° ki taraf rukh karein.`
        );
    } catch (e) {
        reply(`❌ Qibla nahi nikal saka. Example: .qibla Karachi`);
    }
});

async function fetchAyah(ref) {
    const r = await axios.get(`https://api.alquran.cloud/v1/ayah/${ref}/editions/quran-uthmani,ur.jalandhry,ar.alafasy`, HTTP);
    if (!r.data || r.data.code !== 200) throw new Error('ayat nahi mili');
    const [ar, ur, audio] = r.data.data;
    return { ar, ur, audio };
}

cmd({
    pattern: 'ayat',
    alias: ['ayah', 'quran', 'aayat'],
    desc: 'Quran ki ayat (tarjuma + tilawat): .ayat ya .ayat 2:255',
    category: 'islamic',
    react: '📖',
    filename: __filename
}, async (conn, mek, m, { q, reply, from }) => {
    let ref = String(q || '').trim().replace(/\s+/g, ':');
    if (ref && !/^\d{1,3}:\d{1,3}$/.test(ref)) return reply('📖 *Usage:*\n.ayat — koi bhi ayat\n.ayat 2:255 — Surah 2, Ayat 255 (Ayat-ul-Kursi)');
    if (!ref) ref = String(1 + Math.floor(Math.random() * 6236));
    try {
        const { ar, ur, audio } = await fetchAyah(ref);
        await reply(
            `📖 *${ar.surah.englishName}* (${ar.surah.name}) — ${ar.surah.number}:${ar.numberInSurah}\n\n` +
            `${ar.text}\n\n` +
            `🇵🇰 *Tarjuma:* ${ur.text}`
        );
        if (audio && audio.audio) {
            await conn.sendMessage(from, { audio: { url: audio.audio }, mimetype: 'audio/mpeg', ptt: false }, { quoted: mek }).catch(() => {});
        }
    } catch (e) {
        reply('❌ Ayat nahi mil saki. Sahi number likhein, jaise .ayat 2:255');
    }
});

let surahList = null;
async function findSurah(q) {
    const n = parseInt(q, 10);
    if (n >= 1 && n <= 114) return n;
    if (!surahList) surahList = (await axios.get('https://api.alquran.cloud/v1/surah', HTTP)).data.data;
    const norm = (s) => String(s).toLowerCase().replace(/^(al|an|ar|as|at|ad|az|ash)[-\s]?/, '').replace(/[^a-z]/g, '').replace(/ee/g, 'i').replace(/aa/g, 'a').replace(/oo/g, 'u');
    const want = norm(q);
    const hit = surahList.find(s => norm(s.englishName) === want) || surahList.find(s => norm(s.englishName).startsWith(want) || want.startsWith(norm(s.englishName)));
    return hit ? hit.number : null;
}

cmd({
    pattern: 'surah',
    alias: ['sura', 'surat', 'tilawat'],
    desc: 'Surah ki info + poori tilawat: .surah 36 / .surah yaseen',
    category: 'islamic',
    react: '📗',
    filename: __filename
}, async (conn, mek, m, { q, reply, from }) => {
    if (!q) return reply('📗 *Usage:* .surah 36  ya  .surah yaseen\n(1 se 114 tak)');
    try {
        const n = await findSurah(q);
        if (!n) return reply('❌ Ye surah nahi mili. Number likhein (1-114), jaise .surah 67');
        const s = (await axios.get(`https://api.alquran.cloud/v1/surah/${n}`, HTTP)).data.data;
        await reply(
            `📗 *Surah ${s.englishName}* (${s.name})\n\n` +
            `🔢 Number: ${s.number}\n📜 Ayaat: ${s.numberOfAyahs}\n🕋 ${s.revelationType === 'Meccan' ? 'Makki' : 'Madani'}\n💬 Matlab: ${s.englishNameTranslation}\n\n` +
            `🎧 Tilawat (Mishary Alafasy) aa rahi hai...`
        );
        await conn.sendMessage(from, {
            audio: { url: `https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/${n}.mp3` },
            mimetype: 'audio/mpeg', ptt: false,
        }, { quoted: mek });
    } catch (e) {
        reply('❌ Surah abhi nahi aa saki, thori der baad try karein.');
    }
});

cmd({
    pattern: 'hadith',
    alias: ['hadees', 'hadis', 'bukhari'],
    desc: 'Sahih Bukhari se hadith (Urdu): .hadith ya .hadith 1',
    category: 'islamic',
    react: '📚',
    filename: __filename
}, async (conn, mek, m, { q, reply }) => {
    const want = parseInt(q, 10);
    const base = 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions';
    for (let attempt = 0; attempt < 4; attempt++) {
        const n = want > 0 ? want : 1 + Math.floor(Math.random() * 7500);
        for (const ed of ['urd-bukhari', 'eng-bukhari']) {
            try {
                const d = (await axios.get(`${base}/${ed}/${n}.min.json`, HTTP)).data;
                const h = d && d.hadiths && d.hadiths[0];
                if (h && h.text && h.text.trim()) {
                    return reply(`📚 *Sahih Bukhari — Hadith ${h.hadithnumber || n}*\n\n${h.text.trim().slice(0, 3000)}`);
                }
            } catch (e) { /* agla try */ }
        }
        if (want > 0) break;
    }
    reply(want > 0 ? '❌ Ye hadith number nahi mila.' : '❌ Abhi hadith nahi aa saki, thori der baad try karein.');
});
