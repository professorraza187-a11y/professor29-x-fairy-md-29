// .chreact2 <channel post url> [emojis]  -> react to a channel post from THIS bot (owner only)
const { cmd } = require('../arslan');

const { CUTE_EMOJIS: DEFAULT_EMOJIS } = require('../lib/chreact');

function parseEmojis(tokens) {
    const out = [];
    for (const t of tokens.join(' ').replace(/[\[\]()]/g, '').split(/[,+\s]+/)) {
        if (t && /\p{Extended_Pictographic}/u.test(t)) out.push(t);
    }
    return out;
}

cmd({
    pattern: 'chreact2',
    desc: 'React to a WhatsApp channel post',
    category: 'owner',
    react: '🎯',
    use: '.chreact2 <channel_post_url> [emojis]',
    filename: __filename
}, async (conn, mek, m, { args, reply, isOwner }) => {
    try {
        if (!isOwner) return reply('🔒 Ye command sirf owner ke liye hai.');
        const text = (args || []).join(' ');
        const match = text.match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]+)\/(\d+)/i);
        if (!match) {
            return reply('❌ Post ka poora link dein.\n\nExample:\n.chreact2 https://whatsapp.com/channel/CODE/123 😂 🔥');
        }
        const [, code, postId] = match;

        const emojis = parseEmojis(args.filter(a => !a.includes('whatsapp.com')));
        const list = emojis.length ? emojis : DEFAULT_EMOJIS;

        if (typeof conn.newsletterMetadata !== 'function' || typeof conn.newsletterReactMessage !== 'function') {
            return reply('❌ Is bot version mein channel react support nahi hai.');
        }

        const meta = await conn.newsletterMetadata('invite', code);
        const jid = meta && meta.id;
        if (!jid || !String(jid).endsWith('@newsletter')) return reply('❌ Channel nahi mila.');

        const emoji = list[Math.floor(Math.random() * list.length)];
        await conn.newsletterReactMessage(jid, String(postId), emoji);
        return reply(`✅ React bhej diya ${emoji}`);
    } catch (e) {
        return reply(`❌ React nahi lag saka: ${e.message}`);
    }
});
