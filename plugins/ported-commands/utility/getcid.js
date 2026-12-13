/**
 * .getcid / .cid / .channelid — WhatsApp CHANNEL ki ID (newsletter JID)
 *
 * 3 tareeqe:
 *   1) .cid https://whatsapp.com/channel/0029Va...      (link se)
 *   2) Channel ki kisi forwarded post par reply kar ke .cid   (link ki zaroorat nahi)
 *   3) Kisi message mein channel link ho to us par reply kar ke .cid
 *
 * FIX: pehle link ke aakhir mein "?mode=..." hota to ID nahi milti thi,
 * aur sirf pehla word check hota tha. Ab sab handle hota hai.
 */

const LINK_RE = /whatsapp\.com\/channel\/([A-Za-z0-9_-]{10,})/i;

function msgText(m) {
  if (!m) return '';
  return m.conversation || m.extendedTextMessage?.text || m.imageMessage?.caption ||
    m.videoMessage?.caption || m.documentMessage?.caption || '';
}

// Message (ya us ke andar kisi bhi type) se contextInfo nikalo
function ctxOf(m) {
  if (!m) return null;
  for (const k of Object.keys(m)) {
    const v = m[k];
    if (v && typeof v === 'object' && v.contextInfo) return v.contextInfo;
  }
  return null;
}

function forwardedChannel(m) {
  const info = ctxOf(m)?.forwardedNewsletterMessageInfo;
  return info && info.newsletterJid ? { id: info.newsletterJid, name: info.newsletterName || '' } : null;
}

/** Shared: message se channel dhoondo. Returns {id,name,followers}|null, ya error throw karta hai */
async function findChannel(sock, msg, args) {
  const ctx = ctxOf(msg.message);
  const quoted = ctx?.quotedMessage;

  // 1) Ye chat khud channel hai
  if (String(msg.key?.remoteJid || '').endsWith('@newsletter')) {
    return { id: msg.key.remoteJid, name: '' };
  }

  // 2) Link (command ke sath ya quoted message mein)
  const text = `${(args || []).join(' ')} ${msgText(quoted)}`;
  const link = text.match(LINK_RE);
  if (link) {
    if (typeof sock.newsletterMetadata !== 'function') throw new Error('Is Baileys version mein channel lookup nahi hai');
    const meta = await sock.newsletterMetadata('invite', link[1]);
    if (!meta || !meta.id) throw new Error('Channel nahi mila. Link sahi hai?');
    const tm = meta.thread_metadata || {};
    return {
      id: meta.id,
      name: meta.name || tm.name?.text || '',
      followers: meta.subscribers ?? tm.subscribers_count ?? '',
    };
  }

  // 3) Channel ki forwarded post par reply
  return forwardedChannel(quoted) || forwardedChannel(msg.message);
}

module.exports = {
  name: 'getcid',
  aliases: ['getchannelid', 'cid', 'channelid', 'chjid', 'channeljid', 'newsletterjid'],
  category: 'utility',
  description: '📢 WhatsApp Channel ki ID (link se ya forwarded post par reply kar ke)',
  usage: '.cid <channel link>  |  channel ki forwarded post par reply kar ke .cid',
  findChannel,

  async execute(sock, msg, args, extra) {
    const { reply, react } = extra;
    try {
      await react('⏳');
      const ch = await findChannel(sock, msg, args);
      if (!ch) {
        await react('❌');
        return reply(
          '📢 *CHANNEL ID*\n\n' +
          '1️⃣ Link ke sath:\n.cid https://whatsapp.com/channel/xxxxxxxx\n\n' +
          '2️⃣ Ya channel ki koi post forward karein, us par reply kar ke *.cid* likhein'
        );
      }
      let info = '📢 *CHANNEL ID MIL GAYI*\n━━━━━━━━━━━━━━━━━━\n';
      if (ch.name) info += `📛 *Name:* ${ch.name}\n`;
      if (ch.followers !== undefined && ch.followers !== '') info += `👥 *Followers:* ${ch.followers}\n`;
      info += `🆔 *ID:* ${ch.id}\n━━━━━━━━━━━━━━━━━━\n_Neeche wala message copy karein_ 👇`;
      await reply(info);
      await reply(ch.id); // alag message taa ke aasani se copy ho
      await react('✅');
    } catch (error) {
      console.error('Get channel ID error:', error.message);
      await react('❌');
      await reply(`❌ Channel ID nahi mil saki: ${String(error.message || '').split('\n')[0]}\n\n💡 Channel ki koi post forward kar ke us par reply mein *.cid* try karein.`);
    }
  },
};
