// WhatsApp account / chat tools and two keyless lookups
const axios = require('axios');
const sharp = require('sharp');
const cheerio = require('cheerio');
const { def, media } = require('../lib/p29-kit');

const digits = s => String(s || '').replace(/\D/g, '');
function targetJid({ m, args, from, isGroup }) {
    const number = digits(args.join(''));
    return m.mentionedJid?.[0] || m.quoted?.sender || (number.length >= 8 ? `${number}@s.whatsapp.net` : (isGroup ? null : from));
}

for (const [name, full] of [['pp', false], ['fullpp', true]]) {
    def(name, 'user', full ? 'Poori photo ko DP banayein (bina crop)' : 'Bot number ki DP lagayein', async (conn, mek, m, { isOwner, reply }) => {
        if (!isOwner) return reply('❌ Sirf owner.');
        const src = media(m, ['image']);
        if (!src) return reply(`🖼️ Photo ko reply kar ke *.${name}* likhein.`);
        let image = await src.download();
        if (full) image = await sharp(image).rotate().resize(720, 720, { fit: 'contain', background: '#000' }).jpeg().toBuffer();
        await conn.updateProfilePicture(conn.user.id.split(':')[0].split('@')[0] + '@s.whatsapp.net', image);
        await reply('✅ DP lag gayi.');
    });
}

def('setstatus', 'whatsapp', 'WhatsApp about badlein', async (conn, mek, m, { q, isOwner, reply }) => {
    if (!isOwner) return reply('❌ Sirf owner.');
    if (!q) return reply('Likhein: *.setstatus Busy*');
    await conn.updateProfileStatus(q.slice(0, 139));
    await reply('✅ About badal diya.');
});

def('whois', 'misc', 'Kisi number ki public info', async (conn, mek, m, ctx) => {
    const jid = targetJid({ m, ...ctx });
    if (!jid) return ctx.reply('Kisi ko tag ya reply karein, ya number likhein.');
    const [dp, status] = await Promise.all([
        conn.profilePictureUrl(jid, 'image').catch(() => null),
        conn.fetchStatus(jid).catch(() => null)
    ]);
    const about = [].concat(status || [])[0]?.status;
    const text = `👤 @${jid.split('@')[0]}\nAbout: ${about?.status || about || 'private'}`;
    await conn.sendMessage(ctx.from, dp ? { image: { url: dp }, caption: text, mentions: [jid] } : { text, mentions: [jid] }, { quoted: mek });
});

def('ison', 'search', 'Numbers WhatsApp par hain ya nahi: .ison 92300..,92301..', async (conn, mek, m, { q, reply }) => {
    const numbers = q.split(/[,\n]/).map(digits).filter(n => n.length >= 8).slice(0, 20);
    if (!numbers.length) return reply('Likhein: *.ison 923001234567,923011234567*');
    const found = await conn.onWhatsApp(...numbers);
    const yes = new Set((found || []).filter(r => r.exists).map(r => digits(r.jid.split('@')[0])));
    await reply(numbers.map(n => `${yes.has(n) ? '✅' : '❌'} ${n}`).join('\n'));
});

def('join', 'group', 'Group link se join', async (conn, mek, m, { q, isOwner, reply }) => {
    if (!isOwner) return reply('❌ Sirf owner.');
    const code = (q || m.quoted?.text || '').match(/chat\.whatsapp\.com\/([\w-]{15,})/)?.[1];
    if (!code) return reply('Likhein: *.join https://chat.whatsapp.com/...*');
    await conn.groupAcceptInvite(code);
    await reply('✅ Join request bhej di / group join ho gaya.');
});

def('common', 'group', 'Is group aur doosre group ke mushtarka members', async (conn, mek, m, { from, q, isGroup, isOwner, participants, reply }) => {
    if (!isOwner) return reply('❌ Sirf owner.');
    const other = q.trim();
    if (!isGroup || !other.endsWith('@g.us')) return reply('Group me likhein: *.common <doosre group ki jid>* (jid ke liye .gjid)');
    const theirs = new Set((await conn.groupMetadata(other)).participants.map(p => p.id));
    const both = participants.map(p => p.id).filter(id => theirs.has(id));
    await conn.sendMessage(from, { text: `👥 Common: ${both.length}\n${both.map(j => '@' + j.split('@')[0]).join('\n')}`, mentions: both }, { quoted: mek });
});

