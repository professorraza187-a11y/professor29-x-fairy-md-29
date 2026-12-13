/**
 * .tts <text>  — likha hua text LARKI ki awaz me voice note ban kar aata hai
 *   .tts professor
 *   .tts Assalam o Alaikum, kaise ho?
 *   .tts --en Hello my friend        (English lehja)
 *   .tts --ur آپ کیسے ہیں            (Urdu)
 *   kisi message ko reply kar ke sirf  .tts  likho — wo message bol dega
 *
 * Awaz: Google TTS (female). Roman Urdu / Hindi ke liye default lehja "hi"
 * rakha hai kyun ke wo Roman Urdu ko sab se sahi parhta hai.
 */
const axios = require('axios');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const LANGS = ['hi', 'ur', 'en', 'ar', 'bn', 'pa', 'ta', 'te', 'tr', 'fr', 'es', 'de', 'id', 'ms', 'ru', 'ja', 'ko', 'zh', 'fa', 'it', 'pt'];
const MAX_CHARS = 1000;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

function detectLang(text) {
  if (/[\u0600-\u06FF]/.test(text)) return /[ٹڈڑںےۓہھ]/.test(text) ? 'ur' : 'ar';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  return 'hi';
}

// Google TTS ek dafa me ~200 characters leta hai — text ko jumlon me tor do
function splitText(text, max = 190) {
  const parts = [];
  let cur = '';
  for (const word of text.split(/\s+/)) {
    if ((cur + ' ' + word).trim().length > max) {
      if (cur) parts.push(cur.trim());
      cur = word.length > max ? word.slice(0, max) : word;
    } else {
      cur = (cur + ' ' + word).trim();
    }
  }
  if (cur) parts.push(cur.trim());
  return parts;
}

const ENGINES = [
  (q, tl) => `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&q=${encodeURIComponent(q)}`,
  (q, tl) => `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${tl}&q=${encodeURIComponent(q)}`,
];

async function speakChunk(q, tl) {
  const errors = [];
  for (const build of ENGINES) {
    try {
      const r = await axios.get(build(q, tl), {
        responseType: 'arraybuffer', timeout: 20000,
        headers: { 'User-Agent': UA, Referer: 'https://translate.google.com/' },
      });
      const buf = Buffer.from(r.data);
      if (buf.length < 500 || /html|json/.test(String(r.headers['content-type'] || ''))) throw new Error('bad audio');
      return buf;
    } catch (e) { errors.push(e.message); }
  }
  // aakhri backup: StreamElements (Aditi = female)
  try {
    const r = await axios.get(`https://api.streamelements.com/kappa/v2/speech?voice=Aditi&text=${encodeURIComponent(q)}`, {
      responseType: 'arraybuffer', timeout: 20000, headers: { 'User-Agent': UA },
    });
    const buf = Buffer.from(r.data);
    if (buf.length > 500) return buf;
  } catch (e) { errors.push('streamelements: ' + e.message); }
  throw new Error(errors.join(' | '));
}

function toOpus(mp3) {
  return new Promise((resolve, reject) => {
    let ffmpegPath;
    try { ffmpegPath = require('ffmpeg-static'); } catch (e) { return reject(e); }
    const dir = os.tmpdir();
    const inP = path.join(dir, `tts_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.mp3`);
    const outP = inP.replace(/\.mp3$/, '.ogg');
    fs.writeFileSync(inP, mp3);
    const p = spawn(ffmpegPath, ['-y', '-i', inP, '-vn', '-ac', '1', '-ar', '48000', '-c:a', 'libopus', '-b:a', '64k', outP]);
    p.on('error', (e) => { try { fs.unlinkSync(inP); } catch (_) {} reject(e); });
    p.on('close', (code) => {
      try {
        if (code !== 0) throw new Error('ffmpeg exit ' + code);
        resolve(fs.readFileSync(outP));
      } catch (e) { reject(e); } finally {
        try { fs.unlinkSync(inP); } catch (_) {}
        try { fs.unlinkSync(outP); } catch (_) {}
      }
    });
  });
}

module.exports = {
  name: 'tts',
  aliases: ['say', 'bolo', 'voice', 'awaz'],
  category: 'utility',
  description: 'Text ko larki ki awaz me voice note banata hai',
  usage: '.tts <text>',

  async execute(sock, msg, args, extra) {
    let words = [...args];
    let lang = null;
    if (words[0] && /^--?[a-z]{2}$/i.test(words[0]) && LANGS.includes(words[0].replace(/^-+/, '').toLowerCase())) {
      lang = words.shift().replace(/^-+/, '').toLowerCase();
    }
    let text = words.join(' ').trim();
    if (!text && extra.quoted) text = String(extra.quoted.text || extra.quoted.caption || extra.quoted.conversation || '').trim();

    if (!text) {
      return extra.reply(
        '🎤 *TTS — Larki ki awaz*\n\n' +
        'Usage: *.tts <text>*\n\n' +
        'Examples:\n• .tts professor\n• .tts Assalam o Alaikum, kaise ho?\n• .tts --en Hello my friend\n\n' +
        'Ya kisi message ko reply kar ke sirf *.tts* likhein.'
      );
    }
    if (text.length > MAX_CHARS) text = text.slice(0, MAX_CHARS);
    lang = lang || detectLang(text);

    try {
      await extra.react('🎤');
      await sock.sendPresenceUpdate('recording', extra.from).catch(() => {});
      const chunks = [];
      for (const part of splitText(text)) chunks.push(await speakChunk(part, lang));
      const mp3 = Buffer.concat(chunks);

      let sent = false;
      try {
        const ogg = await toOpus(mp3);
        await sock.sendMessage(extra.from, { audio: ogg, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: msg });
        sent = true;
      } catch (e) {
        console.error('[tts] opus convert failed, sending mp3:', e.message);
      }
      if (!sent) {
        await sock.sendMessage(extra.from, { audio: mp3, mimetype: 'audio/mpeg', ptt: false }, { quoted: msg });
      }
      await extra.react('✅');
    } catch (e) {
      console.error('[tts] error:', e.message);
      await extra.react('❌');
      await extra.reply('❌ Awaz nahi ban saki, thori der baad dobara try karein.');
    } finally {
      sock.sendPresenceUpdate('paused', extra.from).catch(() => {});
    }
  },
};
