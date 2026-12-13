const axios = require('axios');

// FIX: some-random-api.com ka lyrics endpoint band/paid ho chuka hai, is liye
// har request fail ho kar "masla aa gaya" deti thi. Ab 2 free sources hain:
//   1) lrclib.net (main, koi API key nahi)
//   2) lyrics.ovh (backup)
// Ek fail ho to doosra try hota hai, aur network error ko "gaana nahi mila"
// se alag message milta hai.

const USAGE = 'lyrics <gaane ka naam>';
const UA = 'PROFESSOR29-MD-Bot/1.0 (WhatsApp bot)';
const http = axios.create({ timeout: 15000, headers: { 'User-Agent': UA } });

function stripTimestamps(synced) {
  return String(synced || '')
    .split('\n')
    .map(l => l.replace(/^\s*\[\d{1,2}:\d{2}(?:[.:]\d{1,3})?\]\s*/g, ''))
    .join('\n')
    .trim();
}

// ---- Source 1: lrclib.net ----
async function fromLrclib(query) {
  const { data } = await http.get('https://lrclib.net/api/search', { params: { q: query } });
  if (!Array.isArray(data) || data.length === 0) return null;
  const hit = data.find(r => r.plainLyrics) || data.find(r => r.syncedLyrics) || data[0];
  if (hit.instrumental) {
    return { title: hit.trackName, artist: hit.artistName, lyrics: '🎼 _Ye gaana instrumental hai (is ke bol nahi hain)._' };
  }
  const lyrics = (hit.plainLyrics || '').trim() || stripTimestamps(hit.syncedLyrics);
  if (!lyrics) return null;
  return { title: hit.trackName, artist: hit.artistName, lyrics };
}

// ---- Source 2: lyrics.ovh (backup) ----
async function fromLyricsOvh(query) {
  const { data: sug } = await http.get(`https://api.lyrics.ovh/suggest/${encodeURIComponent(query)}`);
  const first = sug && Array.isArray(sug.data) && sug.data[0];
  if (!first) return null;
  const title = first.title;
  const artist = first.artist && first.artist.name;
  if (!title || !artist) return null;
  const { data } = await http.get(`https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`);
  const lyrics = data && String(data.lyrics || '').replace(/\r/g, '').trim();
  if (!lyrics) return null;
  return { title, artist, lyrics };
}

module.exports = {
  name: 'lyrics',
  category: 'general',
  description: 'Kisi bhi gaane ka naam likh kar uske lyrics (bol) search karein.',
  usage: USAGE,
  aliases: ['songlyrics', 'bol'],

  async execute(sock, msg, args, extra) {
    const songQuery = (args || []).join(' ').trim();
    const prefix = extra.prefix || extra.config?.prefix || '.';

    if (!songQuery) {
      return extra.reply(`Usage: ${prefix}${USAGE}\nExample: ${prefix}lyrics Tum Hi Ho Arijit Singh`);
    }

    await extra.react('🎵');
    await extra.reply('🎵 Lyrics talash kiye ja rahe hain...');

    let result = null;
    let networkFailed = 0;

    for (const source of [fromLrclib, fromLyricsOvh]) {
      try {
        result = await source(songQuery);
        if (result) break;
      } catch (e) {
        networkFailed++;
        console.error(`[CMD LYRICS] ${source.name} failed:`, e.message);
      }
    }

    if (!result) {
      await extra.react('❌');
      if (networkFailed === 2) {
        return extra.reply('⚠️ Lyrics server abhi jawab nahi de raha. Thori der baad dobara try karein.');
      }
      return extra.reply(
        `❌ "${songQuery}" ke lyrics nahi mile.\n\n` +
        `💡 Tip: gaane ke naam ke sath singer ka naam bhi likhein.\n` +
        `Example: ${prefix}lyrics Kesariya Arijit Singh`
      );
    }

    const header =
      `*🎵 ᑭᖇOᖴESSOᖇ ²⁹ ᗰᗪ🍷🚩 Lyrics Finder*\n\n` +
      `🎤 *Title:* ${result.title || songQuery}\n` +
      `👤 *Artist:* ${result.artist || 'Unknown Artist'}\n\n` +
      `📜 *Lyrics:*\n`;

    // Lambe lyrics ko cut karne ke bajaye 3500-character ke hisson mein bhejo
    const full = header + result.lyrics;
    const CHUNK = 3500;
    for (let i = 0; i < full.length; i += CHUNK) {
      await extra.reply(full.slice(i, i + CHUNK));
    }

    await extra.react('✅');
  }
};
