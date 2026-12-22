/**
 * yt-dlp engine for .song / .play / .yt / .drama
 *
 * Kyun: free "ytmp3/ytmp4" API sites baar baar band ho jati hain, aur
 * ytdl-core cloud servers par block hai. yt-dlp sab se mazboot YouTube
 * downloader hai. Is ka standalone binary pehli dafa use par GitHub se
 * khud download hota hai (Python ki zaroorat nahi), aur har 3 din baad
 * naya version le leta hai kyun ke YouTube cheezen badalta rehta hai.
 *
 * Optional Railway Variables:
 *   YT_COOKIES   = YouTube cookies (Netscape cookies.txt ka poora text).
 *                  Agar log mein "Sign in to confirm you're not a bot" aaye
 *                  to ye lagana zaroori hai. (Naya/extra Google account use karein.)
 *   YTDLP_ARGS   = extra yt-dlp options (advanced, optional)
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const axios = require('axios');
const { execFile } = require('child_process');

const DIR = path.join(os.tmpdir(), 'professor29-ytdlp');
const BIN = path.join(DIR, 'yt-dlp');          // standalone binary (Python ki zaroorat nahi)
const PYZ = path.join(DIR, 'yt-dlp-zipapp');   // backup: Python zipapp (python3 chahiye)
const BIN_URL = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux';
const PYZ_URL = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp';
const MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000; // 3 din

let enginePromise = null;
let engine = null; // { cmd, pre:[...] }

async function fetchTo(url, dest, minBytes) {
    fs.mkdirSync(DIR, { recursive: true });
    const tmp = dest + '.part';
    const res = await axios.get(url, { responseType: 'stream', timeout: 120000, maxRedirects: 10 });
    await new Promise((resolve, reject) => {
        const out = fs.createWriteStream(tmp);
        res.data.on('error', reject);
        out.on('error', reject);
        out.on('finish', resolve);
        res.data.pipe(out);
    });
    if (fs.statSync(tmp).size < minBytes) throw new Error('download incomplete');
    fs.chmodSync(tmp, 0o755);
    fs.renameSync(tmp, dest);
}

function worksSync(cmd, pre) {
    try {
        const r = require('child_process').spawnSync(cmd, [...pre, '--version'], { timeout: 30000 });
        return r.status === 0 && /\d{4}\.\d+/.test(String(r.stdout));
    } catch (_) { return false; }
}

function isFresh(f) {
    try { return (Date.now() - fs.statSync(f).mtimeMs) < MAX_AGE_MS; } catch (_) { return false; }
}

async function prepareEngine() {
    // 1) standalone binary
    try {
        if (!isFresh(BIN)) await fetchTo(BIN_URL, BIN, 5 * 1024 * 1024);
    } catch (e) { console.error('[yt-dlp] binary download failed:', e.message); }
    if (fs.existsSync(BIN) && worksSync(BIN, [])) {
        console.log('[yt-dlp] binary ready:', BIN);
        return { cmd: BIN, pre: [] };
    }
    // 2) backup: python zipapp
    try {
        if (!isFresh(PYZ)) await fetchTo(PYZ_URL, PYZ, 1 * 1024 * 1024);
    } catch (e) { console.error('[yt-dlp] zipapp download failed:', e.message); }
    for (const py of ['python3', 'python']) {
        if (fs.existsSync(PYZ) && worksSync(py, [PYZ])) {
            console.log(`[yt-dlp] python zipapp ready (${py})`);
            return { cmd: py, pre: [PYZ] };
        }
    }
    throw new Error('yt-dlp is server par chal nahi saka (binary aur python dono fail)');
}

function ensureEngine() {
    if (engine) return Promise.resolve(engine);
    if (!enginePromise) {
        enginePromise = prepareEngine()
            .then((e) => { engine = e; return e; })
            .finally(() => { enginePromise = null; });
    }
    return enginePromise;
}
// purana naam (doosri files isi ko use karti hain)
const ensureBinary = () => ensureEngine().then(e => e.cmd);

function cookiesFile() {
    const c = process.env.YT_COOKIES;
    if (!c || c.trim().length < 20) return null;
    const f = path.join(DIR, 'cookies.txt');
    try {
        fs.mkdirSync(DIR, { recursive: true });
        // Railway variables mein "\n" literal aa jaye to asli new line bana do
        const text = c.includes('\n') ? c : c.replace(/\\n/g, '\n');
        fs.writeFileSync(f, text.trim() + '\n');
        return f;
    } catch (_) { return null; }
}

function run(eng, args, timeoutMs) {
    return new Promise((resolve, reject) => {
        execFile(eng.cmd, [...eng.pre, ...args], { timeout: timeoutMs, maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
            if (err) {
                const lines = String(stderr || err.message).split('\n').filter(l => /ERROR/i.test(l));
                return reject(new Error('yt-dlp: ' + (lines.pop() || err.message).replace(/^.*ERROR:\s*/i, '').slice(0, 300)));
            }
            resolve(String(stdout || ''));
        });
    });
}

