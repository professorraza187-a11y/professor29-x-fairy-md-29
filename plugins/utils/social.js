/**
 * Link se video download: TikTok, Facebook, Snapchat.
 * (.tiktok / .fb / .facebook / .fbhd / .snapchat sab isi ko use karte hain)
 * YouTube ke liye utils/ytdl.js hai.
 */
const axios = require('axios');
const { ytdlpToBuffer } = require('./ytdlp');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const MAX_BYTES = 95 * 1024 * 1024;
// H.264 pehle: HEVC video bohat se phones par WhatsApp mein play nahi hoti
const H264 = 'b[vcodec^=h264][height<=1280]/b[vcodec^=avc][height<=1280]/bv*[vcodec^=avc][height<=1280]+ba[ext=m4a]/b[format_id=hd]/b[format_id=sd]/b';

const PLATFORMS = {
    tiktok: { name: 'TikTok', command: '.tiktok', hosts: ['tiktok.com'] },
    facebook: { name: 'Facebook', command: '.fb', hosts: ['facebook.com', 'fb.watch', 'fb.com'] },
    snapchat: { name: 'Snapchat', command: '.snapchat', hosts: ['snapchat.com'] },
    youtube: { name: 'YouTube', command: '.video', hosts: ['youtube.com', 'youtu.be'] },
};

function isHost(link, hosts) {
    try {
        const h = new URL(link).hostname.toLowerCase();
        return hosts.some(d => h === d || h.endsWith('.' + d));
    } catch (_) { return false; }
}

/** Command ke text se, warna reply kiye gaye message se us platform ka link. */
function findLink(text, mek, platform) {
    const quoted = mek?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const quotedText = quoted?.conversation || quoted?.extendedTextMessage?.text
        || quoted?.imageMessage?.caption || quoted?.videoMessage?.caption || '';
    for (const source of [text, quotedText]) {
        for (let word of String(source || '').split(/\s+/)) {
            if (/^(www\.|m\.|vm\.|vt\.)?[a-z]+\.(com|watch|be)\//i.test(word)) word = 'https://' + word;
            if (isHost(word, PLATFORMS[platform].hosts)) return word;
        }
    }
    return null;
}

async function fetchVideo(link) {
    const res = await axios.get(link, {
        responseType: 'arraybuffer', timeout: 120000,
        maxContentLength: MAX_BYTES, headers: { 'User-Agent': UA },
    });
    const type = String(res.headers['content-type'] || '').toLowerCase();
    const buf = Buffer.from(res.data);
    if (/text\/html|application\/json|image\//.test(type) || buf.length < 20000) throw new Error('link se video file nahi mili');
    return buf;
}

async function viaYtdlp(url) {
    const r = await ytdlpToBuffer(url, 'video', { format: H264, maxBytes: MAX_BYTES, timeoutMs: 180000 });
    return { buffer: r.buffer, title: r.title };
}

async function viaTikwm(url) {
    const { data } = await axios.get(`https://www.tikwm.com/api/?url=${encodeURIComponent(url)}`, { timeout: 30000, headers: { 'User-Agent': UA } });
    const d = data?.data;
    if (data?.code !== 0 || !d?.play) throw new Error('tikwm: ' + (data?.msg || 'video nahi mili'));
    // "play" = bina watermark H.264. "hdplay" HEVC hota hai, is liye use nahi karte.
    return { buffer: await fetchVideo(new URL(d.play, 'https://www.tikwm.com').href), title: d.title };
}

async function viaTioo(url) {
    const { data } = await axios.get(`https://backend1.tioo.eu.org/fbdown?url=${encodeURIComponent(url)}`, { timeout: 30000, headers: { 'User-Agent': UA } });
    const link = data?.HD || data?.hd || data?.Normal_video || data?.normal_video;
    if (!data?.status || !link) throw new Error('tioo: video nahi mili');
    return { buffer: await fetchVideo(link), title: null };
}

// Snapchat ke page mein video ka link JSON-LD (VideoObject.contentUrl) mein hota hai
async function viaSnapchatPage(url) {
    const res = await axios.get(url, { timeout: 30000, headers: { 'User-Agent': UA } });
    if (!isHost(res.request?.res?.responseUrl || url, PLATFORMS.snapchat.hosts)) throw new Error('snapchat: ghalat redirect');
    const html = String(res.data);
    for (const m of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
        try {
            const j = JSON.parse(m[1]);
            if (j['@type'] === 'VideoObject' && j.contentUrl) return { buffer: await fetchVideo(j.contentUrl), title: j.name };
        } catch (e) { if (!(e instanceof SyntaxError)) throw e; }
    }
    const og = html.match(/<meta[^>]+property="og:video(?::secure_url)?"[^>]+content="([^"]+)"/i);
    if (og) return { buffer: await fetchVideo(og[1].replace(/&amp;/g, '&')), title: null };
    throw new Error('snapchat: page mein video nahi mili');
}

// TikTok ka server kabhi kabhi khali file ya "rate limit" deta hai, is liye tikwm dobara try hota hai

const PROVIDERS = {
    tiktok: [viaTikwm, viaTikwm, viaYtdlp, viaTikwm],
    facebook: [viaYtdlp, viaTioo],
    snapchat: [viaSnapchatPage, viaYtdlp],
};

async function downloadSocial(platform, url) {
    const errors = [];
    for (const provider of PROVIDERS[platform]) {
        try { return await provider(url); }
        catch (e) {
            errors.push(`${provider.name}: ${e.message}`);
            if (platform === 'tiktok') await new Promise(r => setTimeout(r, 1500));
        }
    }
    console.error(`[${platform}] download failed:`, errors.join(' | '));
    throw new Error(errors.join(' | '));
}

/** Poora command: link dhoondo, download karo, video bhejo. */
async function sendSocialVideo(conn, mek, platform, text) {
    const chat = mek.key.remoteJid;
    const { name, command } = PLATFORMS[platform];
    const say = (t) => conn.sendMessage(chat, { text: t }, { quoted: mek });
    const react = (t) => conn.sendMessage(chat, { react: { text: t, key: mek.key } }).catch(() => {});

    const url = findLink(text, mek, platform);
    if (!url) return say(`❌ ${name} video ka link dein.\n\nExample: ${command} <link>\nYa link wale message par reply mein ${command} likhein.`);

    try {
        await react('⏳');
        const { buffer, title } = await downloadSocial(platform, url);
        await conn.sendMessage(chat, {
            video: buffer,
            mimetype: 'video/mp4',
            caption: `*${name} Video*${title ? '\n' + String(title).slice(0, 300) : ''}\n\n> © 𝛲𝛤𝛩𝐹𝛴𝑆𝑆𝛩𝛤²⁹ ᗰᗪᥫ᭡`,
        }, { quoted: mek });
        await react('✅');
    } catch (e) {
        console.error(`[${platform}]`, e.message);
        await react('❌');
        await say(`❌ ${name} video download nahi ho saki. Check karein link sahi hai aur video public hai (private video download nahi hoti).`);
    }
}

module.exports = { sendSocialVideo, downloadSocial, findLink };
