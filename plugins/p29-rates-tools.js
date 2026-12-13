// ============================================
// 📊 RATE commands (masti) + 🧰 chhote tools + 🕌 azkaar
// ============================================
const { cmd } = require('../arslan');
const axios = require('axios');

const bare = (j) => String(j || '').split('@')[0].split(':')[0];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const bar = (p) => '█'.repeat(Math.round(p / 10)) + '░'.repeat(10 - Math.round(p / 10));

// ───────── RATES ─────────
const RATES = [
    ['cuterate', ['cute', 'cutemeter'], '🥰', 'Cute', ['Bilkul teddy bear 🧸', 'Haye itna cute 😍', 'Thora sa cute 🙂']],
    ['smartrate', ['smart', 'aqalmand'], '🧠', 'Smart', ['Einstein ka bhai 🧪', 'Theek thaak dimagh 🙂', 'Dimagh ghar bhool aaya 😂']],
    ['beautyrate', ['beauty', 'khoobsurat'], '🌸', 'Khoobsurti', ['Chand ka tukra 🌙', 'Mashallah 🌸', 'Filter laga lo 😂']],
    ['handsomerate', ['handsome', 'smartboy'], '😎', 'Handsome', ['Hero number 1 🦸', 'Acha khasa 😎', 'Mummy ko pasand 😂']],
    ['lazyrate', ['lazy', 'susti'], '🦥', 'Susti', ['Bistar ka badshah 🛏️', 'Thora sust 🦥', 'Bohat active 🏃']],
    ['hotrate', ['hotmeter', 'garam'], '🔥', 'Hotness', ['Aag laga di 🔥', 'Garam chai jaisa ☕', 'Thanda pani 🧊']],
    ['angerrate', ['gussarate', 'anger'], '😡', 'Gussa', ['Jwalamukhi 🌋', 'Naak par gussa 😤', 'Bilkul thanda 🧊']],
    ['luckrate', ['luck', 'qismatrate'], '🍀', 'Qismat', ['Lottery lag jayegi 💰', 'Theek hai 🍀', 'Aaj ghar par raho 😂']],
    ['foodierate', ['foodie', 'bhookarate'], '🍔', 'Foodie', ['Biryani ka dushman 🍛', 'Khane ka shauqeen 😋', 'Diet par hai 🥗']],
    ['sigmarate', ['sigma', 'alpharate'], '🗿', 'Sigma', ['Asli sigma 🗿', 'Aadha sigma 😎', 'Beta male 😂']],
    ['chaprirate', ['chapri', 'chaprimeter'], '🕺', 'Chapri', ['Full chapri 🕺', 'Thora sa chapri 😅', 'Bilkul shareef 😇']],
    ['kanjoosrate', ['kanjoos', 'kanjoosmeter'], '💸', 'Kanjoosi', ['Chai bhi nahi pilata ☕❌', 'Thora kanjoos 💸', 'Dil ka ameer 💖']],
    ['dramarate', ['drama', 'dramebaaz'], '🎭', 'Drama', ['Star Plus ki heroine 🎭', 'Thora drama 😅', 'Bilkul seedha 😇']],
];
for (const [pattern, alias0, react, label, lines] of RATES) {
    const alias = alias0.filter(a => a !== 'drama'); // .drama video command hai
    cmd({ pattern, alias, desc: `${react} ${label} meter: .${pattern} @x`, category: 'fun', react, filename: __filename },
    async (conn, mek, m, ctx) => {
        const t = (ctx.mentionedJid && ctx.mentionedJid[0]) || (m.quoted && m.quoted.sender) || ctx.sender;
        const p = Math.floor(Math.random() * 101);
        const line = p >= 70 ? lines[0] : p >= 35 ? lines[1] : lines[2];
        await conn.sendMessage(ctx.from, {
            text: `${react} *${label} Meter*\n\n👤 @${bare(t)}\n${bar(p)} *${p}%*\n\n${line}`,
            mentions: [t],
        }, { quoted: mek });
    });
}

