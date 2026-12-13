/**
 * Shared YouTube downloader for .song / .play / .video
 *
 * Why this exists: direct ytdl-core is usually blocked on cloud hosts
 * (Heroku, Render...) with "Sign in to confirm you're not a bot", and the
 * old single backup API was a single point of failure. So now many free
 * providers are tried one after another, and ytdl-core is only the LAST
 * fallback. First provider that returns a downloadable file wins.
 */
const axios = require('axios');
const { ytdlpToBuffer, ytdlpToFile } = require('./ytdlp');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const HTTP = { timeout: 45000, headers: { 'User-Agent': UA, Accept: 'application/json, text/plain, */*' } };
const MAX_BYTES = 95 * 1024 * 1024; // WhatsApp practical limit

// Find a download link in whatever shape a provider answers with.
function pickUrl(data, kind) {
    const keys = kind === 'audio'
        ? ['download_url', 'downloadURL', 'downloadUrl', 'download', 'mp3', 'audio', 'url', 'link']
        : ['download_url', 'downloadURL', 'downloadUrl', 'download', 'mp4', 'video', 'url', 'link'];
    const seen = new Set();
    function scan(o, depth) {
        if (!o || depth > 4 || seen.has(o)) return null;
        if (typeof o === 'string') return /^https?:\/\//i.test(o) ? o : null;
        if (typeof o !== 'object') return null;
        seen.add(o);
        for (const k of keys) {
            if (typeof o[k] === 'string' && /^https?:\/\//i.test(o[k])) return o[k];
        }
        for (const k of ['result', 'data', 'results', 'response']) {
            if (o[k]) { const r = scan(o[k], depth + 1); if (r) return r; }
        }
        for (const k of Object.keys(o)) {
            if (typeof o[k] === 'object') { const r = scan(o[k], depth + 1); if (r) return r; }
        }
        return null;
    }
    return scan(data, 0);
}
function pickTitle(data) {
    const t = data?.result?.title || data?.data?.title || data?.title || data?.result?.metadata?.title;
    return typeof t === 'string' ? t : null;
}

const enc = encodeURIComponent;
const PROVIDERS = {
    audio: [
        (u) => `https://eliteprotech-apis.zone.id/ytdown?url=${enc(u)}&format=mp3`,
        (u) => `https://api.yupra.my.id/api/downloader/ytmp3?url=${enc(u)}`,
        (u) => `https://okatsu-rolezapiiz.vercel.app/downloader/ytmp3?url=${enc(u)}`,
        (u) => `https://izumiiiii.vercel.app/download/ytmp3?url=${enc(u)}`,
        (u) => `https://api.princetechn.com/api/download/ytmp3?apikey=prince&url=${enc(u)}`,
        (u) => `https://api.giftedtech.co.ke/api/download/ytmp3?apikey=gifted&url=${enc(u)}`,
        (u) => `https://api.vreden.my.id/api/ytmp3?url=${enc(u)}`,
        (u) => `https://api.siputzx.my.id/api/d/ytmp3?url=${enc(u)}`,
        (u) => `https://backend1.tioo.eu.org/YouTube?url=${enc(u)}`,
    ],
    video: [
        (u) => `https://eliteprotech-apis.zone.id/ytdown?url=${enc(u)}&format=mp4`,
        (u) => `https://api.yupra.my.id/api/downloader/ytmp4?url=${enc(u)}`,
        (u) => `https://okatsu-rolezapiiz.vercel.app/downloader/ytmp4?url=${enc(u)}`,
        (u) => `https://api.princetechn.com/api/download/ytmp4?apikey=prince&url=${enc(u)}`,
        (u) => `https://api.giftedtech.co.ke/api/download/ytmp4?apikey=gifted&url=${enc(u)}`,
        (u) => `https://api.vreden.my.id/api/ytmp4?url=${enc(u)}`,
        (u) => `https://api.siputzx.my.id/api/d/ytmp4?url=${enc(u)}`,
        (u) => `https://backend1.tioo.eu.org/YouTube?url=${enc(u)}`,
    ],
};

async function fetchFile(url, signal) {
    if (/youtube\.com|youtu\.be/i.test(url)) throw new Error('got a youtube page, not a file');
    const res = await axios.get(url, {
        responseType: 'arraybuffer',
        signal,
        timeout: 120000,
        maxContentLength: MAX_BYTES,
        maxBodyLength: MAX_BYTES,
        headers: { 'User-Agent': UA },
    });
    const type = String(res.headers['content-type'] || '').toLowerCase();
    if (/text\/html|application\/json|image\//.test(type)) throw new Error(`not a media file (${type})`);
    const buf = Buffer.from(res.data);
    if (!buf.length || buf.length < 20000) throw new Error('empty/too small file');
    const head = buf.slice(0, 15).toString('utf8').trim().toLowerCase();
    if (head.startsWith('{') || head.startsWith('<')) throw new Error('not a media file');
    return buf;
}

function streamToBuffer(stream) {
    return new Promise((resolve, reject) => {
        const chunks = []; let size = 0;
        stream.on('data', (c) => { size += c.length; if (size > MAX_BYTES) { stream.destroy(); return reject(new Error('file too large')); } chunks.push(c); });
        stream.on('end', () => resolve(Buffer.concat(chunks)));
        stream.on('error', reject);
    });
}

async function viaYtdlCore(url, kind) {
    const ytdl = require('@distube/ytdl-core');
    const info = await ytdl.getInfo(url);
    const dur = parseInt(info.videoDetails.lengthSeconds || '0', 10);
    if (dur > (kind === 'audio' ? 1200 : 600)) throw new Error('video too long');
    const stream = kind === 'audio'
        ? ytdl.downloadFromInfo(info, { quality: 'highestaudio', filter: 'audioonly' })
        : ytdl.downloadFromInfo(info, { quality: '18' });
    return { buffer: await streamToBuffer(stream), title: info.videoDetails.title };
}

/**
 * @param {string} url   YouTube url
 * @param {'audio'|'video'} kind
 * @returns {{buffer:Buffer,title:string|null,source:string}}
 */
// One provider: API -> link -> file
async function tryProvider(build, url, kind, signal) {
    const apiUrl = build(url);
    const host = apiUrl.split('/')[2];
    const r = await axios.get(apiUrl, { ...HTTP, signal });
    let link = pickUrl(r.data, kind);
    if (host.includes('tioo') && r.data) link = kind === 'audio' ? (r.data.mp3 || r.data.mp4 || link) : (r.data.mp4 || link);
    if (!link) throw new Error(`${host}: no link in response`);
    const buffer = await fetchFile(link, signal);
    return { buffer, title: pickTitle(r.data), source: host };
}

async function viaRuhend(url, kind, signal) {
    const rs = require('ruhend-scraper');
    const d = kind === 'audio' ? await rs.ytmp3(url) : await rs.ytmp4(url);
    const link = kind === 'audio' ? (d && (d.audio || d.download)) : (d && (d.video || d.download));
    if (!link) throw new Error('ruhend: no link');
    return { buffer: await fetchFile(link, signal), title: d.title || null, source: 'ruhend-scraper' };
}

// yt-dlp ki asal wajah user ko chhoti si line mein batao
function reasonHint(errors) {
    const y = (errors || []).find(e => /^yt-dlp/i.test(e)) || '';
    if (/sign in|not a bot|cookies/i.test(y)) return '\n\n⚠️ YouTube ne server ko block kiya hai — Railway mein YT_COOKIES variable lagana hoga.';
    if (/unable to connect|enotfound|econnrefused|timed? ?out|network|proxy|getaddrinfo/i.test(y)) return '\n\n⚠️ Server ka internet/YouTube se connection nahi ho raha — thori der baad dobara try karein.';
    if (/private video|video unavailable|this video is|has been removed|removed by|copyright|age[- ]restrict|confirm your age/i.test(y)) return '\n\n⚠️ Ye video private/unavailable/age-restricted hai, koi doosri try karein.';
    if (/max.?filesize|bari thi|too large/i.test(y)) return '\n\n⚠️ File bohat bari hai.';
    return '';
}

function withTimeout(p, ms, label) {
    let timer;
    const limit = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error(`${label}: timeout`)), ms); });
    return Promise.race([p, limit]).finally(() => clearTimeout(timer));
}

