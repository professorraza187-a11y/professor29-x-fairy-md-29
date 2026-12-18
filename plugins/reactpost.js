// .reactpost <channel post link> [emoji] — sab connected bot numbers se post par react (owner only)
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
        // React from EVERY connected bot number (all bot users), not just this one
        const all = global.__p29Sockets ? [...global.__p29Sockets.values()] : [];
        const socks = all.filter(s => s && s.isReady !== false);
        if (!socks.includes(conn)) socks.unshift(conn);
        let okCount = 0, fail = 0;
        for (const s of socks) {
            try {
                await s.newsletterReactMessage(meta.id, postId, emoji);
                okCount++;
            } catch (err) {
                fail++;
                console.error('[reactpost] one session failed:', err.message);
            }
            await new Promise(r => setTimeout(r, 700));
        }
        if (!okCount) return reply('❌ React nahi lag saka. Channel par shayad ye emoji allowed nahi.');
        return reply(`✅ ${emoji} react lag gaya: ${okCount}/${socks.length} bot numbers se` + (fail ? ` (${fail} fail)` : ''));
    } catch (e) {
        console.error('[reactpost]', e.message);
        return reply('❌ React nahi lag saka. Channel par shayad ye emoji allowed nahi.');
    }
});
