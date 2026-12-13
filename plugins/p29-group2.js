// ============================================
// 👥 GROUP TOOLS (naye)
//   .welcomecard on/off/test  — welcome/goodbye ke saath khoobsurat photo card
//   .setgpp      — photo ko reply kar ke: group ki DP badlo
//   .revoke      — group ka purana invite link band, naya link
//   .disappear 24h | 7d | 90d | off — disappearing messages
//   .inactive    — aaj jinhon ne ek bhi message nahi kiya
// ============================================
const { cmd } = require('../arslan');
const { updateUserConfigInMongoDB } = require('../lib/database');

const bare = (j) => String(j || '').split('@')[0].split(':')[0];
function needAdmin(ctx) {
    if (!ctx.isGroup) return '❌ Ye command sirf group me chalti hai.';
    if (!ctx.isAdmins && !ctx.isOwner) return '❌ Ye command sirf group admins ke liye hai.';
    if (!ctx.isBotAdmins) return '❌ Pehle bot ko group admin banayein.';
    return null;
}

cmd({
    pattern: 'welcomecard',
    alias: ['wcard', 'welcomeimage', 'cardwelcome'],
    desc: 'Welcome/goodbye ke saath photo card: .welcomecard on/off/test',
    category: 'settings',
    react: '🎴',
    filename: __filename
}, async (conn, mek, m, ctx) => {
    const { args, reply, isOwner, botNumber, config, from, isGroup, groupName, participants, sender, pushname } = ctx;
    const sub = String(args[0] || '').toLowerCase();
    if (sub === 'test') {
        try {
            const { makeCard, getBotDp } = require('../lib/welcomecard');
            const avatar = await getBotDp(conn);
            const image = await makeCard({ type: 'welcome', name: pushname || bare(sender), count: isGroup ? participants.length : 1, avatar });
            return conn.sendMessage(from, { image, caption: '🎴 Welcome card ka namoona' }, { quoted: mek });
        } catch (e) {
            return reply('❌ Card nahi ban saka: ' + e.message);
        }
    }
    if (!isOwner) return reply('❌ Ye setting sirf bot owner badal sakta hai.');
    const num = String(botNumber || '').replace(/\D/g, '');
    if (sub === 'on') {
        const patch = { WELCOME_CARD: 'true', WELCOME: 'true', GOODBYE: 'true' };
        Object.assign(config || {}, patch);
        await updateUserConfigInMongoDB(num, patch);
        return reply('✅ Welcome card *ON*\nAb naye member ke aane / jaane par bot ki DP wala photo card jayega.\n(.welcome aur .goodbye bhi on kar diye)\n\nNamoona dekhne ke liye: *.welcomecard test*');
    }
    if (sub === 'off') {
        Object.assign(config || {}, { WELCOME_CARD: 'false' });
        await updateUserConfigInMongoDB(num, { WELCOME_CARD: 'false' });
        return reply('✅ Welcome card *OFF* — ab sirf text message jayega.');
    }
    return reply(`🎴 *Welcome Card*\n\nAbhi: ${config && config.WELCOME_CARD === 'true' ? '🟢 ON' : '🔴 OFF'}\n\n.welcomecard on\n.welcomecard off\n.welcomecard test — namoona`);
});

cmd({
    pattern: 'setgpp',
    alias: ['setgrouppp', 'groupdp', 'setgdp', 'gpp'],
    desc: 'Photo ko reply kar ke group ki DP badlo',
    category: 'group',
    react: '🖼️',
    filename: __filename
}, async (conn, mek, m, ctx) => {
    const err = needAdmin(ctx); if (err) return ctx.reply(err);
    const own = m.message && m.message.imageMessage;
    const quotedIsImage = m.quoted && /imageMessage/.test(String(m.quoted.type || ''));
    if (!own && !quotedIsImage) return ctx.reply('🖼️ Kisi photo ko *reply* kar ke *.setgpp* likhein.');
    try {
        const buf = own ? await m.download() : await m.quoted.download();
        await conn.updateProfilePicture(ctx.from, buf);
        ctx.reply('✅ Group ki DP badal di gayi!');
    } catch (e) {
        ctx.reply('❌ DP nahi badal saki: ' + e.message);
    }
});

cmd({
    pattern: 'revoke',
    alias: ['resetlink', 'newlink', 'revokelink'],
    desc: 'Purana group link band kar ke naya link',
    category: 'group',
    react: '🔗',
    filename: __filename
}, async (conn, mek, m, ctx) => {
    const err = needAdmin(ctx); if (err) return ctx.reply(err);
    try {
        const code = await conn.groupRevokeInvite(ctx.from);
        ctx.reply(`✅ Purana link band ho gaya.\n\n🔗 Naya link:\nhttps://chat.whatsapp.com/${code}`);
    } catch (e) {
        ctx.reply('❌ Link reset nahi ho saka: ' + e.message);
    }
});

cmd({
    pattern: 'disappear',
    alias: ['ephemeral', 'disappearing', 'gaib'],
    desc: 'Disappearing messages: .disappear 24h / 7d / 90d / off',
    category: 'group',
    react: '⏳',
    filename: __filename
}, async (conn, mek, m, ctx) => {
    const err = needAdmin(ctx); if (err) return ctx.reply(err);
    const MAP = { '24h': 86400, '1d': 86400, '7d': 604800, '90d': 7776000, off: 0 };
    const sub = String(ctx.args[0] || '').toLowerCase();
    if (!(sub in MAP)) return ctx.reply('⏳ *Disappearing messages*\n\n.disappear 24h\n.disappear 7d\n.disappear 90d\n.disappear off');
    try {
        await conn.groupToggleEphemeral(ctx.from, MAP[sub]);
        ctx.reply(MAP[sub] ? `✅ Ab messages *${sub}* baad khud gaib ho jayenge.` : '✅ Disappearing messages *OFF*.');
    } catch (e) {
        ctx.reply('❌ Setting nahi badal saki: ' + e.message);
    }
});

cmd({
    pattern: 'inactive',
    alias: ['silent', 'khamosh', 'ghosts'],
    desc: 'Aaj jinhon ne group me ek bhi message nahi kiya',
    category: 'group',
    react: '👻',
    filename: __filename
}, async (conn, mek, m, ctx) => {
    if (!ctx.isGroup) return ctx.reply('❌ Ye command sirf group me chalti hai.');
    let stats = null;
    try { stats = require('./utils/groupstats').getStats(ctx.from); } catch (e) {}
    const active = new Set(Object.keys((stats && stats.users) || {}).map(bare));
    const botIds = new Set([bare(conn.user && conn.user.id), bare(conn.user && conn.user.lid)].filter(Boolean));
    const silent = (ctx.participants || []).filter(p => {
        const ids = [p.id, p.lid, p.phoneNumber, p.jid].filter(Boolean).map(bare);
        return !ids.some(i => active.has(i) || botIds.has(i));
    });
    if (!silent.length) return ctx.reply('🎉 Aaj sab members ne message kiya hai — koi khamosh nahi!');
    const show = silent.slice(0, 80);
    const mentions = show.map(p => p.id);
    const text = `👻 *Aaj ke Khamosh Members* (${silent.length}/${ctx.participants.length})\n_(bot ke chalne ke baad se aaj tak)_\n\n` +
        show.map((p, i) => `${i + 1}. @${bare(p.id)}`).join('\n') +
        (silent.length > show.length ? `\n\n...aur ${silent.length - show.length} aur` : '');
    conn.sendMessage(ctx.from, { text, mentions }, { quoted: mek });
});
