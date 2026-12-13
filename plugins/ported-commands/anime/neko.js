/**
 * .neko — random neko anime image (kai servers, ek band ho to doosra)
 */
const { getAnimeImage } = require('../../utils/anime');

module.exports = {
  name: 'neko',
  aliases: ['nekosfw'],
  category: 'anime',
  desc: 'Random neko anime image',
  usage: 'neko',
  execute: async (sock, msg, args, extra) => {
    try {
      await extra.react('🌸');
      const image = await getAnimeImage('neko');
      await sock.sendMessage(extra.from, { image, caption: '🌸 *Neko*' }, { quoted: msg });
    } catch (error) {
      console.error('[neko] error:', error.message);
      await extra.reply('❌ ' + error.message);
    }
  }
};
