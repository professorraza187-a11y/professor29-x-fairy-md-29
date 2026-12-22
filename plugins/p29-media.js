// Audio effects and video tools (ffmpeg, no API keys)
const { def, media, ffmpeg } = require('../lib/p29-kit');

// ---------------- audio effects ----------------
const EFFECTS = {
    bass: 'bass=g=15',
    blown: 'acrusher=level_in=4:level_out=1:bits=8:mode=log:aa=1',
    deep: 'asetrate=44100*0.75,aresample=44100,atempo=1.3333',
    earrape: 'volume=12,acrusher=level_in=2:bits=6:mode=log',
    fast: 'atempo=1.5',
    fat: 'asetrate=44100*0.85,aresample=44100,bass=g=8,atempo=1.1765',
    low: 'asetrate=44100*0.9,aresample=44100',
    nightcore: 'asetrate=44100*1.25,aresample=44100',
    pitch: 'asetrate=44100*1.2,aresample=44100,atempo=0.8333',
    robot: "afftfilt=real='hypot(re,im)*sin(0)':imag='hypot(re,im)*cos(0)':win_size=512:overlap=0.75",
    slow: 'atempo=0.75',
    smooth: 'lowpass=f=3500,aecho=0.8:0.7:40:0.25',
    treble: 'treble=g=12',
    tupai: 'asetrate=44100*1.5,aresample=44100,atempo=0.9'
};

for (const [name, filter] of Object.entries(EFFECTS)) {
    def(name, 'audio', `Audio effect: reply to audio/video with .${name}`, async (conn, mek, m, { from, reply, prefix }) => {
        const src = media(m, ['audio', 'video']);
        if (!src) return reply(`🎧 Kisi audio ya video ko reply kar ke *${prefix}${name}* likhein.`);
        const out = await ffmpeg([await src.download()], 'mp3',
            ([i], o) => ['-i', i, '-vn', '-af', `aresample=44100,${filter}`, '-b:a', '128k', o]);
        await conn.sendMessage(from, { audio: out, mimetype: 'audio/mpeg' }, { quoted: mek });
    });
}

// ---------------- audio -> video ----------------
const VISUALS = {
    black: null,
    vector: '[0:a]showwaves=s=640x360:mode=cline:colors=cyan,format=yuv420p[v]',
    avec: '[0:a]avectorscope=s=480x480:zoom=1.5,format=yuv420p[v]',
    histo: '[0:a]ahistogram=s=640x360,format=yuv420p[v]'
};

