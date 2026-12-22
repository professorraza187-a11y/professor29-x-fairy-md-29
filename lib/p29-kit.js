// Shared helpers for the p29-* plugins (media, tools, chat features).
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile, spawnSync } = require('child_process');
const { cmd } = require('../arslan');
const db = require('./database');

const MAX_MEDIA = 60 * 1024 * 1024;

// cmd() + error handling, so a failing command always answers
function def(pattern, category, desc, fn, extra = {}) {
    cmd({ pattern, category, desc, filename: __filename, ...extra }, async (conn, mek, m, ctx) => {
        try {
            await fn(conn, mek, m, ctx);
        } catch (e) {
            console.error(`[p29] ${pattern}:`, e.message);
            await ctx.reply(`❌ *${pattern}* me masla aa gaya: ${String(e.message).slice(0, 300)}`);
        }
    });
}

// The connected number this socket belongs to
const me = conn => String(conn.user?.id || '').split(/[:@]/)[0];

// Persistent per-bot storage (MongoDB-backed global settings)
const load = (conn, name, fallback) => {
    const v = db.getGlobalSetting(`p29:${name}:${me(conn)}`);
    return v === undefined || v === null ? fallback : JSON.parse(JSON.stringify(v));
};
const save = (conn, name, value) => db.setGlobalSetting(`p29:${name}:${me(conn)}`, value);

// The replied-to message, or the message itself, if it holds one of `kinds`
function media(m, kinds) {
    for (const src of [m.quoted, m]) {
        if (!src) continue;
        const type = src === m ? m.mtype : src.mtype;
        const content = src === m ? m.msg : src.msg;
        let kind = String(type || '').replace('Message', '');
        const mime = content?.mimetype || '';
        if (kind === 'document') kind = mime.split('/')[0];
        if (kinds.includes(kind)) {
            if (Number(content?.fileLength || 0) > MAX_MEDIA) throw new Error('File 60MB se bari hai');
            return { kind, content, download: src.download };
        }
    }
    return null;
}

let ffmpegPath;
function findFfmpeg() {
    if (ffmpegPath) return ffmpegPath;
    const list = [];
    try { list.push(require('ffmpeg-static')); } catch (_) {}
    try { list.push(require('@ffmpeg-installer/ffmpeg').path); } catch (_) {}
    list.push('ffmpeg');
    ffmpegPath = list.find(c => c && spawnSync(c, ['-version'], { timeout: 8000 }).status === 0);
    if (!ffmpegPath) throw new Error('ffmpeg nahi mila');
    return ffmpegPath;
}

// Runs ffmpeg on one or more buffers and returns the output buffer.
// build(inputPaths, outputPath) returns the argument list.
async function ffmpeg(buffers, ext, build) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'p29-'));
    try {
        const inputs = buffers.map((b, i) => {
            const file = path.join(dir, `in${i}`);
            fs.writeFileSync(file, b);
            return file;
        });
        const out = path.join(dir, `out.${ext}`);
        await new Promise((resolve, reject) => {
            execFile(findFfmpeg(), ['-y', '-hide_banner', ...build(inputs, out)],
                { timeout: 180000, maxBuffer: 16 * 1024 * 1024 },
                (err, _o, stderr) => {
                    if (!err) return resolve();
                    const log = String(stderr);
                    // a silent video has nothing to extract or filter
                    if (/does not contain any stream|matches no streams/.test(log)) return reject(new Error('Is file me awaz (audio) nahi hai'));
                    reject(new Error(log.trim().split('\n').pop() || err.message));
                });
        });
        return fs.readFileSync(out);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
}

module.exports = { def, me, load, save, media, ffmpeg };
