/**
 * .bio / .services — PROFESSOR²⁹ MD ki bio aur services.
 * DM ka link OWNER_NUMBER (Railway Variable) se khud banta hai,
 * ya OWNER_LINK variable ho to wo use hota hai.
 */
const config = require('../../../config');

function dmLink() {
  if (config.OWNER_LINK) return config.OWNER_LINK;
  const first = (config.OWNER_NUMBER || [])[0];
  const num = String(first || '').replace(/\D/g, '');
  return num ? `https://wa.me/${num}` : '';
}

module.exports = {
  name: 'bio',
  aliases: ['services', 'service', 'mybio', 'about', 'hire', 'adsservices'],
  category: 'general',
  description: '💼 𝛲𝛤𝛩𝐹𝛴𝑆𝑆𝛩𝛤²⁹ ᗰᗪᥫ᭡ bio aur AI ads services',
  usage: '.bio',

  async execute(sock, msg, args, extra) {
    const link = dmLink();
    const text =
      `╔═══════════════════╗\n` +
      `   👑 *𝛲𝛤𝛩𝐹𝛴𝑆𝑆𝛩𝛤²⁹ ᗰᗪᥫ᭡ BIO* 👑\n` +
      `╚═══════════════════╝\n\n` +
      `🎬 *SERVICES:*\n\n` +
      `🤖 AI Ads Creator\n` +
      `📱 UGC Ads\n` +
      `✨ Animation Ads\n` +
      `🎥 Movies Ads\n\n` +
      `━━━━━━━━━━━━━━━━━━\n` +
      `✅ *All services available*\n` +
      `📩 *Come DM now!*\n` +
      (link ? `👉 ${link}\n` : '') +
      `━━━━━━━━━━━━━━━━━━\n` +
      `${config.BOT_NAME}`;
    await extra.react('👑');
    return extra.reply(text);
  },
};
