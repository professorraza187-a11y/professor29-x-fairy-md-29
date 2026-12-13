const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

// ffmpeg ka rasta: ffmpeg-static -> @ffmpeg-installer -> system "ffmpeg".
// (Railway par ffmpeg-static ka binary kabhi download na ho to bhi chalta rahe.)
let cachedPath;
function getFfmpegPath() {
    if (cachedPath !== undefined) return cachedPath;
    const candidates = [];
    try { candidates.push(require('ffmpeg-static')); } catch (_) {}
    try { candidates.push(require('@ffmpeg-installer/ffmpeg').path); } catch (_) {}
    candidates.push('ffmpeg');
    for (const c of candidates) {
        if (!c) continue;
        try {
            const r = spawnSync(c, ['-version'], { timeout: 8000 });
            if (r.status === 0) { cachedPath = c; return c; }
        } catch (_) {}
    }
    cachedPath = null;
    return null;
}

function runFfmpeg(args) {
    return new Promise((resolve, reject) => {
        const bin = getFfmpegPath();
        if (!bin) return reject(new Error('ffmpeg nahi mila'));
        const proc = spawn(bin, args);
        let stderr = '';
        proc.stderr.on('data', d => { stderr += d.toString(); });
        proc.on('error', reject);
        proc.on('close', code => {
            if (code === 0) resolve();
            else reject(new Error(`ffmpeg exited with code ${code}: ${stderr.slice(-300)}`));
        });
    });
}

const uid = () => `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

/**
 * Converts an audio Buffer (any ffmpeg-readable format — m4a, ogg, wav, etc.)
 * into an MP3 Buffer. `sourceExt` is only used to pick a sensible temp
 * filename; ffmpeg detects the real format from the file content itself.
 */
async function toAudio(buffer, sourceExt = 'm4a') {
    const tmp = os.tmpdir();
    const id = uid();
    const inPath = path.join(tmp, `conv_in_${id}.${sourceExt}`);
    const outPath = path.join(tmp, `conv_out_${id}.mp3`);
    fs.writeFileSync(inPath, buffer);
    try {
        await runFfmpeg(['-y', '-i', inPath, '-vn', '-ar', '44100', '-ac', '2', '-b:a', '128k', outPath]);
        return fs.readFileSync(outPath);
    } finally {
        try { fs.unlinkSync(inPath); } catch (e) {}
        try { fs.unlinkSync(outPath); } catch (e) {}
    }
}

module.exports = { toAudio, getFfmpegPath };
