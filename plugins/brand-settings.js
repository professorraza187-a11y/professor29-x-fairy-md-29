// ============================================
// 🎨 APNA BOT APNI MARZI SE — har connected number ka apna naam / DP / owner
//   .setbotname <naam>        — bot ka naam (menu, replies ka footer, sab jagah)
//   .setbotdesc <text>        — menu / alive me bot ki description
//   .setbotdp                 — kisi photo ko reply kar ke (ya photo ke caption me) — menu / replies ki photo
//   .setownername <naam>      — menu / alive me owner ka naam
//   .botsettings              — abhi kya set hai
//   .resetbot name|desc|dp|owner|all — wapis default
// Sirf us bot ka owner (jis number par bot chal raha hai) ye badal sakta hai.
// Settings MongoDB me save hoti hain, restart ke baad bhi rehti hain.
// ============================================
const { cmd } = require('../arslan');
const config = require('../config');
const { saveBotBrand, getBotBrand } = require('../lib/database');

const OWNER_ONLY = '❌ Ye command sirf is bot ke owner ke liye hai.';

async function applyBrand(conn, botNumber, patch) {
    const num = String(botNumber || '').replace(/\D/g, '');
    // turant asar (DB na bhi ho to is session me kaam kare)
    conn.brand = { ...(conn.brand || {}), ...patch };
    let saved = false;
    try {
        saved = await Promise.race([saveBotBrand(num, patch), new Promise(r => setTimeout(() => r(false), 8000))]);
    } catch (e) { saved = false; }
    if (saved) {
        try {
            const fresh = await Promise.race([getBotBrand(num), new Promise(r => setTimeout(() => r(null), 5000))]);
            if (fresh) conn.brand = fresh;
        } catch (e) {}
    }
    return saved;
}
const savedNote = (saved) => saved ? '' : '\n\n⚠️ Database se connect nahi ho saka — abhi ke liye lag gaya hai, lekin restart ke baad wapis purana ho jayega. (MONGODB_URI check karein)';

cmd({
    pattern: 'setbotname',
    alias: ['botname', 'changebotname', 'setbot'],
    desc: 'Bot ka naam badlo: .setbotname Fairy MD',
    category: 'settings',
    react: '✏️',
    filename: __filename
}, async (conn, mek, m, { q, reply, isOwner, botNumber }) => {
    if (!isOwner) return reply(OWNER_ONLY);
    const name = String(q || '').trim();
    if (!name) return reply(`✏️ *Bot ka naam*\n\nAbhi: *${(conn.brand && conn.brand.botName) || config.BOT_NAME}*\n\nBadalne ke liye:\n.setbotname Fairy MD`);
    if (Array.from(name).length > 50) return reply('❌ Naam 50 characters se chhota rakhein.');
    const saved = await applyBrand(conn, botNumber, { botName: name });
    return reply(`✅ Bot ka naam ab: *${name}*\n\n.menu likh kar dekhein.${savedNote(saved)}`);
});

cmd({
    pattern: 'setbotdesc',
    alias: ['botdesc', 'setdescription', 'setbotbio'],
    desc: 'Menu me bot ki description: .setbotdesc Sab se tez bot',
    category: 'settings',
    react: '📝',
    filename: __filename
}, async (conn, mek, m, { q, reply, isOwner, botNumber }) => {
    if (!isOwner) return reply(OWNER_ONLY);
    const desc = String(q || '').trim();
    if (!desc) return reply(`📝 *Bot ki description*\n\nAbhi: ${(conn.brand && conn.brand.botDesc) || '_(kuch set nahi)_'}\n\nSet karne ke liye:\n.setbotdesc Sab se tez aur pyara bot 💖\n\n_(Group ki description ke liye .setdesc hai)_`);
    if (desc.length > 300) return reply('❌ Description 300 characters se chhoti rakhein.');
    const saved = await applyBrand(conn, botNumber, { botDesc: desc });
    return reply(`✅ Description set:\n📝 ${desc}${savedNote(saved)}`);
});

cmd({
    pattern: 'setownername',
    alias: ['ownername', 'setowner'],
    desc: 'Menu me owner ka naam: .setownername Raza',
    category: 'settings',
    react: '👑',
    filename: __filename
}, async (conn, mek, m, { q, reply, isOwner, botNumber }) => {
    if (!isOwner) return reply(OWNER_ONLY);
    const name = String(q || '').trim();
    if (!name) return reply(`👑 *Owner ka naam*\n\nAbhi: *${(conn.brand && conn.brand.ownerName) || config.OWNER_NAME}*\n\nBadalne ke liye:\n.setownername Raza`);
    if (Array.from(name).length > 60) return reply('❌ Naam 60 characters se chhota rakhein.');
    const saved = await applyBrand(conn, botNumber, { ownerName: name });
    return reply(`✅ Owner ka naam ab: *${name}*${savedNote(saved)}`);
});

