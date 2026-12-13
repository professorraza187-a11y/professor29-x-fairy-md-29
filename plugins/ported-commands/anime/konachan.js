/**
 * .konachan — random konachan anime image (kai servers, ek band ho to doosra)
 */
const { getAnimeImage } = require('../../utils/anime');

module.exports = {
  name: 'konachan',
  aliases: ['konachansfw'],
  category: 'anime',
  desc: 'Random konachan anime image',
  usage: 'konachan',
  execute: async (sock, msg, args, extra) => {
    try {
      await extra.react('🌸');
      const image = await getAnimeImage('konachan');
      await sock.sendMessage(extra.from, { image, caption: '🌸 *Konachan*' }, { quoted: msg });
    } catch (error) {
      console.error('[konachan] error:', error.message);
      await extra.reply('❌ ' + error.message);
    }
  }
};
