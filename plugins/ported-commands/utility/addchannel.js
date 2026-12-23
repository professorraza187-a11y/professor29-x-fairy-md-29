/**
 * Admin Panel ki "Channel React / Force-Join List" WhatsApp se manage karein.
 * (Sirf MAIN OWNER — OWNER_NUMBER — use kar sakta hai; paired numbers nahi)
 *
 *   .addchannel <channel link ya ...@newsletter>   — list mein add
 *   .addchannel   (channel ki forwarded post par reply kar ke)
 *   .delchannel <link / JID / list ka number>       — list se hatao
 *   .channellist                                    — poori list
 *
 * Wahi list hai jo admin panel (/admin) mein dikhti hai — MongoDB mein save
 * hoti hai, aur connected numbers khud us channel ko follow kar lete hain.
 */
const config = require('../../../config');
const db = require('../../../lib/database');
const { findChannel } = require('./getcid.js');

const delay = (ms) => new Promise(r => setTimeout(r, ms));
const list = () => (Array.isArray(config.CHANNEL_IDS) ? config.CHANNEL_IDS : (config.CHANNEL_IDS = []));

function followAll(jid) {
  const sockets = global.__p29Sockets;
  if (!sockets || !sockets.size) return;
  (async () => {
    for (const conn of sockets.values()) {
      try { await conn.newsletterFollow(jid); } catch (_) {}
      try { await conn.subscribeNewsletterUpdates(jid); } catch (_) {}
      await delay(800);
    }
  })().catch(() => {});
}

async function resolveTarget(sock, msg, args) {
  const raw = (args || []).join(' ').trim();
  const direct = raw.match(/(\d{8,}@newsletter)/);
  if (direct) return { id: direct[1], name: '' };
  return findChannel(sock, msg, args);
}

function showList() {
  const l = list();
  if (!l.length) return '📢 *CHANNEL LIST*\n\n_Abhi koi channel add nahi hai._\n\nAdd karne ke liye: .addchannel <channel link>';
  return `📢 *CHANNEL LIST* (${l.length})\n━━━━━━━━━━━━━━━━━━\n` +
    l.map((j, i) => `${i + 1}. ${j}`).join('\n') +
    '\n━━━━━━━━━━━━━━━━━━\n🗑️ Hatane ke liye: .delchannel <number>';
}

module.exports = {
  name: 'addchannel',
  aliases: ['addch', 'delchannel', 'delch', 'removechannel', 'rmchannel', 'channellist', 'listchannel', 'channels'],
  category: 'owner',
  description: '📢 Admin panel ki channel list mein channel add/remove (owner only)',
  usage: '.addchannel <link/JID>  |  .delchannel <link/JID/number>  |  .channellist',

  async execute(sock, msg, args, extra) {
    const { reply, react } = extra;
    if (!extra.isMainOwner) return reply('🔒 Ye command sirf bot owner ke liye hai.');

    const cmd = String(extra.command || '').toLowerCase();

    // ── LIST ──
    if (['channellist', 'listchannel', 'channels'].includes(cmd)) {
      return reply(showList());
    }

    // ── REMOVE ──
    if (['delchannel', 'delch', 'removechannel', 'rmchannel'].includes(cmd)) {
      const raw = (args || []).join(' ').trim();
      let jid = null;
      if (/^\d{1,3}$/.test(raw)) jid = list()[parseInt(raw, 10) - 1] || null;
      else {
        try { jid = (await resolveTarget(sock, msg, args))?.id || null; } catch (e) { return reply(`❌ ${e.message}`); }
      }
      if (!jid) return reply('❌ Konsa channel hatana hai? Link, JID ya list ka number dein.\nExample: .delchannel 2\n\n' + showList());
      if (!list().includes(jid)) return reply(`ℹ️ Ye channel list mein hai hi nahi:\n${jid}`);
      await db.removeManagedChannel(jid);
      const idx = list().indexOf(jid);
      if (idx !== -1) list().splice(idx, 1);
      await react('🗑️');
      return reply(`🗑️ *Channel list se hata diya*\n${jid}`);
    }

    // ── ADD ──
    let ch;
    try {
      await react('⏳');
      ch = await resolveTarget(sock, msg, args);
    } catch (e) {
      await react('❌');
      return reply(`❌ Channel nahi mila: ${String(e.message || '').split('\n')[0]}`);
    }
    if (!ch || !ch.id) {
      await react('❌');
      return reply(
        '📢 *ADD CHANNEL*\n\n' +
        '1️⃣ .addchannel https://whatsapp.com/channel/xxxxx\n' +
        '2️⃣ .addchannel 1203xxxxxxxx@newsletter\n' +
        '3️⃣ Channel ki forwarded post par reply kar ke .addchannel'
      );
    }
    if (list().includes(ch.id)) {
      await react('ℹ️');
      return reply(`ℹ️ Ye channel pehle se list mein hai:\n${ch.id}`);
    }
    const ok = await db.addManagedChannel(ch.id);
    if (!ok) {
      await react('❌');
      return reply('❌ Database mein save nahi hua. Railway mein MONGODB_URI check karein.');
    }
    list().push(ch.id);
    followAll(ch.id);
    await react('✅');
    return reply(
      '✅ *CHANNEL ADMIN PANEL MEIN ADD HO GAYA*\n━━━━━━━━━━━━━━━━━━\n' +
      (ch.name ? `📛 *Name:* ${ch.name}\n` : '') +
      `🆔 *ID:* ${ch.id}\n` +
      `📋 *Total channels:* ${list().length}\n━━━━━━━━━━━━━━━━━━\n` +
      '_Connected numbers is channel ko khud follow kar lenge._'
    );
  },
};
