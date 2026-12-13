// ============================================
// 📥 DOWNLOADERS (naye)
//   .twitter <link>   — X / Twitter video ya photo
//   .threads <link>   — Threads video / photo
//   .spotify <link ya gaane ka naam> — gaana MP3
//   .tiktokmp3 <link> — TikTok ki awaz / gaana
// Har command ke paas kai servers hain; jo pehle sahi file de wahi use hota hai.
// ============================================
const { cmd } = require('../arslan');
const axios = require('axios');
const yts = require('yt-search');
const { downloadYoutube, isMediaLink, pickUrl } = require('./utils/ytdl');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const HTTP = { timeout: 25000, headers: { 'User-Agent': UA, Accept: 'application/json, text/plain, */*' } };
const MAX = 95 * 1024 * 1024;
const enc = encodeURIComponent;

async function fetchBuffer(url) {
    const r = await axios.get(url, { responseType: 'arraybuffer', timeout: 120000, maxContentLength: MAX, maxBodyLength: MAX, headers: { 'User-Agent': UA } });
    const type = String(r.headers['content-type'] || '').toLowerCase();
    const buf = Buffer.from(r.data);
    if (!buf.length || /text\/html|application\/json/.test(type)) throw new Error('not a media file');
    return { buf, type };
}

// Kai APIs me se pehla sahi media link
async function firstLink(apis, kind = 'video') {
    const errors = [];
    for (const api of apis) {
        try {
            const r = await axios.get(api, HTTP);
            const link = pickUrl(r.data, kind);
            if (link && await isMediaLink(link)) return link;
            throw new Error('no media');
        } catch (e) { errors.push(`${api.split('/')[2]}: ${e.message}`); }
    }
    throw new Error(errors.join(' | '));
}

