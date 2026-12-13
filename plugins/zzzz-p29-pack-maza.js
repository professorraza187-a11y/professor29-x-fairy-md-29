// ============================================
// 🎉 MAZA PACK — meter, number, unit, text aur group commands (sab offline)
// Jo naam pehle se kisi command ka ho, woh yahan register nahi hota.
// ============================================
const { cmd, commands } = require('../arslan');

const taken = new Set();
for (const c of commands) for (const n of [c.pattern, ...(c.alias || [])]) if (n) taken.add(String(n).toLowerCase());

function add(name, desc, category, fn) {
    if (taken.has(name)) return;
    taken.add(name);
    cmd({ pattern: name, desc, category, filename: __filename }, async (conn, mek, m, ctx) => fn(conn, mek, m, ctx));
}

const rand = (n) => Math.floor(Math.random() * n);
const pick = (a) => a[rand(a.length)];
const tag = (j) => '@' + String(j).split('@')[0].split(':')[0];
const bar = (p) => '█'.repeat(Math.round(p / 10)) + '░'.repeat(10 - Math.round(p / 10));
const target = (m, ctx) => (m.mentionedJid && m.mentionedJid[0]) || (m.quoted && m.quoted.sender) || ctx.sender;

// ───── 1) Maza meters: .<naam> [@dost] ─────
const METERS = {
    brave: '🦁 Bahaduri', lazy: '🛌 Susti', foodie: '🍔 Khane ka shauq', sleepy: '😴 Neend', funny: '😂 Mazahiya pan',
    drama: '🎭 Drama', innocent: '😇 Masoomiyat', genius: '🧠 Zehanat', lucky: '🍀 Qismat', swag: '😎 Swag',
    kanjoos: '🪙 Kanjoosi', gossip: '🗣️ Gossip', gussa: '😡 Ghussa', sharam: '🙈 Sharmeela pan', chai: '☕ Chai ka nasha',
    mobile: '📱 Mobile addiction', gamer: '🎮 Gamer level', hero: '🦸 Hero pan', boss: '👑 Boss level', nakhra: '💅 Nakhra',
    bhulakkar: '🤔 Bhulakkar pan', shopping: '🛍️ Shopping ka shauq', cricket: '🏏 Cricket craze', dosti: '🤝 Wafadari',
    mehnat: '💪 Mehnat', sabar: '🧘 Sabar', attitude: '🔥 Attitude', smile: '😊 Muskurahat', travel: '✈️ Ghoomne ka shauq',
    online: '🟢 Online rehne ki aadat', latif: '🤣 Latifay sunane ka hunar', leader: '🧭 Leadership', cool: '🧊 Coolness',
    creative: '🎨 Creativity', romantic: '🌹 Romantic mood', study: '📚 Parhaku pan', fashion: '👗 Fashion sense',
    biryani: '🍛 Biryani se pyar', selfie: '🤳 Selfie ka shauq', bakbak: '📢 Bak bak',
};
for (const [key, label] of Object.entries(METERS)) {
    add(`${key}meter`, `${label} meter: .${key}meter @dost`, 'fun', (conn, mek, m, ctx) => {
        const who = target(m, ctx), p = rand(101);
        return conn.sendMessage(ctx.from, { text: `${label} *Meter*\n\n${tag(who)}\n${bar(p)} *${p}%*`, mentions: [who] }, { quoted: mek });
    });
}

// ───── 2) Group awards: .<naam> → random member ─────
const AWARDS = {
    king: '👑 Group ka King', queen: '👸 Group ki Queen', star: '🌟 Aaj ka Star', sona: '😴 Sab se bara Sotu',
    khaku: '🍽️ Sab se bara Khaku', joker: '🤡 Group ka Joker', dimag: '🧠 Group ka Dimagh', chupa: '🥷 Khamosh Reader',
    bolu: '📢 Sab se zyada Bolne wala', party: '🎉 Aaj Party kon dega', chaiwala: '☕ Aaj Chai kon pilayega',
    shareef: '😇 Sab se Shareef', captain: '🧢 Aaj ka Captain', singer: '🎤 Group ka Singer', winner: '🏆 Lucky Winner',
};
for (const [key, label] of Object.entries(AWARDS)) {
    add(`g${key}`, `${label}: .g${key}`, 'group', (conn, mek, m, ctx) => {
        const list = (ctx.participants || []).map(p => p.id || p.jid).filter(Boolean);
        if (!ctx.isGroup || !list.length) return ctx.reply('❌ Ye command sirf group mein chalti hai.');
        const who = pick(list);
        return conn.sendMessage(ctx.from, { text: `${label}\n\n➡️ ${tag(who)} 🎊`, mentions: [who] }, { quoted: mek });
    });
}

