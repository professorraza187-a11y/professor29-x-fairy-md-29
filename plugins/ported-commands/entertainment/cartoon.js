/**
 * .cartoon <name>      — sends the episode directly (first result up to 15 minutes)
 * .cartoon <name> -l   — only list results with links
 */
const yts = require('yt-search');
const { downloadYoutube } = require('../../utils/ytdl');

function fmt(seconds) {
  const s = Number(seconds) || 0;
  const m = Math.floor(s / 60), sec = s % 60;
  return `${m}m ${String(sec).padStart(2, '0')}s`;
}

module.exports = {
  name: 'cartoon',
  aliases: ['cartoons', 'toon', 'kartoon'],
  category: 'entertainment',
  description: 'Send a cartoon episode directly (e.g. .cartoon Tom and Jerry). Add -l to list links',
  usage: '.cartoon <name> [-l]',

  async execute(sock, msg, args, extra) {
    const isFlag = (a) => ['-l', 'list', '-d', 'dl'].includes(a.toLowerCase());
    const wantList = args.some(a => ['-l', 'list'].includes(a.toLowerCase()));
    const wantDownload = !wantList;
    const query = args.filter(a => !isFlag(a)).join(' ').trim();

    if (!query) {
      return extra.reply('🧸 *CARTOON*\n\nUsage:\n• *.cartoon Tom and Jerry* — episode seedha aa jayegi\n• *.cartoon Doraemon urdu*\n• *.cartoon Motu Patlu hindi -l* — sirf list aur links');
    }

    await extra.react('🔎');
    const search = await yts(`${query} cartoon episode`);
    const all = (search.videos || []).filter(v => v.seconds >= 30);

    if (!all.length) {
      await extra.react('❌');
      return extra.reply('❌ Koi cartoon nahi mila. Spelling check kr ka dobara try karein.');
    }

    if (!wantDownload) {
      const videos = all.slice(0, 8);
      let text = `🧸 *CARTOON RESULTS*\n🔎 _${query}_\n━━━━━━━━━━━━━━━━━━\n\n`;
      videos.forEach((v, i) => {
        text += `*${i + 1}. ${v.title}*\n📺 ${v.author?.name || 'Unknown'}  •  ⏱️ ${fmt(v.seconds)}\n🔗 ${v.url}\n\n`;
      });
      text += `━━━━━━━━━━━━━━━━━━\n📥 Episode seedha lene ke liye: *.cartoon ${query}*\n(sirf 15 min tak ki episode WhatsApp ma bheji ja sakti ha)`;
      await extra.reply(text);
      return extra.react('✅');
    }

    const pick = all.find(v => v.seconds <= 900);
    if (!pick) {
      await extra.react('❌');
      return extra.reply('❌ Is naam ki sari episodes 15 min se lambi hain. Links ky liye *.cartoon ' + query + ' -l* use karein.');
    }

    await extra.reply(`⏳ Downloading *${pick.title}* (${fmt(pick.seconds)})...`);
    const res = await downloadYoutube(pick.url, 'video');
    const title = res.title || pick.title;

    await sock.sendMessage(extra.from, {
      video: res.buffer,
      mimetype: 'video/mp4',
      fileName: `${title.replace(/[^\w\s-]/g, '').trim() || 'cartoon'}.mp4`,
      caption: `🧸 *${title}*\n\n> © ᑭᖇOᖴESSOᖇ ²⁹ ᗰᗪ🍷🚩`,
    }, { quoted: msg });
    await extra.react('✅');
  },
};