// ───────── TEXT STYLE TOOLS ─────────
const mapChars = (text, fn) => Array.from(text).map(fn).join('');
const STYLES = {
    smallcaps: { alias: ['sc', 'tinycaps'], fn: (s) => mapChars(s.toLowerCase(), c => ({ a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' }[c] || c)) },
    bubble: { alias: ['circle', 'bubbletext'], fn: (s) => mapChars(s, c => { const k = c.charCodeAt(0); if (k >= 97 && k <= 122) return String.fromCodePoint(0x24D0 + k - 97); if (k >= 65 && k <= 90) return String.fromCodePoint(0x24B6 + k - 65); if (k >= 49 && k <= 57) return String.fromCodePoint(0x2460 + k - 49); if (c === '0') return '⓪'; return c; }) },
    square: { alias: ['boxtext', 'squaretext'], fn: (s) => mapChars(s.toUpperCase(), c => { const k = c.charCodeAt(0); return k >= 65 && k <= 90 ? String.fromCodePoint(0x1F130 + k - 65) : c; }) },
    strike: { alias: ['strikethrough', 'cut'], fn: (s) => mapChars(s, c => c === ' ' ? c : c + '\u0336') },
    underline: { alias: ['ul', 'underlinetext'], fn: (s) => mapChars(s, c => c === ' ' ? c : c + '\u0332') },
};
for (const [pattern, { alias, fn }] of Object.entries(STYLES)) {
    cmd({ pattern, alias, desc: `Text style: .${pattern} hello`, category: 'text', react: '✨', filename: __filename },
    async (conn, mek, m, { q, reply }) => {
        const text = String(q || (m.quoted && m.quoted.body) || '').trim();
        if (!text) return reply(`✨ Usage: .${pattern} Professor\n(ya kisi message ko reply kar ke .${pattern})`);
        reply(fn(text));
    });
}

// ───────── SMALL TOOLS ─────────
function tool(pattern, alias, desc, usage, fn) {
    cmd({ pattern, alias, desc, category: 'tools', react: '🧰', filename: __filename }, async (conn, mek, m, { q, reply }) => {
        const text = String(q || (m.quoted && m.quoted.body) || '').trim();
        if (!text) return reply(`🧰 Usage: ${usage}`);
        try { reply(fn(text)); } catch (e) { reply('❌ Ye text convert nahi ho saka.'); }
    });
}
tool('urlencode', ['encodeurl', 'urlenc'], 'Text ko URL ke qabil banao', '.urlencode Assalam o Alaikum', (t) => encodeURIComponent(t));
tool('urldecode', ['decodeurl', 'urldec'], 'URL wala text wapis parho', '.urldecode Assalam%20o%20Alaikum', (t) => decodeURIComponent(t));
tool('tohex', ['hex', 'texttohex'], 'Text → hex', '.tohex hello', (t) => Buffer.from(t, 'utf8').toString('hex'));
tool('fromhex', ['dehex', 'hextotext'], 'Hex → text', '.fromhex 68656c6c6f', (t) => {
    const h = t.replace(/[^0-9a-f]/gi, '');
    if (!h || h.length % 2) throw new Error('bad hex');
    return Buffer.from(h, 'hex').toString('utf8');
});

cmd({ pattern: 'yesno', alias: ['hanyanahi', 'yn'], desc: 'Kisi sawal ka haan / nahi jawab: .yesno kya aaj barish hogi?', category: 'fun', react: '🎱', filename: __filename },
async (conn, mek, m, { q, reply }) => {
    if (!q) return reply('🎱 Sawal poochho: .yesno kya main pass ho jaunga?');
    reply(`❓ ${q}\n\n🎱 Jawab: *${pick(['HAAN ✅', 'NAHI ❌', 'Bilkul haan 💯', 'Hargiz nahi 🙅', 'Shayad 🤔', 'Insha Allah 🤲', 'Pehle kaam karo 😂'])}*`);
});

// ───────── 🕌 AZKAAR ─────────
cmd({ pattern: 'durood', alias: ['darood', 'duroodibrahimi', 'salawat'], desc: 'Durood-e-Ibrahimi', category: 'islamic', react: '🌹', filename: __filename },
async (conn, mek, m, { reply }) => {
    reply(
        '🌹 *Durood-e-Ibrahimi*\n\n' +
        'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ\n' +
        'اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ\n\n' +
        '🇵🇰 *Tarjuma:* Aye Allah! Rehmat nazil farma Muhammad ﷺ par aur Aal-e-Muhammad par, jaise tune rehmat nazil farmayi Ibrahim (AS) par aur Aal-e-Ibrahim par, beshak tu tareef wala buzurgi wala hai. ' +
        'Aye Allah! Barkat nazil farma Muhammad ﷺ par aur Aal-e-Muhammad par, jaise tune barkat nazil farmayi Ibrahim (AS) par aur Aal-e-Ibrahim par, beshak tu tareef wala buzurgi wala hai.'
    );
});

cmd({ pattern: 'istighfar', alias: ['astaghfirullah', 'tauba', 'toba'], desc: 'Istighfar ke kalimaat', category: 'islamic', react: '🤲', filename: __filename },
async (conn, mek, m, { reply }) => {
    reply(
        '🤲 *Istighfar*\n\n' +
        'أَسْتَغْفِرُ اللّٰهَ رَبِّي مِنْ كُلِّ ذَنْبٍ وَأَتُوبُ إِلَيْهِ\n\n' +
        '🇵🇰 *Tarjuma:* Main Allah se, jo mera Rab hai, apne har gunah ki maafi maangta hoon aur usi ki taraf rujoo karta hoon.\n\n' +
        '📿 Din me kam az kam 100 dafa parhein.'
    );
});

cmd({ pattern: 'ayatulkursi', alias: ['ayatalkursi', 'kursi', 'ayatkursi'], desc: 'Ayat-ul-Kursi (tarjuma + tilawat)', category: 'islamic', react: '📖', filename: __filename },
async (conn, mek, m, { reply, from }) => {
    try {
        const r = await axios.get('https://api.alquran.cloud/v1/ayah/2:255/editions/quran-uthmani,ur.jalandhry,ar.alafasy', { timeout: 20000 });
        const [ar, ur, au] = r.data.data;
        await reply(`📖 *Ayat-ul-Kursi* (Al-Baqarah 2:255)\n\n${ar.text}\n\n🇵🇰 *Tarjuma:* ${ur.text}`);
        if (au && au.audio) await conn.sendMessage(from, { audio: { url: au.audio }, mimetype: 'audio/mpeg', ptt: false }, { quoted: mek }).catch(() => {});
    } catch (e) {
        reply('❌ Abhi Ayat-ul-Kursi nahi aa saki, thori der baad try karein.');
    }
});