cmd({
    pattern: 'setbotdp',
    alias: ['botdp', 'setbotimage', 'setmenuimage', 'setbotpic'],
    desc: 'Menu / replies ki photo: kisi photo ko reply kar ke .setbotdp',
    category: 'settings',
    react: '🖼️',
    filename: __filename
}, async (conn, mek, m, { reply, isOwner, botNumber }) => {
    if (!isOwner) return reply(OWNER_ONLY);
    const own = m.message && (m.message.imageMessage || (m.message.viewOnceMessageV2 && m.message.viewOnceMessageV2.message && m.message.viewOnceMessageV2.message.imageMessage));
    const quotedIsImage = m.quoted && /imageMessage|stickerMessage/.test(String(m.quoted.type || ''));
    if (!own && !quotedIsImage) {
        return reply('🖼️ *Bot ki DP (menu / replies ki photo)*\n\nKisi photo ko *reply* kar ke likhein: *.setbotdp*\nYa photo bhejte waqt caption me *.setbotdp* likhein.');
    }
    let buf;
    try {
        buf = own ? await m.download() : await m.quoted.download();
    } catch (e) {
        return reply('❌ Photo download nahi ho saki, dobara bhejein.');
    }
    try {
        // chhoti kar ke save karo — fast load, DB me jagah kam
        const sharp = require('sharp');
        buf = await sharp(buf).rotate().resize(900, 900, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
    } catch (e) { /* sharp na chale to asal photo hi */ }
    if (buf.length > 3_500_000) return reply('❌ Photo bohat bari hai, koi chhoti photo bhejein.');
    const saved = await applyBrand(conn, botNumber, { botImage: `data:image/jpeg;base64,${buf.toString('base64')}` });
    return reply(`✅ Bot ki nayi photo lag gayi! .menu likh kar dekhein.${savedNote(saved)}`);
});

cmd({
    pattern: 'botsettings',
    alias: ['mybot', 'mybrand', 'brandinfo'],
    desc: 'Apne bot ka naam / DP / owner / description dekho',
    category: 'settings',
    react: '🎨',
    filename: __filename
}, async (conn, mek, m, { reply, isOwner, prefix }) => {
    if (!isOwner) return reply(OWNER_ONLY);
    const b = conn.brand || {};
    const p = prefix || config.PREFIX || '.';
    return reply(
        `🎨 *Mera Bot*\n\n` +
        `🤖 Naam: *${b.botName || config.BOT_NAME}*${b.botName ? '' : ' _(default)_'}\n` +
        `👑 Owner: *${b.ownerName || config.OWNER_NAME}*${b.ownerName ? '' : ' _(default)_'}\n` +
        `📝 Description: ${b.botDesc || '_(kuch nahi)_'}\n` +
        `🖼️ DP: ${b.botImage ? 'apni photo ✅' : '_(default)_'}\n\n` +
        `*Badalne ke liye:*\n${p}setbotname <naam>\n${p}setbotdesc <text>\n${p}setbotdp (photo ko reply)\n${p}setownername <naam>\n${p}resetbot name|desc|dp|owner|all`
    );
});

cmd({
    pattern: 'resetbot',
    alias: ['resetbrand', 'resetbotname'],
    desc: 'Naam / desc / DP / owner wapis default: .resetbot all',
    category: 'settings',
    react: '♻️',
    filename: __filename
}, async (conn, mek, m, { args, reply, isOwner, botNumber }) => {
    if (!isOwner) return reply(OWNER_ONLY);
    const what = String(args[0] || '').toLowerCase();
    const MAP = { name: { botName: '' }, desc: { botDesc: '' }, dp: { botImage: '' }, owner: { ownerName: '' } };
    let patch;
    if (what === 'all') patch = { botName: '', botDesc: '', botImage: '', ownerName: '' };
    else patch = MAP[what];
    if (!patch) return reply('♻️ Kya reset karna hai?\n.resetbot name\n.resetbot desc\n.resetbot dp\n.resetbot owner\n.resetbot all');
    const saved = await applyBrand(conn, botNumber, patch);
    return reply(`✅ ${what === 'all' ? 'Sab kuch' : what} wapis default ho gaya.${savedNote(saved)}`);
});