for (const [name, graph] of Object.entries(VISUALS)) {
    def(name, 'audio', `Audio se video: reply to audio with .${name}`, async (conn, mek, m, { from, reply, prefix }) => {
        const src = media(m, ['audio', 'video']);
        if (!src) return reply(`🎧 Kisi audio ko reply kar ke *${prefix}${name}* likhein.`);
        const out = await ffmpeg([await src.download()], 'mp4', ([i], o) => [
            '-t', '180', '-i', i,
            ...(graph ? ['-filter_complex', graph, '-map', '[v]'] : ['-f', 'lavfi', '-i', 'color=c=black:s=640x360:r=10', '-map', '1:v']),
            '-map', '0:a', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', o]);
        await conn.sendMessage(from, { video: out, mimetype: 'video/mp4' }, { quoted: mek });
    });
}

// ---------------- video tools ----------------
const H264 = ['-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart'];
const EVEN = 'scale=trunc(iw/2)*2:trunc(ih/2)*2';
const sendVideo = (conn, from, mek, video) => conn.sendMessage(from, { video, mimetype: 'video/mp4' }, { quoted: mek });
const sendAudio = (conn, from, mek, audio) => conn.sendMessage(from, { audio, mimetype: 'audio/mpeg' }, { quoted: mek });

def('mp3', 'video', 'Video se MP3', async (conn, mek, m, { from, reply }) => {
    const src = media(m, ['video', 'audio']);
    if (!src) return reply('🎬 Kisi video ko reply kar ke *.mp3* likhein.');
    const out = await ffmpeg([await src.download()], 'mp3', ([i], o) => ['-i', i, '-vn', '-b:a', '128k', o]);
    await sendAudio(conn, from, mek, out);
});

def('compress', 'video', 'Video ka size kam karein', async (conn, mek, m, { from, reply }) => {
    const src = media(m, ['video']);
    if (!src) return reply('🎬 Kisi video ko reply kar ke *.compress* likhein.');
    const out = await ffmpeg([await src.download()], 'mp4',
        ([i], o) => ['-i', i, '-vf', "scale='min(640,iw)':-2", ...H264, '-crf', '32', '-b:a', '96k', o]);
    await sendVideo(conn, from, mek, out);
});

def('reverse', 'video', 'Video/audio ulta karein (pehle 60 sec)', async (conn, mek, m, { from, reply }) => {
    const src = media(m, ['video', 'audio']);
    if (!src) return reply('🎬 Kisi video ya audio ko reply kar ke *.reverse* likhein.');
    const input = await src.download();
    if (src.kind === 'audio') {
        return sendAudio(conn, from, mek, await ffmpeg([input], 'mp3', ([i], o) => ['-t', '60', '-i', i, '-af', 'areverse', o]));
    }
    // try with sound first; silent videos have no audio stream to reverse
    const run = audio => ffmpeg([input], 'mp4', ([i], o) => ['-t', '60', '-i', i, '-vf', `scale='min(480,iw)':-2,reverse`, ...audio, ...H264, o]);
    await sendVideo(conn, from, mek, await run(['-af', 'areverse']).catch(() => run(['-an'])));
});

def('rotate', 'video', '.rotate 90 | 180 | 270', async (conn, mek, m, { from, args, reply }) => {
    const src = media(m, ['video', 'image']);
    const turns = { 90: 'transpose=1', 180: 'hflip,vflip', 270: 'transpose=2' };
    const vf = turns[args[0] || '90'];
    if (!src || !vf) return reply('🔁 Video ya photo ko reply kar ke: *.rotate 90* (ya 180 / 270)');
    const input = await src.download();
    if (src.kind === 'image') {
        const image = await ffmpeg([input], 'jpg', ([i], o) => ['-i', i, '-vf', vf, '-frames:v', '1', o]);
        return conn.sendMessage(from, { image }, { quoted: mek });
    }
    await sendVideo(conn, from, mek, await ffmpeg([input], 'mp4', ([i], o) => ['-i', i, '-vf', `${vf},${EVEN}`, ...H264, o]));
});

def('crop', 'video', '.crop 1:1 | 9:16 | 16:9', async (conn, mek, m, { from, args, reply }) => {
    const src = media(m, ['video', 'image']);
    const match = (args[0] || '1:1').match(/^(\d{1,2}):(\d{1,2})$/);
    if (!src || !match || !+match[1] || !+match[2]) return reply('✂️ Video ya photo ko reply kar ke: *.crop 1:1* (ya 9:16, 16:9)');
    const r = `${+match[1]}/${+match[2]}`;
    const vf = `crop='min(iw,ih*${r})':'min(ih,iw/(${r}))',${EVEN}`;
    const input = await src.download();
    if (src.kind === 'image') {
        const image = await ffmpeg([input], 'jpg', ([i], o) => ['-i', i, '-vf', vf, '-frames:v', '1', o]);
        return conn.sendMessage(from, { image }, { quoted: mek });
    }
    await sendVideo(conn, from, mek, await ffmpeg([input], 'mp4', ([i], o) => ['-i', i, '-vf', vf, ...H264, o]));
});

async function trim(conn, mek, m, { from, args, reply, prefix, command }) {
    const src = media(m, ['video', 'audio']);
    const start = Number(args[0]), end = Number(args[1]);
    if (!src || !(start >= 0) || !(end > start)) {
        return reply(`✂️ Video ya audio ko reply kar ke: *${prefix}${command} 5 20* (5 se 20 second tak)`);
    }
    const video = src.kind === 'video';
    const out = await ffmpeg([await src.download()], video ? 'mp4' : 'mp3', ([i], o) =>
        ['-i', i, '-ss', String(start), '-t', String(end - start), ...(video ? ['-vf', EVEN, ...H264] : ['-vn']), o]);
    await (video ? sendVideo : sendAudio)(conn, from, mek, out);
}
def('trim', 'video', 'Video/audio trim: .trim <start> <end>', trim);
def('cut', 'audio', 'Audio cut: .cut <start> <end>', trim);

// .merge: reply to videos one by one, then .merge done
const queues = new Map();
def('merge', 'video', 'Videos jorein: har video ko .merge, phir .merge done', async (conn, mek, m, { from, sender, args, reply }) => {
    const key = `${conn.user.id}|${from}|${sender}`;
    let queue = queues.get(key);
    if (!queue || Date.now() - queue.at > 600000) queue = { at: Date.now(), videos: [] };
    const action = (args[0] || '').toLowerCase();
    if (action === 'clear') { queues.delete(key); return reply('🗑️ Merge list saaf.'); }
    if (action === 'done') {
        if (queue.videos.length < 2) return reply('🎬 Kam az kam 2 videos add karein.');
        queues.delete(key);
        const out = await ffmpeg(queue.videos, 'mp4', (inputs, o) => {
            const norm = inputs.map((_, n) => `[${n}:v]scale=640:640:force_original_aspect_ratio=decrease,pad=640:640:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30,format=yuv420p[v${n}]`);
            const chain = inputs.map((_, n) => `[v${n}]`).join('');
            return [...inputs.flatMap(i => ['-i', i]), '-filter_complex', `${norm.join(';')};${chain}concat=n=${inputs.length}:v=1:a=0[v]`,
                '-map', '[v]', '-c:v', 'libx264', '-preset', 'veryfast', '-movflags', '+faststart', o];
        });
        return sendVideo(conn, from, mek, out);
    }
    const src = media(m, ['video']);
    if (!src) return reply('🎬 Video ko reply kar ke *.merge* likhein (har video ke liye), phir *.merge done*. Awaz shamil nahi hoti.');
    if (queue.videos.length >= 4) return reply('⚠️ Zyada se zyada 4 videos. *.merge done* likhein.');
    queue.videos.push(await src.download());
    queue.at = Date.now();
    queues.set(key, queue);
    await reply(`✅ Video ${queue.videos.length} add ho gayi. Agli add karein ya *.merge done* likhein.`);
});