/**
 * YouTube video/audio ko file mein download karta hai.
 * @param {string} url
 * @param {'audio'|'video'} kind
 * @param {{maxBytes?:number, timeoutMs?:number}} opts
 * @returns {Promise<{file:string,size:number,title:string|null,source:string}>}
 */
async function ytdlpToFile(url, kind = 'audio', { maxBytes = 95 * 1024 * 1024, timeoutMs = 15 * 60 * 1000, format: customFormat } = {}) {
    const eng = await ensureEngine();
    const ext = kind === 'audio' ? 'm4a' : 'mp4';
    const file = path.join(DIR, `dl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`);

    // ffmpeg ho to audio+video alag formats bhi jod sakte hain (zyada videos chalti hain)
    let ffmpeg = null;
    try { ffmpeg = require('./converter').getFfmpegPath(); } catch (_) {}
    const canMerge = !!ffmpeg;

    const format = customFormat || (kind === 'audio'
        ? 'bestaudio[ext=m4a]/bestaudio[acodec^=mp4a]/bestaudio/18/best'
        : (canMerge
            ? '18/b[ext=mp4][vcodec!=none][acodec!=none][height<=480]/bv*[height<=480][ext=mp4]+ba[ext=m4a]/b[height<=480]/b[ext=mp4]/b'
            : '18/b[ext=mp4][vcodec!=none][acodec!=none][height<=480]/b[ext=mp4][vcodec!=none][acodec!=none]'));

    const args = [
        '--no-playlist', '--no-warnings', '--no-progress', '--no-part', '--no-mtime',
        '--force-ipv4', '--socket-timeout', '30', '--retries', '3', '--fragment-retries', '3',
        '--js-runtimes', `node:${process.execPath}`,
        '-f', format,
        '--max-filesize', String(maxBytes),
        '--print', 'title', '--no-simulate',
        '-o', file,
    ];
    if (canMerge) {
        if (ffmpeg !== 'ffmpeg') args.push('--ffmpeg-location', ffmpeg);
        if (kind === 'video') args.push('--merge-output-format', 'mp4');
    }
    const ck = cookiesFile();
    if (ck) args.push('--cookies', ck);
    if (process.env.YTDLP_ARGS) args.push(...process.env.YTDLP_ARGS.split(/\s+/).filter(Boolean));
    args.push(url);

    try {
        const out = await run(eng, args, timeoutMs);
        if (!fs.existsSync(file)) throw new Error('yt-dlp: file nahi bani (shayad max size se bari thi)');
        const size = fs.statSync(file).size;
        if (size < 20000) throw new Error('yt-dlp: empty/too small file');
        const title = out.split('\n').map(s => s.trim()).filter(Boolean)[0] || null;
        return { file, size, title, source: 'yt-dlp' };
    } catch (e) {
        try { fs.unlinkSync(file); } catch (_) {}
        throw e;
    }
}

/** Same as ytdlpToFile but returns a Buffer (file khud delete ho jati hai). */
async function ytdlpToBuffer(url, kind = 'audio', opts = {}) {
    const r = await ytdlpToFile(url, kind, opts);
    try {
        return { buffer: fs.readFileSync(r.file), title: r.title, source: r.source };
    } finally {
        try { fs.unlinkSync(r.file); } catch (_) {}
    }
}

// Bot start hote hi binary background mein tayyar kar lo, taa ke pehli
// .song command ko intezar na karna pare.
setTimeout(() => { ensureBinary().catch(e => console.error('[yt-dlp] prefetch failed:', e.message)); }, 15000).unref?.();

/**
 * yt-dlp se JSON info (search ya video details) — downloading nahi.
 * @param {string[]} extraArgs  e.g. ['--flat-playlist', 'ytsearch10:query']
 * @returns {Promise<object[]>} har line ek JSON object
 */
async function ytdlpJson(extraArgs, timeoutMs = 60000) {
    const eng = await ensureEngine();
    const args = ['--no-warnings', '--skip-download', '--dump-json', '--force-ipv4', '--js-runtimes', `node:${process.execPath}`];
    const ck = cookiesFile();
    if (ck) args.push('--cookies', ck);
    const out = await run(eng, [...args, ...extraArgs], timeoutMs);
    return out.split('\n').map(l => l.trim()).filter(Boolean).map(l => { try { return JSON.parse(l); } catch (_) { return null; } }).filter(Boolean);
}

module.exports = { ytdlpToFile, ytdlpToBuffer, ensureBinary, ensureEngine, ytdlpJson };
