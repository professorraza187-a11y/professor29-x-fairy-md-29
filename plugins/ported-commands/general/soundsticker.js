/**
 * .soundsticker — video ka animated sticker + us ki awaz (voice note).
 * WhatsApp sticker ke andar awaz support nahi karta, is liye dono alag jate hain.
 */
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const sticker = require('./sticker');
const { toAudio } = require('../../utils/converter');

module.exports = {
  name: 'soundsticker',
  aliases: ['ssticker', 'vsticker', 'avsticker'],
  description: 'Video ka sticker aur us ki awaz',
  usage: '.soundsticker (video ko reply karein)',
  category: 'general',

  async execute(sock, msg, args, extra) {
    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    const target = ctx?.quotedMessage
      ? { key: { remoteJid: extra.from, id: ctx.stanzaId, participant: ctx.participant }, message: ctx.quotedMessage }
      : msg;
    const video = target.message?.videoMessage;

    if (!video) return extra.reply('🎬 Kisi *video* ko reply kar ke .soundsticker likhein.');
    if ((video.seconds || 0) > 60) return extra.reply('❌ Video 1 minute se chhoti honi chahiye.');

    // 1) animated sticker (wahi code jo .sticker use karta hai)
    await sticker.execute(sock, msg, args, extra);

    // 2) us video ki awaz
    try {
      const buffer = await downloadMediaMessage(target, 'buffer', {}, { logger: undefined, reuploadRequest: sock.updateMediaMessage });
      const audio = await toAudio(buffer, 'mp4');
      await sock.sendMessage(extra.from, { audio, mimetype: 'audio/mpeg', ptt: false }, { quoted: msg });
    } catch (e) {
      console.error('[soundsticker] audio:', e.message);
      await extra.reply('⚠️ Is video ki awaz nahi nikal saki (shayad video mein awaz hi nahi).');
    }
  },
};