/**
 * Saare servers EK SAATH try hote hain (pehle ek ek kar ke hote the — 9 servers
 * x 45s = minutes lag jate the aur user ko "error" lagta tha). Jo pehle
 * sahi file de, wahi use hoti hai.
 * @param {string} url   YouTube url
 * @param {'audio'|'video'} kind
 */
async function downloadYoutube(url, kind = 'audio') {
    const errors = [];
    // 1) yt-dlp (sab se mazboot) — block ho to chand seconds mein fail ho jata hai
    try {
        const r = await withTimeout(ytdlpToBuffer(url, kind, { maxBytes: MAX_BYTES }), 240000, 'yt-dlp');
        if (r.buffer && r.buffer.length) return r;
    } catch (e) {
        errors.push(e.message);
        console.error('[ytdl] yt-dlp failed, trying API servers:', e.message);
    }
    // Apni pasand ki API: Config Var SONG_API / VIDEO_API, jaise
    //   https://example.com/ytmp3?url={url}   ({url} ki jagah YouTube link aata hai)
    const custom = process.env[kind === 'audio' ? 'SONG_API' : 'VIDEO_API'];
    const list = custom && custom.includes('{url}')
        ? [(u) => custom.replace('{url}', enc(u)), ...PROVIDERS[kind]]
        : PROVIDERS[kind];
    // Jeetne wala milte hi baqi downloads band (warna RAM bhar kar bot restart hota tha)
    const abort = new AbortController();
    const jobs = list.map(build =>
        withTimeout(tryProvider(build, url, kind, abort.signal), 150000, build(url).split('/')[2])
            .catch(e => { errors.push(e.message); throw e; })
    );
    jobs.push(withTimeout(viaRuhend(url, kind, abort.signal), 150000, 'ruhend').catch(e => { errors.push(e.message); throw e; }));
    try {
        return await Promise.any(jobs);
    } catch (e) { /* all failed */ } finally {
        abort.abort();
    }

    try {
        const r = await withTimeout(viaYtdlCore(url, kind), 150000, 'ytdl-core');
        if (r.buffer && r.buffer.length) return { ...r, source: 'ytdl-core' };
    } catch (e) {
        errors.push(`ytdl-core: ${e.message}`);
    }
    console.error('[ytdl] all providers failed:', errors.join(' | '));
    const err = new Error('Abhi download nahi ho saka, 1-2 minute baad dobara try karein.' + reasonHint(errors));
    err.details = errors;
    throw err;
}