def('react', 'whatsapp', 'Reply kiye message par react: .react 🔥', async (conn, mek, m, { from, args, reply }) => {
    if (!m.quoted || !args[0]) return reply('Message ko reply kar ke likhein: *.react 🔥*');
    await conn.sendMessage(from, { react: { text: args[0], key: m.quoted.key } });
});

def('caption', 'whatsapp', 'Media ka caption badlein', async (conn, mek, m, { from, q, reply }) => {
    const src = media(m, ['image', 'video']);
    if (!src || !q) return reply('Photo/video ko reply kar ke likhein: *.caption naya text*');
    await conn.sendMessage(from, { [src.kind]: await src.download(), caption: q }, { quoted: mek });
});

def('doc', 'whatsapp', 'Media ko document bana kar bhejein', async (conn, mek, m, { from, q, reply }) => {
    const src = media(m, ['image', 'video', 'audio']);
    if (!src) return reply('Media ko reply kar ke *.doc* likhein.');
    const mimetype = src.content.mimetype.split(';')[0];
    const ext = mimetype.split('/')[1].replace('jpeg', 'jpg').replace('mpeg', 'mp3');
    await conn.sendMessage(from, { document: await src.download(), mimetype, fileName: q || `file.${ext}` }, { quoted: mek });
});

def('mforward', 'misc', 'Reply message kai numbers ko: .mforward 92300..,92301..', async (conn, mek, m, { q, isOwner, reply }) => {
    if (!isOwner) return reply('❌ Sirf owner.');
    const jids = q.split(/[,\s]+/).map(j => j.endsWith('@g.us') ? j : (digits(j).length >= 8 ? `${digits(j)}@s.whatsapp.net` : null)).filter(Boolean).slice(0, 10);
    if (!m.quoted || !jids.length) return reply('Message ko reply kar ke likhein: *.mforward 923001234567,923011234567*');
    for (const jid of jids) {
        await conn.sendMessage(jid, { forward: { key: m.quoted.key, message: m.quoted.message } });
        await new Promise(r => setTimeout(r, 1500));
    }
    await reply(`✅ ${jids.length} ko forward kar diya.`);
});

def('clear', 'whatsapp', 'Ye chat bot number se delete karein', async (conn, mek, m, { from, isOwner, reply }) => {
    if (!isOwner) return reply('❌ Sirf owner.');
    await conn.chatModify({ delete: true, lastMessages: [{ key: mek.key, messageTimestamp: mek.messageTimestamp }] }, from);
});

def('cinfo', 'whatsapp', 'Channel info: .cinfo <channel link>', async (conn, mek, m, { q, reply }) => {
    const code = (q || m.quoted?.text || '').match(/whatsapp\.com\/channel\/([\w-]+)/)?.[1];
    if (!code) return reply('Likhein: *.cinfo https://whatsapp.com/channel/...*');
    const meta = await conn.newsletterMetadata('invite', code);
    if (!meta) return reply('❌ Channel nahi mila.');
    const info = meta.thread_metadata || meta;
    await reply(`📢 *${info.name?.text || info.name || '-'}*\nJID: ${meta.id}\nFollowers: ${info.subscribers_count || meta.subscribers || '-'}\n${info.description?.text || info.description || ''}`);
});

def('news', 'misc', 'Taaza khabrein: .news [topic]', async (conn, mek, m, { q, reply }) => {
    const url = q
        ? `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-PK&gl=PK&ceid=PK:en`
        : 'https://news.google.com/rss?hl=en-PK&gl=PK&ceid=PK:en';
    const { data } = await axios.get(url, { timeout: 15000 });
    const $ = cheerio.load(data, { xmlMode: true });
    const items = $('item').slice(0, 7).map((i, el) => `${i + 1}. ${$(el).find('title').text()}`).get();
    await reply(items.length ? `📰 *News${q ? `: ${q}` : ''}*\n\n${items.join('\n\n')}` : 'ℹ️ Koi khabar nahi mili.');
});

def('fullss', 'download', 'Website ka poora screenshot', async (conn, mek, m, { from, q, reply }) => {
    if (!q) return reply('Likhein: *.fullss https://google.com*');
    const url = /^https?:\/\//.test(q) ? q.trim() : `https://${q.trim()}`;
    const { data } = await axios.get(`https://image.thum.io/get/width/1200/fullpage/noanimate/${url}`, { responseType: 'arraybuffer', timeout: 60000 });
    await conn.sendMessage(from, { image: Buffer.from(data), caption: url }, { quoted: mek });
});
