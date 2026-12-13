/**
 * .drama <naam> [episode]   — episode DHOOND KAR seedha VIDEO bhejta hai
 *   .drama Dar e Nijaat episode 1
 *   .drama Kurulus Osman urdu 45
 *   .drama <youtube link>    — wahi video bhej deta hai
 *   .drama list <naam>       — sirf links ki list (purana tareeqa)
 *
 * Choti episode (95MB tak) normal VIDEO ban kar jati hai.
 * Bari episode (40-60 min wali) mp4 DOCUMENT ban kar jati hai — tap karo,
 * phone ke video player me chal jati hai.
 */
const fs = require('fs');
const yts = require('yt-search');
const { downloadYoutubeToFile } = require('../../utils/ytdl');

const VIDEO_LIMIT = 95 * 1024 * 1024; // is se bari file document ban kar jayegi
const busy = new Set(); // ek chat me ek waqt me ek hi download

function fmt(seconds) {
  const s = Number(seconds) || 0;
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h ? `${h}h ${m}m` : `${m}m ${String(sec).padStart(2, '0')}s`;
}
const mbs = (b) => (b / 1048576).toFixed(1) + ' MB';
const clean = (t) => String(t || 'drama').replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim().slice(0, 90) || 'drama';

// Query me se episode number nikalo: "episode 5", "ep 5", "epi 5", "... 5"
function episodeNo(query) {
  const m = query.match(/\b(?:episode|epi|ep)\.?\s*#?\s*0*(\d{1,4})\b/i) || query.match(/\b0*(\d{1,4})\s*$/);
  return m ? parseInt(m[1], 10) : null;
}

function score(v, query, ep) {
  const title = String(v.title || '').toLowerCase();
  let s = 0;
  const words = query.toLowerCase().replace(/\b(?:episode|epi|ep)\b/g, ' ').split(/[^a-z0-9]+/).filter(w => w.length > 1 && !/^\d+$/.test(w));
  for (const w of words) if (title.includes(w)) s += 2;
  if (ep !== null) {
    const re = new RegExp(`\\b(?:episode|epi|ep)\\.?\\s*[-#:]?\\s*0*${ep}\\b`, 'i');
    if (re.test(title)) s += 12;
    else if (new RegExp(`\\b0*${ep}\\b`).test(title)) s += 4;
    else s -= 6;
  }
  const bad = /\b(promo|teaser|review|reaction|ost|shorts?|trailer|bts|behind the scenes|scene|clip|status)\b/i;
  if (bad.test(title) && !bad.test(query)) s -= 8;
  if (v.seconds >= 15 * 60 && v.seconds <= 90 * 60) s += 3;   // asal episode ki lambai
  return s;
}

async function sendList(extra, query) {
  const search = await yts(/episode|ep\b|ost|full/i.test(query) ? `${query} drama` : `${query} drama full episode`);
  const videos = (search.videos || []).filter(v => v.seconds >= 60).slice(0, 8);
  if (!videos.length) return extra.reply('❌ Koi drama nahi mila. Spelling check kar ke dobara try karein.');
  let text = `🎭 *DRAMA RESULTS*\n🔎 _${query}_\n━━━━━━━━━━━━━━━━━━\n\n`;
  videos.forEach((v, i) => {
    text += `*${i + 1}. ${v.title}*\n📺 ${v.author?.name || 'Unknown'}  •  ⏱️ ${fmt(v.seconds)}\n🔗 ${v.url}\n\n`;
  });
  text += `━━━━━━━━━━━━━━━━━━\n📥 Video mangwane ke liye: *.drama <link>* ya *.drama ${query}*`;
  return extra.reply(text);
}

module.exports = {
  name: 'drama',
  aliases: ['dramas', 'dramasearch', 'episode'],
  category: 'entertainment',
  description: 'Drama episode ki VIDEO bhejta hai (e.g. .drama Dar e Nijaat episode 1)',
  usage: '.drama <drama naam> [episode no]  |  .drama list <naam>',

  async execute(sock, msg, args, extra) {
    let query = args.join(' ').trim();
    if (!query) {
      return extra.reply(
        '🎭 *DRAMA*\n\n' +
        '📥 *Video mangwao:*\n• .drama Dar e Nijaat episode 1\n• .drama Kurulus Osman urdu 45\n• .drama <youtube link>\n\n' +
        '🔗 *Sirf links ki list:*\n• .drama list Mere Humsafar'
      );
    }

    // ── list mode ──
    if (/^(list|search|links?|-l|-list)\b/i.test(query)) {
      query = query.replace(/^(list|search|links?|-l|-list)\b/i, '').trim();
      if (!query) return extra.reply('❌ Drama ka naam bhi likhein.\nExample: .drama list Mere Humsafar');
      await extra.react('🔎');
      await sendList(extra, query);
      return extra.react('✅');
    }

    if (busy.has(extra.from)) {
      return extra.reply('⏳ Is chat me pehle se ek episode download ho rahi hai, thora intezar karein.');
    }

    // ── video dhoondo ──
    await extra.react('🔎');
    let pick;
    const link = query.match(/https?:\/\/(?:www\.|m\.)?(?:youtube\.com|youtu\.be)\/\S+/i);
    if (link) {
      pick = { url: link[0], title: '', seconds: 0 };
      try {
        const id = (link[0].match(/(?:v=|youtu\.be\/|shorts\/|live\/)([\w-]{11})/) || [])[1];
        if (id) {
          const info = await yts({ videoId: id });
          if (info) pick = { url: link[0], title: info.title, seconds: info.seconds };
        }
      } catch (e) { /* title na mile to bhi chalega */ }
    } else {
      const ep = episodeNo(query);
      const base = query.replace(/\b(?:episode|epi|ep)\.?\s*#?\s*\d+\b/i, '').replace(/\s*\d+\s*$/, '').trim();
      const search = await yts(ep !== null ? `${base} episode ${ep} drama` : `${query} drama full episode`);
      const videos = (search.videos || []).filter(v => v.seconds >= 5 * 60 && v.seconds <= 3 * 3600);
      if (!videos.length) {
        await extra.react('❌');
        return extra.reply('❌ Koi episode nahi mili. Spelling check karein, ya *.drama list ' + query + '* try karein.');
      }
      pick = videos
        .map((v, i) => ({ v, s: score(v, query, ep) - i * 0.5 }))   // YouTube ki ranking ko bhi thori ahmiyat
        .sort((a, b) => b.s - a.s)[0].v;
    }

    busy.add(extra.from);
    let file = null;
    try {
      await extra.reply(
        `🎬 *${pick.title || 'Drama episode'}*\n` +
        (pick.seconds ? `⏱️ ${fmt(pick.seconds)}\n` : '') +
        `\n⏳ Download ho rahi hai... lambi episode me 2-5 minute lag sakte hain.`
      );
      await extra.react('⬇️');

      const res = await downloadYoutubeToFile(pick.url, 'video');
      file = res.file;
      const title = clean(res.title || pick.title);
      const caption = `🎭 *${res.title || pick.title || 'Drama'}*\n📦 ${mbs(res.size)}` + (pick.seconds ? `  •  ⏱️ ${fmt(pick.seconds)}` : '');

      if (res.size <= VIDEO_LIMIT) {
        await sock.sendMessage(extra.from, {
          video: { url: file },
          mimetype: 'video/mp4',
          fileName: `${title}.mp4`,
          caption,
        }, { quoted: msg });
      } else {
        await sock.sendMessage(extra.from, {
          document: { url: file },
          mimetype: 'video/mp4',
          fileName: `${title}.mp4`,
          caption: caption + '\n\n▶️ File par tap karein — video player me chal jayegi.',
        }, { quoted: msg });
      }
      await extra.react('✅');
    } catch (e) {
      console.error('[drama] error:', e.message, e.details ? e.details.join(' | ') : '');
      await extra.react('❌');
      await extra.reply(`❌ Episode download nahi ho saki.\n_${e.message}_\n\n🔗 Link: ${pick.url}`);
    } finally {
      busy.delete(extra.from);
      if (file) { try { fs.unlinkSync(file); } catch (_) {} }
    }
  },
};