// ───── 3) Group info ─────
const group = (name, desc, fn) => add(name, desc, 'group', (conn, mek, m, ctx) => {
    if (!ctx.isGroup) return ctx.reply('❌ Ye command sirf group mein chalti hai.');
    return fn(conn, mek, m, ctx, ctx.participants || []);
});
group('gcount', 'Group ke members ki ginti', (c, k, m, ctx, p) => ctx.reply(`👥 Total members: *${p.length}*\n🛡️ Admins: *${p.filter(x => x.admin).length}*`));
group('gname', 'Group ka naam', (c, k, m, ctx) => ctx.reply(`📛 ${ctx.groupName || 'Group'}`));
group('gdesc', 'Group ki description', (c, k, m, ctx) => ctx.reply(`📝 ${(ctx.groupMetadata && ctx.groupMetadata.desc) || 'Koi description nahi.'}`));
group('gid', 'Group ID', (c, k, m, ctx) => ctx.reply(`🆔 ${ctx.from}`));
group('gpair', 'Do random members ki jori', (conn, mek, m, ctx, p) => {
    if (p.length < 2) return ctx.reply('❌ Kam az kam 2 members chahiye.');
    const a = rand(p.length); let b = rand(p.length - 1); if (b >= a) b++;
    const ids = [p[a].id, p[b].id];
    return conn.sendMessage(ctx.from, { text: `🤝 Aaj ke partners: ${tag(ids[0])} + ${tag(ids[1])}`, mentions: ids }, { quoted: mek });
});

// ───── 4) Number commands ─────
const nums = (q) => String(q || '').split(/[\s,]+/).filter(Boolean).map(Number).filter(Number.isFinite);
const fmt = (n) => Number.isFinite(n) ? String(Math.round(n * 10000) / 10000) : 'bohat bara';
const num = (name, desc, need, fn) => add(name, `${desc}: .${name} <number>`, 'tools', (c, k, m, ctx) => {
    const v = nums(ctx.q);
    if (v.length < need) return ctx.reply(`❌ Usage: .${name} ${Array(need).fill('<number>').join(' ')}`);
    return ctx.reply(String(fn(v)));
});
num('square', 'Number ka square', 1, ([a]) => `${a}² = ${fmt(a * a)}`);
num('cube', 'Number ka cube', 1, ([a]) => `${a}³ = ${fmt(a ** 3)}`);
num('sqroot', 'Square root', 1, ([a]) => a < 0 ? '❌ Positive number dein.' : `√${a} = ${fmt(Math.sqrt(a))}`);
num('factorial', 'Factorial (0-170)', 1, ([a]) => {
    if (!Number.isInteger(a) || a < 0 || a > 170) return '❌ 0 se 170 tak poora number dein.';
    let r = 1; for (let i = 2; i <= a; i++) r *= i; return `${a}! = ${r}`;
});
num('isprime', 'Prime number check', 1, ([a]) => {
    if (!Number.isInteger(a) || a > 1e12) return '❌ 1 trillion tak poora number dein.';
    let prime = a > 1; for (let i = 2; prime && i * i <= a; i++) if (a % i === 0) prime = false;
    return `${a} ${prime ? 'prime hai ✅' : 'prime nahi ❌'}`;
});
num('evenodd', 'Even ya odd', 1, ([a]) => Number.isInteger(a) ? `${a} ${a % 2 === 0 ? 'even (juft)' : 'odd (taaq)'} hai` : '❌ Poora number dein.');
num('pahara', 'Pahara / table', 1, ([a]) => Array.from({ length: 10 }, (_, i) => `${a} × ${i + 1} = ${fmt(a * (i + 1))}`).join('\n'));
num('average', 'Average', 2, (v) => `📊 Average: ${fmt(v.reduce((a, b) => a + b, 0) / v.length)}`);
num('total', 'Jama', 2, (v) => `➕ Total: ${fmt(v.reduce((a, b) => a + b, 0))}`);
num('biggest', 'Sab se bara number', 2, (v) => `⬆️ ${Math.max(...v)}`);
num('smallest', 'Sab se chota number', 2, (v) => `⬇️ ${Math.min(...v)}`);
num('percentof', 'X number Y ka kitne % hai', 2, ([a, b]) => b === 0 ? '❌ Doosra number 0 nahi ho sakta.' : `${a}, ${b} ka *${fmt(a / b * 100)}%* hai`);
num('tobinary', 'Binary', 1, ([a]) => Math.trunc(a).toString(2));
num('tooctal', 'Octal', 1, ([a]) => Math.trunc(a).toString(8));
num('digitsum', 'Hindson ka total', 1, ([a]) => `🔢 ${String(Math.trunc(Math.abs(a))).split('').reduce((s, d) => s + (+d || 0), 0)}`);
num('randnum', 'Do numbers ke beech random', 2, ([a, b]) => `🎲 ${Math.floor(Math.random() * (Math.abs(b - a) + 1)) + Math.min(a, b)}`);
add('walink', 'Number ka WhatsApp chat link: .walink 923001234567', 'tools', (c, k, m, ctx) => {
    const n = String(ctx.q || '').replace(/\D/g, '');
    return ctx.reply(n.length >= 10 && n.length <= 15 ? `🔗 https://wa.me/${n}` : '❌ Country code ke saath number dein, jaise .walink 923001234567');
});

