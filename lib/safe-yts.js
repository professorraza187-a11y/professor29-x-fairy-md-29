/**
 * SAFE YOUTUBE SEARCH  (Dec 2026 fix)
 *
 * Masla: YouTube ab search page ke sath itne bare headers bhejta hai ke
 * Node ka HTTP parser "Parse Error: Header overflow" de deta hai. Is se
 * yt-search fail hota tha aur .song / .play / .yt / .drama / .video sab
 * search par hi ruk jate thay.
 *
 * Hal:
 *   1) Start command mein --max-http-header-size bara kar diya (package.json/Procfile)
 *   2) Ye wrapper: pehle asli yt-search, fail ho to 1 retry, phir yt-dlp
 *      se search (jo Node ke parser par depend nahi karta).
 *
 * index.js mein install() call hota hai, us ke baad har plugin ka
 * require('yt-search') khud isi wrapper ko milta hai — kisi plugin ko
 * badalne ki zaroorat nahi.
 */
const Module = require('module');
const path = require('path');

const originalLoad = Module._load;
let realYts = null;
function getReal() {
    if (!realYts) realYts = originalLoad.call(Module, 'yt-search', module, false);
    return realYts;
}

function ytdlp() {
    // final repo layout: <root>/lib/safe-yts.js  ->  <root>/plugins/utils/ytdlp.js
    return require(path.join(__dirname, '..', 'plugins', 'utils', 'ytdlp.js'));
}

function cleanErr(e) {
    return String((e && e.message) || e || 'error').split('\n')[0].slice(0, 160);
}

function fmtTime(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`;
}

// yt-dlp ka JSON -> yt-search jaisa video object
function toVideo(j) {
    const id = j.id || j.display_id;
    const seconds = Math.floor(Number(j.duration) || 0);
    const thumb = (j.thumbnails && j.thumbnails.length && j.thumbnails[j.thumbnails.length - 1].url)
        || j.thumbnail || (id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : '');
    const name = j.channel || j.uploader || 'Unknown';
    return {
        type: 'video',
        videoId: id,
        url: j.webpage_url || (id ? `https://www.youtube.com/watch?v=${id}` : j.url),
        title: j.title || 'YouTube Video',
        description: j.description || '',
        image: thumb,
        thumbnail: thumb,
        seconds,
        timestamp: fmtTime(seconds),
        duration: { seconds, timestamp: fmtTime(seconds), toString: () => fmtTime(seconds) },
        ago: '',
        views: Number(j.view_count) || 0,
        author: { name, url: j.channel_url || j.uploader_url || '' },
    };
}

async function searchViaYtdlp(query) {
    const rows = await ytdlp().ytdlpJson(['--flat-playlist', `ytsearch15:${query}`], 60000);
    const videos = rows.filter(r => r && (r.id || r.url) && !/playlist|channel/i.test(r.ie_key || '')).map(toVideo);
    return { all: videos, videos, live: [], playlists: [], lists: [], accounts: [], channels: [] };
}

async function videoViaYtdlp(videoId) {
    const [j] = await ytdlp().ytdlpJson([`https://www.youtube.com/watch?v=${videoId}`], 60000);
    if (!j) throw new Error('video not found');
    return toVideo(j);
}

async function safeYts(query, cb) {
    const run = async () => {
        const real = getReal();
        const isVideo = query && typeof query === 'object' && query.videoId;
        const isList = query && typeof query === 'object' && query.listId;
        const q = typeof query === 'string' ? query : (query && (query.query || query.search)) || '';

        // 1) asli yt-search (2 koshishen)
        let lastErr;
        for (let i = 0; i < 2; i++) {
            try {
                const r = await real(query);
                if (isVideo || isList) { if (r) return r; }
                else if (r && Array.isArray(r.videos) && r.videos.length) return r;
                lastErr = new Error('empty result');
            } catch (e) {
                lastErr = e;
                console.error(`[yt-search] attempt ${i + 1} failed: ${cleanErr(e)}`);
            }
        }
        if (isList) throw new Error(cleanErr(lastErr));

        // 2) yt-dlp fallback
        try {
            const r = isVideo ? await videoViaYtdlp(query.videoId) : await searchViaYtdlp(q);
            console.log(`[yt-search] yt-dlp fallback used for: ${isVideo ? query.videoId : q}`);
            return r;
        } catch (e) {
            console.error(`[yt-search] yt-dlp fallback failed: ${cleanErr(e)}`);
            throw new Error('YouTube search abhi nahi chal raha, 1-2 minute baad dobara try karein.');
        }
    };
    if (typeof cb === 'function') { run().then(r => cb(null, r), e => cb(e)); return; }
    return run();
}

function install() {
    if (Module._load.__safeYts) return;
    const patched = function (request, parent, isMain) {
        if (request === 'yt-search') return safeYts;
        return originalLoad.apply(this, arguments);
    };
    patched.__safeYts = true;
    Module._load = patched;
    console.log('🔎 Safe YouTube search active (yt-search + yt-dlp fallback)');
}

module.exports = { install, safeYts, searchViaYtdlp };