// ============================================================
// LAMBI VIDEOS (drama episodes 30-60 min) — file seedha disk par
// stream hoti hai, RAM me poori nahi aati. 95MB se bari file
// WhatsApp par "document" (mp4) ban kar jati hai, choti "video" ban kar.
// ============================================================
const fs = require('fs');
const path = require('path');
const os = require('os');

const BIG_MAX_BYTES = 1900 * 1024 * 1024; // WhatsApp document limit ~2GB

async function isMediaLink(link) {
    if (!link || /youtube\.com|youtu\.be/i.test(link)) return false;
    let r;
    try {
        // stream le kar sirf pehla tukda dekhte hain — poori file RAM me nahi aati
        r = await axios.get(link, {
            headers: { 'User-Agent': UA, Range: 'bytes=0-2047' },
            responseType: 'stream', timeout: 25000, maxRedirects: 5,
            validateStatus: (st) => st >= 200 && st < 400,
        });
        const type = String(r.headers['content-type'] || '').toLowerCase();
        if (/text\/html|application\/json|image\//.test(type)) return false;
        const first = await new Promise((resolve, reject) => {
            const t = setTimeout(() => reject(new Error('no data')), 20000);
            r.data.once('data', (c) => { clearTimeout(t); resolve(Buffer.from(c)); });
            r.data.once('error', (e) => { clearTimeout(t); reject(e); });
            r.data.once('end', () => { clearTimeout(t); resolve(Buffer.alloc(0)); });
        });
        const head = first.slice(0, 15).toString('utf8').trim().toLowerCase();
        if (!first.length || head.startsWith('{') || head.startsWith('<')) return false;
        return true;
    } catch (e) {
        return false;
    } finally {
        try { r && r.data && r.data.destroy(); } catch (_) {}
    }
}

// Sirf download LINK nikalta hai (file nahi), saare servers ek saath
async function resolveLink(url, kind = 'video') {
    const custom = process.env[kind === 'audio' ? 'SONG_API' : 'VIDEO_API'];
    const list = custom && custom.includes('{url}')
        ? [(u) => custom.replace('{url}', enc(u)), ...PROVIDERS[kind]]
        : PROVIDERS[kind];
    const errors = [];
    const jobs = list.map(build => withTimeout((async () => {
        const apiUrl = build(url);
        const host = apiUrl.split('/')[2];
        const r = await axios.get(apiUrl, HTTP);
        let link = pickUrl(r.data, kind);
        if (host.includes('tioo') && r.data) link = kind === 'audio' ? (r.data.mp3 || r.data.mp4 || link) : (r.data.mp4 || link);
        if (!link) throw new Error(`${host}: no link`);
        if (!(await isMediaLink(link))) throw new Error(`${host}: link is not a media file`);
        return { link, title: pickTitle(r.data), source: host };
    })(), 120000, build(url).split('/')[2]).catch(e => { errors.push(e.message); throw e; }));
    jobs.push(withTimeout((async () => {
        const rs = require('ruhend-scraper');
        const d = kind === 'audio' ? await rs.ytmp3(url) : await rs.ytmp4(url);
        const link = kind === 'audio' ? (d && (d.audio || d.download)) : (d && (d.video || d.download));
        if (!link || !(await isMediaLink(link))) throw new Error('ruhend: no link');
        return { link, title: d.title || null, source: 'ruhend-scraper' };
    })(), 120000, 'ruhend').catch(e => { errors.push(e.message); throw e; }));
    try {
        return await Promise.any(jobs);
    } catch (e) {
        const err = new Error('no download link');
        err.details = errors;
        throw err;
    }
}

function streamToFile(stream, file, maxBytes) {
    return new Promise((resolve, reject) => {
        let size = 0;
        const out = fs.createWriteStream(file);
        stream.on('data', (c) => {
            size += c.length;
            if (size > maxBytes) { stream.destroy(); out.destroy(); reject(new Error('file too large')); }
        });
        stream.on('error', (e) => { out.destroy(); reject(e); });
        out.on('error', reject);
        out.on('finish', () => resolve(size));
        stream.pipe(out);
    });
}

/**
 * Lambi video ko temp FILE me download karta hai.
 * @returns {{file:string,size:number,title:string|null,source:string}}
 * Kaam khatam hone ke baad file khud delete karein (fs.unlinkSync).
 */
async function downloadYoutubeToFile(url, kind = 'video', { maxBytes = BIG_MAX_BYTES } = {}) {
    const dir = path.join(os.tmpdir(), 'professor29-md-temp');
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `yt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${kind === 'audio' ? 'mp3' : 'mp4'}`);
    const errors = [];

    // 1) yt-dlp seedha file mein (lambi drama episodes ke liye bhi)
    try {
        return await withTimeout(ytdlpToFile(url, kind, { maxBytes, timeoutMs: 25 * 60 * 1000 }), 26 * 60 * 1000, 'yt-dlp');
    } catch (e) {
        errors.push(e.message);
        console.error('[ytdl:file] yt-dlp failed, trying API servers:', e.message);
    }

    try {
        const r = await resolveLink(url, kind);
        const res = await axios.get(r.link, {
            responseType: 'stream', timeout: 0, maxRedirects: 5,
            headers: { 'User-Agent': UA },
        });
        const size = await withTimeout(streamToFile(res.data, file, maxBytes), 20 * 60 * 1000, 'download');
        if (size < 20000) throw new Error('empty/too small file');
        return { file, size, title: r.title, source: r.source };
    } catch (e) {
        errors.push(`servers: ${e.message}${e.details ? ' (' + e.details.join(' | ') + ')' : ''}`);
        try { fs.unlinkSync(file); } catch (_) {}
    }

    // Aakhri koshish: ytdl-core (360p, audio+video ek saath)
    try {
        const ytdl = require('@distube/ytdl-core');
        const info = await withTimeout(ytdl.getInfo(url), 60000, 'ytdl-core info');
        const stream = kind === 'audio'
            ? ytdl.downloadFromInfo(info, { quality: 'highestaudio', filter: 'audioonly' })
            : ytdl.downloadFromInfo(info, { quality: '18' });
        const size = await withTimeout(streamToFile(stream, file, maxBytes), 20 * 60 * 1000, 'ytdl-core download');
        if (size < 20000) throw new Error('empty/too small file');
        return { file, size, title: info.videoDetails.title, source: 'ytdl-core' };
    } catch (e) {
        errors.push(`ytdl-core: ${e.message}`);
        try { fs.unlinkSync(file); } catch (_) {}
    }

    console.error('[ytdl:file] all providers failed:', errors.join(' | '));
    const err = new Error('Abhi download nahi ho saka, 1-2 minute baad dobara try karein.' + reasonHint(errors));
    err.details = errors;
    throw err;
}

module.exports = { downloadYoutube, downloadYoutubeToFile, resolveLink, isMediaLink, pickUrl };
