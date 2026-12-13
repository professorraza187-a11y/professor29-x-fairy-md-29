// .reactpost <channel post link> [emoji] — isi bot number se post par react (owner only)
const { cmd } = require('../arslan');

cmd({
    pattern: 'reactpost',
    alias: ['postreact', 'rp'],
    desc: 'Channel post link par react: .reactpost <link> ❤️',
    category: 'owner',
    filename: __filename
}, async (conn, mek, m, { args, reply, isOwner }) => {
    if (!isOwner) return reply('❌ Ye command sirf owner ke liye hai.');
    const match = String(args[0] || '').match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]+)\/(\d+)/i);
    if (!match) return reply('❌ Channel *post* ka link dein.\nExample: .reactpost https://whatsapp.com/channel/XXXX/123 ❤️');
    const [, code, postId] = match;
    const emoji = args[1] || '❤️';
    try {
        const meta = await conn.newsletterMetadata('invite', code);
        if (!meta || !meta.id) return reply('❌ Channel nahi mila, link check karein.');
        await conn.newsletterReactMessage(meta.id, postId, emoji);
        return reply(`✅ React bhej diya ${emoji}`);
    } catch (e) {
        console.error('[reactpost]', e.message);
        return reply('❌ React nahi lag saka. Channel par shayad ye emoji allowed nahi.');
    }
});