// ───── 5) Unit converters ─────
const UNITS = [
    ['km', 'mile', 0.621371], ['mile', 'km', 1.609344], ['m', 'feet', 3.28084], ['feet', 'm', 0.3048],
    ['cm', 'inch', 0.393701], ['inch', 'cm', 2.54], ['kg', 'pound', 2.204623], ['pound', 'kg', 0.453592],
    ['gram', 'ounce', 0.035274], ['ounce', 'gram', 28.349523], ['litre', 'gallon', 0.264172], ['gallon', 'litre', 3.785412],
    ['hour', 'min', 60], ['min', 'sec', 60], ['day', 'hour', 24], ['week', 'day', 7], ['year', 'day', 365],
    ['gb', 'mb', 1024], ['mb', 'kb', 1024], ['tb', 'gb', 1024], ['tola', 'gram', 11.6638], ['gram', 'tola', 0.085735],
    ['marla', 'sqft', 272.25], ['kanal', 'marla', 20], ['acre', 'kanal', 8], ['maund', 'kg', 40],
];
for (const [from, to, f] of UNITS) num(`${from}2${to}`, `${from} se ${to}`, 1, ([a]) => `📐 ${a} ${from} = *${fmt(a * f)}* ${to}`);
num('c2f', 'Celsius se Fahrenheit', 1, ([a]) => `🌡️ ${a}°C = ${fmt(a * 9 / 5 + 32)}°F`);
num('f2c', 'Fahrenheit se Celsius', 1, ([a]) => `🌡️ ${a}°F = ${fmt((a - 32) * 5 / 9)}°C`);

// ───── 6) Text maza ─────
const text = (name, desc, fn) => add(name, `${desc}: .${name} <text>`, 'tools', (c, k, m, ctx) => {
    const t = String(ctx.q || (m.quoted && m.quoted.text) || '').slice(0, 500);
    return ctx.reply(t ? fn(t) : `❌ Usage: .${name} <text>`);
});
text('ulta', 'Text ulta', t => [...t].reverse().join(''));
text('mocktext', 'aLtErNaTe text', t => [...t].map((c, i) => i % 2 ? c.toUpperCase() : c.toLowerCase()).join(''));
text('claptext', 'Har lafz ke beech 👏', t => t.split(/\s+/).join(' 👏 '));
text('hearttext', 'Har lafz ke beech ❤️', t => t.split(/\s+/).join(' ❤️ '));
text('spacetext', 'H a r f alag', t => [...t].join(' '));
text('bigletters', 'CAPITAL text', t => t.toUpperCase());
text('smallletters', 'small text', t => t.toLowerCase());
text('wordcount', 'Lafz ginna', t => `📝 Words: ${t.trim().split(/\s+/).length}\n🔤 Characters: ${[...t].length}`);
text('vowels', 'Vowels ginna', t => `🔤 Vowels: ${(t.match(/[aeiou]/gi) || []).length}`);
text('shuffletext', 'Lafz aage peeche', t => t.split(/\s+/).map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1]).join(' '));
