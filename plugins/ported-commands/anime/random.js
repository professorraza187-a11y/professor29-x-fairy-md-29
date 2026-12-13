/**
 * .random — kisi random anime ki info + poster
 */
const { getRandomAnime, downloadImage } = require('../../utils/anime');

module.exports = {
  name: 'random',
  aliases: ['animerandom', 'randomanime'],
  category: 'anime',
  desc: 'Random anime ki info',
  usage: 'random',
  execute: async (sock, msg, args, extra) => {
    try {
      await extra.react('🎲');
      const a = await getRandomAnime();
      let caption = `🎌 *${a.title || 'Unknown'}*\n\n`;
      if (a.episodes) caption += `📺 Episodes: ${a.episodes}\n`;
      if (a.status) caption += `📊 Status: ${a.status}\n`;
      if (a.score) caption += `⭐ Score: ${a.score}\n`;
      if (a.synopsis) caption += `\n📝 ${a.synopsis}\n`;
      if (a.link) caption += `\n🔗 ${a.link}`;

      let image = null;
      if (a.thumbnail) { try { image = await downloadImage(a.thumbnail); } catch (e) { image = null; } }
      if (image) await sock.sendMessage(extra.from, { image, caption }, { quoted: msg });
      else await extra.reply(caption);
    } catch (error) {
      console.error('[random anime] error:', error.message);
      await extra.reply('❌ ' + error.message);
    }
  }
};