async function sendMedia(conn, from, mek, url, caption) {
    const { buf, type } = await fetchBuffer(url);
    if (/image\//.test(type)) return conn.sendMessage(from, { image: buf, caption }, { quoted: mek });
    return conn.sendMessage(from, { video: buf, mimetype: 'video/mp4', caption }, { quoted: mek });
}

// ───────── TWITTER / X ─────────
cmd({
    pattern: 'twitter',
    alias: ['x', 'xdl', 'twdl', 'tweet'],
    desc: 'X / Twitter video ya photo: .twitter <link>',
    category: 'download',
    react: '🐦',
    filename: __filename
}, async (conn, mek, m, { q, reply, from }) => {
    const link = (String(q || '').match(/https?:\/\/(?:www\.|mobile\.)?(?:twitter\.com|x\.com)\/\S+/i) || [])[0];
    if (!link) return reply('🐦 *Usage:* .twitter https://x.com/user/status/123...');
    const id = (link.match(/status(?:es)?\/(\d+)/) || [])[1];
    try {
        let media = [];
        let text = '';
        // 1) fxtwitter / vxtwitter — public APIs, sab se pakki
        if (id) {
            try {
                const d = (await axios.get(`https://api.fxtwitter.com/status/${id}`, HTTP)).data;
                const t = d && d.tweet;
                if (t) {
                    text = t.text || '';
                    media = ((t.media && t.media.all) || []).map(x => x.url).filter(Boolean);
                }
            } catch (e) {}
            if (!media.length) {
                try {
                    const d = (await axios.get(`https://api.vxtwitter.com/Twitter/status/${id}`, HTTP)).data;
                    text = text || d.text || '';
                    media = (d.mediaURLs || []).filter(Boolean);
                } catch (e) {}
            }
        }
        // 2) backup APIs
        if (!media.length) {
            media = [await firstLink([
                `https://api.siputzx.my.id/api/d/twitter?url=${enc(link)}`,
                `https://api.vreden.my.id/api/twitter?url=${enc(link)}`,
                `https://api.princetechn.com/api/download/twitter?apikey=prince&url=${enc(link)}`,
                `https://api.giftedtech.co.ke/api/download/twitter?apikey=gifted&url=${enc(link)}`,
            ])];
        }
        if (!media.length) return reply('❌ Is tweet me koi video / photo nahi mili.');
        const caption = `🐦 *X / Twitter*${text ? `\n\n${text.slice(0, 500)}` : ''}`;
        for (const [i, u] of media.slice(0, 4).entries()) {
            await sendMedia(conn, from, mek, u, i === 0 ? caption : '');
        }
    } catch (e) {
        console.error('[twitter]', e.message);
        reply('❌ Download nahi ho saka. Link sahi hai aur tweet public hai? Thori der baad dobara try karein.');
    }
});

// ───────── THREADS ─────────
cmd({
    pattern: 'threads',
    alias: ['threadsdl', 'thread'],
    desc: 'Threads video / photo: .threads <link>',
    category: 'download',
    react: '🧵',
    filename: __filename
}, async (conn, mek, m, { q, reply, from }) => {
    const link = (String(q || '').match(/https?:\/\/(?:www\.)?threads\.(?:net|com)\/\S+/i) || [])[0];
    if (!link) return reply('🧵 *Usage:* .threads https://www.threads.net/@user/post/...');
    try {
        const url = await firstLink([
            `https://api.siputzx.my.id/api/d/threads?url=${enc(link)}`,
            `https://api.princetechn.com/api/download/threads?apikey=prince&url=${enc(link)}`,
            `https://api.giftedtech.co.ke/api/download/threads?apikey=gifted&url=${enc(link)}`,
            `https://api.vreden.my.id/api/threads?url=${enc(link)}`,
        ]);
        await sendMedia(conn, from, mek, url, '🧵 *Threads*');
    } catch (e) {
        console.error('[threads]', e.message);
        reply('❌ Download nahi ho saka. Post public hai? Thori der baad dobara try karein.');
    }
});

// ───────── SPOTIFY ─────────
// Spotify se seedha download band hota hai, is liye gaane ka naam nikal kar
// YouTube se wahi gaana MP3 me laya jata hai (yehi sab se pakka tareeqa hai).
async function spotifyTitle(link) {
    let title = '', artist = '';
    try {
        const o = (await axios.get(`https://open.spotify.com/oembed?url=${enc(link)}`, HTTP)).data;
        title = o.title || '';
    } catch (e) {}
    try {
        const html = (await axios.get(link, { ...HTTP, headers: { 'User-Agent': UA, Accept: 'text/html' } })).data;
        const desc = (String(html).match(/<meta property="og:description" content="([^"]+)"/) || [])[1] || '';
        artist = desc.split('·')[0].trim();
        if (!title) title = ((String(html).match(/<meta property="og:title" content="([^"]+)"/) || [])[1] || '').trim();
    } catch (e) {}
    return { title, artist };
}

cmd({
    pattern: 'spotify',
    alias: ['spotifydl', 'spdl', 'sp'],
    desc: 'Spotify gaana MP3: .spotify <link ya gaane ka naam>',
    category: 'download',
    react: '🎧',
    filename: __filename
}, async (conn, mek, m, { q, reply, from }) => {
    const input = String(q || '').trim();
    if (!input) return reply('🎧 *Usage:*\n.spotify https://open.spotify.com/track/...\n.spotify Pasoori');
    try {
        let query = input, label = input;
        const link = (input.match(/https?:\/\/open\.spotify\.com\/(?:intl-\w+\/)?track\/\S+/i) || [])[0];
        if (link) {
            const { title, artist } = await spotifyTitle(link);
            if (!title) return reply('❌ Spotify link se gaane ka naam nahi mila. Sirf track ka link dein (playlist nahi).');
            query = `${title} ${artist} audio`;
            label = artist ? `${title} — ${artist}` : title;
        } else if (/open\.spotify\.com/i.test(input)) {
            return reply('❌ Sirf *track* ka link chalta hai (playlist / album nahi).');
        }
        await reply(`🎧 *${label}*\n⏳ Gaana tayar ho raha hai...`);
        const v = ((await yts(query)).videos || []).find(x => x.seconds > 30 && x.seconds < 1200);
        if (!v) return reply('❌ Ye gaana nahi mila.');
        const res = await downloadYoutube(v.url, 'audio');
        await conn.sendMessage(from, {
            audio: res.buffer, mimetype: 'audio/mpeg', ptt: false,
            fileName: `${label.replace(/[\\/:*?"<>|]/g, '').slice(0, 80)}.mp3`,
        }, { quoted: mek });
    } catch (e) {
        console.error('[spotify]', e.message);
        reply('❌ Gaana download nahi ho saka, 1 minute baad dobara try karein.');
    }
});

// ───────── TIKTOK MP3 ─────────
cmd({
    pattern: 'tiktokmp3',
    alias: ['ttmp3', 'ttaudio', 'tiktokaudio', 'ttsound'],
    desc: 'TikTok video ki awaz / gaana: .tiktokmp3 <link>',
    category: 'download',
    react: '🎵',
    filename: __filename
}, async (conn, mek, m, { q, reply, from }) => {
    const link = (String(q || '').match(/https?:\/\/(?:www\.|vm\.|vt\.|m\.)?tiktok\.com\/\S+/i) || [])[0];
    if (!link) return reply('🎵 *Usage:* .tiktokmp3 https://vt.tiktok.com/...');
    try {
        let audioUrl = null, title = 'TikTok sound';
        try {
            const d = (await axios.get(`https://www.tikwm.com/api/?url=${enc(link)}`, HTTP)).data;
            if (d && d.code === 0 && d.data) {
                audioUrl = d.data.music || (d.data.music_info && d.data.music_info.play);
                title = (d.data.music_info && d.data.music_info.title) || title;
            }
        } catch (e) {}
        if (!audioUrl) {
            audioUrl = await firstLink([
                `https://api.siputzx.my.id/api/d/tiktok?url=${enc(link)}`,
                `https://api.vreden.my.id/api/tiktok?url=${enc(link)}`,
            ], 'audio');
        }
        const { buf } = await fetchBuffer(audioUrl);
        await conn.sendMessage(from, { audio: buf, mimetype: 'audio/mpeg', ptt: false, fileName: `${title.replace(/[\\/:*?"<>|]/g, '').slice(0, 80)}.mp3` }, { quoted: mek });
    } catch (e) {
        console.error('[tiktokmp3]', e.message);
        reply('❌ Awaz download nahi ho saki. Link check karein ya thori der baad try karein.');
    }
});
