/**
 * .waifu — random waifu anime image (kai servers, ek band ho to doosra)
 */
const { getAnimeImage } = require('../../utils/anime');

module.exports = {
  name: 'waifu',
  aliases: ['waifusfw'],
  category: 'anime',
  desc: 'Random waifu anime image',
  usage: 'waifu',
  execute: async (sock, msg, args, extra) => {
    try {
      await extra.react('🌸');
      const image = await getAnimeImage('waifu');
      await sock.sendMessage(extra.from, { image, caption: '🌸 *Waifu*' }, { quoted: msg });
    } catch (error) {
      console.error('[waifu] error:', error.message);
      await extra.reply('❌ ' + error.message);
    }
  }
};
