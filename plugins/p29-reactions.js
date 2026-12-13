// ============================================
// 💞 REACTIONS (anime GIF) + LOVE commands
//   .kiss @dost  .cuddle  .handhold  .peck  .blush  .wink  .glomp ...
//   .propose @x  .marry @x  .divorce @x  .crush  .date  .lovenote  .missyou  .sorry
// Kisi ko mention karo ya uske message ko reply karo.
// GIF: waifu.pics / nekos.best (dono SFW) → mp4 (WhatsApp me GIF ki tarah chalti hai)
// ============================================
const { cmd } = require('../arslan');
const axios = require('axios');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const bare = (j) => String(j || '').split('@')[0].split(':')[0];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const HTTP = { timeout: 15000, headers: { 'User-Agent': 'Mozilla/5.0' } };

function target(ctx, m) {
    const t = (ctx.mentionedJid && ctx.mentionedJid[0]) || (m.quoted && m.quoted.sender) || null;
    return t && bare(t) !== bare(ctx.sender) ? t : null;
}

function gifToMp4(gif) {
    return new Promise((resolve, reject) => {
        let ff; try { ff = require('ffmpeg-static'); } catch (e) { return reject(e); }
        const base = path.join(os.tmpdir(), `rx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
        fs.writeFileSync(base + '.gif', gif);
        const p = spawn(ff, ['-y', '-i', base + '.gif', '-movflags', 'faststart', '-pix_fmt', 'yuv420p',
            '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-an', base + '.mp4']);
        p.on('error', reject);
        p.on('close', (code) => {
            try {
                if (code !== 0) throw new Error('ffmpeg ' + code);
                resolve(fs.readFileSync(base + '.mp4'));
            } catch (e) { reject(e); } finally {
                try { fs.unlinkSync(base + '.gif'); } catch (_) {}
                try { fs.unlinkSync(base + '.mp4'); } catch (_) {}
            }
        });
    });
}

async function reactionGif(waifu, nekos) {
    const sources = [];
    if (waifu) sources.push(async () => (await axios.get(`https://api.waifu.pics/sfw/${waifu}`, HTTP)).data.url);
    if (nekos) sources.push(async () => (await axios.get(`https://nekos.best/api/v2/${nekos}`, HTTP)).data.results[0].url);
    if (sources.length > 1 && Math.random() < 0.5) sources.reverse(); // variety
    for (const src of sources) {
        try {
            const url = await src();
            if (!url) continue;
            const buf = Buffer.from((await axios.get(url, { ...HTTP, responseType: 'arraybuffer', timeout: 30000 })).data);
            if (!buf.length) continue;
            if (/\.gif($|\?)/i.test(url) || buf.slice(0, 3).toString() === 'GIF') return await gifToMp4(buf);
            return buf;
        } catch (e) { /* agla source */ }
    }
    return null;
}

// [command, waifu.pics category, nekos.best category, "with someone" text, "alone" text, react, aliases]
const REACTIONS = [
    // 💞 love
    ['kiss', 'kiss', 'kiss', '@a ne @b ko kiss kiya 💋', '@a sab ko flying kiss bhej raha hai 😘', '💋', ['chumma', 'pappi']],
    ['cuddle', 'cuddle', 'cuddle', '@a ne @b ko pyar se gale lagaya 🤗💞', '@a ko cuddle chahiye 🥺', '🤗', ['snuggle']],
    ['handhold', 'handhold', 'handhold', '@a ne @b ka haath thaam liya 🤝💖', '@a kisi ka haath thaamna chahta hai 🥺', '💖', ['holdhand', 'haath']],
    ['peck', null, 'peck', '@a ne @b ke gaal par pyari si kiss di 😚', '@a sharma raha hai 😚', '😚', ['cheekkiss']],
    ['blush', 'blush', 'blush', '@b ko dekh kar @a sharma gaya ☺️', '@a sharma raha hai ☺️', '☺️', ['sharma', 'sharmana']],
    ['wink', 'wink', 'wink', '@a ne @b ko aankh maari 😉', '@a aankh maar raha hai 😉', '😉', ['aankh']],
    ['glomp', 'glomp', null, '@a daud kar @b se lipat gaya 🫂', '@a kisi se lipatna chahta hai 🫂', '🫂', ['tacklehug']],
    // 😄 masti
    ['bully', 'bully', null, '@a @b ko tang kar raha hai 😈', '@a sab ko tang kar raha hai 😈', '😈', ['tang']],
    ['cry', 'cry', 'cry', '@b ki wajah se @a ro raha hai 😭', '@a ro raha hai 😭', '😭', ['rona']],
    ['awoo', 'awoo', null, '@a ne @b ke liye awoo kiya 🐺', '@a: Awoooo 🐺', '🐺', []],
    ['smug', 'smug', 'smug', '@a @b ko attitude dikha raha hai 😏', '@a attitude me hai 😏', '😏', ['attitude']],
    ['bonk', 'bonk', null, '@a ne @b ke sar par bonk kiya 🔨', '@a khud ko bonk kar raha hai 🔨', '🔨', []],
    ['yeet', 'yeet', 'yeet', '@a ne @b ko utha kar phenk diya 🚀', '@a sab kuch phenk raha hai 🚀', '🚀', ['phenko']],
    ['wave', 'wave', 'wave', '@a @b ko haath hila raha hai 👋', '@a sab ko hi bol raha hai 👋', '👋', ['bye', 'hii']],
    ['nom', 'nom', 'nom', '@a @b ka khana kha gaya 😋', '@a kuch kha raha hai 😋', '😋', ['khana']],
    ['bite', 'bite', 'bite', '@a ne @b ko kaat liya 😬', '@a kisi ko kaatne wala hai 😬', '😬', ['kaato']],
    ['happy', 'happy', 'happy', '@a @b ki wajah se bohat khush hai 😁', '@a bohat khush hai 😁', '😁', ['khush']],
    ['dance', 'dance', 'dance', '@a @b ke saath naach raha hai 💃', '@a naach raha hai 💃', '💃', ['naach', 'nacho']],
    ['cringe', 'cringe', null, '@b ki harkat par @a ko cringe aa gaya 😬', '@a cringe ho gaya 😬', '😖', []],
    ['baka', null, 'baka', '@a ne @b ko pagal kaha 🤪', '@a: Baka! 🤪', '🤪', ['pagal']],
    ['bored', null, 'bored', '@a @b ke saath bore ho raha hai 🥱', '@a bore ho raha hai 🥱', '🥱', ['bore']],
    ['facepalm', null, 'facepalm', '@b ki baat sun kar @a ne sar pakar liya 🤦', '@a ne sar pakar liya 🤦', '🤦', ['sarpakro']],
    ['feed', null, 'feed', '@a @b ko apne haath se khila raha hai 🍰', '@a ko koi khilaye 🥺', '🍰', ['khilao']],
    ['laugh', null, 'laugh', '@a @b par hans raha hai 😂', '@a hans hans ke lot pot 😂', '😂', ['hanso', 'haha']],
    ['nod', null, 'nod', '@a ne @b ki baat par haan kaha 🙂', '@a: Haan ji 🙂', '🙂', ['haan']],
    ['nope', null, 'nope', '@a ne @b ko saaf mana kar diya 🙅', '@a: Bilkul nahi 🙅', '🙅', ['nahi']],
    ['pout', null, 'pout', '@a @b se naraz hai 😤', '@a moonh bana raha hai 😤', '😤', ['naraz', 'moonh']],
    ['shrug', null, 'shrug', '@a: @b mujhe kya pata 🤷', '@a: Mujhe kya pata 🤷', '🤷', ['pata']],
    ['sleep', null, 'sleep', '@a @b ke paas so gaya 😴', '@a so gaya 😴', '😴', ['sona', 'neend']],
    ['stare', null, 'stare', '@a @b ko ghoor raha hai 👀', '@a ghoor raha hai 👀', '👀', ['ghoor']],
    ['think', null, 'think', '@a @b ke baare me soch raha hai 🤔', '@a soch raha hai 🤔', '🤔', ['socho']],
    ['thumbsup', null, 'thumbsup', '@a ne @b ko shabash di 👍', '@a: Zabardast 👍', '👍', ['shabash']],
    ['tickle', null, 'tickle', '@a @b ko gudgudi kar raha hai 🤭', '@a ko gudgudi ho rahi hai 🤭', '🤭', ['gudgudi']],
    ['yawn', null, 'yawn', '@a @b ki baat sun kar ubaasi le raha hai 🥱', '@a ubaasi le raha hai 🥱', '🥱', ['ubaasi']],
    ['punch', null, 'punch', '@a ne @b ko mukka maara 👊', '@a hawa me mukke maar raha hai 👊', '👊', ['mukka']],
    ['run', null, 'run', '@a @b se bhaag raha hai 🏃', '@a bhaag gaya 🏃', '🏃', ['bhaago']],
    ['lurk', null, 'lurk', '@a chhup kar @b ko dekh raha hai 🫣', '@a chhup kar sab dekh raha hai 🫣', '🫣', ['chhupo']],
    ['handshake', null, 'handshake', '@a ne @b se haath milaya 🤝', '@a haath milana chahta hai 🤝', '🤝', ['haathmilao']],
    ['angry', null, 'angry', '@a @b par gussa hai 😡', '@a gusse me hai 😡', '😡', ['gussa']],
];

for (const [name, waifu, nekos, withTxt, aloneTxt, react, alias] of REACTIONS) {
    cmd({
        pattern: name,
        alias,
        desc: `${react} Anime GIF: .${name} @dost`,
        category: 'reactions',
        react,
        filename: __filename
    }, async (conn, mek, m, ctx) => {
        const t = target(ctx, m);
        const a = '@' + bare(ctx.sender);
        const caption = (t ? withTxt.replace('@b', '@' + bare(t)) : aloneTxt).replace('@a', a);
        const mentions = [ctx.sender, t].filter(Boolean);
        const vid = await reactionGif(waifu, nekos);
        if (vid) {
            await conn.sendMessage(ctx.from, { video: vid, gifPlayback: true, caption, mentions }, { quoted: mek });
        } else {
            await conn.sendMessage(ctx.from, { text: `${react} ${caption}`, mentions }, { quoted: mek });
        }
    });
}

// ───────── 💍 LOVE (text) ─────────
const LOVE_NOTES = [
    'Tum ho to sab kuch hai, tum nahi to kuch bhi nahi 💖',
    'Tumhari muskurahat meri sab se pyari dua hai 🌸',
    'Dil ki har dhadkan sirf tumhara naam leti hai 💓',
    'Chand bhi sharma jaye tumhe dekh kar 🌙',
    'Tum meri subah ki pehli soch aur raat ka aakhri khayal ho ✨',
    'Zindagi khoobsurat hai, kyun ke tum is me ho 🌹',
    'Tumhare saath har pal eid jaisa lagta hai 🎉',
    'Mere dil ka password: tumhara naam 🔐💞',
];
const DATES = [
    'Chand raat ko chhat par chai aur baatein ☕🌙', 'Lahore ki food street par dinner 🍢', 'Saath me lambi drive aur purane gaane 🚗🎶',
    'Beach par sunset dekhna 🌅', 'Ghar par movie night aur popcorn 🍿', 'Ice cream date 🍦', 'Park me picnic 🧺', 'Bike ride aur gol gappe 🏍️',
];

function loveCmd(pattern, alias, react, desc, fn) {
    cmd({ pattern, alias, desc, category: 'love', react, filename: __filename }, async (conn, mek, m, ctx) => {
        const t = target(ctx, m);
        const out = fn(ctx, t);
        if (!out) return;
        await conn.sendMessage(ctx.from, { text: out.text, mentions: [ctx.sender, ...(out.mentions || []), t].filter(Boolean) }, { quoted: mek });
    });
}
const A = (ctx) => '@' + bare(ctx.sender);
const B = (t) => '@' + bare(t);

loveCmd('propose', ['proposal', 'ilu'], '💍', 'Kisi ko propose karo: .propose @x', (ctx, t) => t
    ? { text: `💍 *PROPOSAL* 💍\n\n${A(ctx)} ghutnon ke bal baith kar ${B(t)} se keh raha hai:\n\n_"Kya tum meri zindagi ka hissa banoge?"_ 🌹\n\n${B(t)} ka jawab: *${pick(['HAAN! 😍💖', 'Sochne do... 🤔', 'Pehle rishta ghar bhejo 😂', 'Haan ji 🙈💞', 'Nahi! 💔'])}*` }
    : { text: `💍 Kisko propose karna hai? Mention karo: .propose @naam` });

loveCmd('marry', ['shaadi', 'nikah'], '💒', 'Shaadi: .marry @x', (ctx, t) => t
    ? { text: `💒 *MUBARAK HO!* 💒\n\n${A(ctx)} 💞 ${B(t)}\n\nAaj se dono ek doosre ke ho gaye! 🎊\n🥳 Mithai: ${pick(['Gulab jamun', 'Laddu', 'Jalebi', 'Barfi'])}\n💰 Haq mehar: ${pick(['1 plate biryani', '100 rupay', 'Unlimited pyar', 'Ek chai roz'])}` }
    : { text: `💒 Kis se shaadi karni hai? .marry @naam` });

loveCmd('divorce', ['talaq', 'breakup'], '💔', 'Breakup: .divorce @x', (ctx, t) => t
    ? { text: `💔 *BREAKUP* 💔\n\n${A(ctx)} aur ${B(t)} ke raaste alag ho gaye 😢\nWajah: ${pick(['Late reply karta tha 🐢', 'Biryani share nahi ki 🍛', 'Seen kar ke chhor deta tha 👀', 'Bohat khata tha 🍔', 'Mobile zyada chalata tha 📱'])}` }
    : { text: `💔 Kis se breakup karna hai? .divorce @naam` });

loveCmd('crush', ['mycrush', 'kaunpasand'], '😍', 'Group me aapka crush kaun? .crush', (ctx) => {
    if (!ctx.isGroup) return { text: '❌ Ye command group me chalti hai.' };
    const people = (ctx.participants || []).filter(p => bare(p.id) !== bare(ctx.sender) && bare(p.id) !== bare(ctx.botNumber));
    if (!people.length) return { text: '❌ Group me koi aur nahi mila.' };
    const p = pick(people);
    return { text: `😍 ${A(ctx)} ka secret crush hai...\n\n💘 @${bare(p.id)} 💘\n\nPyar ka percentage: *${Math.floor(Math.random() * 41) + 60}%* 🔥`, mentions: [p.id] };
});

loveCmd('date', ['dateidea', 'datenight'], '🌹', 'Date ka idea: .date @x', (ctx, t) => ({
    text: `🌹 *DATE PLAN* 🌹\n\n${A(ctx)}${t ? ' + ' + B(t) : ''}\n\n📍 ${pick(DATES)}\n⏰ Waqt: ${pick(['Shaam 7 baje', 'Raat 9 baje', 'Jumme ki shaam', 'Sunday dopahar'])}\n💸 Bill: ${t ? pick([A(ctx), B(t), 'Aadha aadha']) : 'Aap ki jeb se 😂'}`,
}));

loveCmd('lovenote', ['lovemsg', 'pyar', 'romantic'], '💌', 'Pyari si love line: .lovenote @x', (ctx, t) => ({
    text: `💌 ${t ? B(t) + ' ke liye ' + A(ctx) + ' ki taraf se:' : 'Love note:'}\n\n_${pick(LOVE_NOTES)}_`,
}));

loveCmd('missyou', ['miss', 'yaad'], '🥺', 'Kisi ko yaad karo: .missyou @x', (ctx, t) => ({
    text: t ? `🥺 ${A(ctx)} ko ${B(t)} ki bohat yaad aa rahi hai... 💭💞` : `🥺 ${A(ctx)} kisi ko bohat miss kar raha hai 💭`,
}));

loveCmd('sorry', ['maafi', 'manao'], '🙏', 'Sorry bolo: .sorry @x', (ctx, t) => ({
    text: t ? `🙏 ${A(ctx)} ${B(t)} se kaan pakar kar sorry keh raha hai 🥺\n_"Maaf kar do na, aainda aisa nahi hoga"_ 💐` : `🙏 Kis se sorry bolna hai? .sorry @naam`,
}));
