// ============================================
// 🎉 FUN PACK — mazay, meters, games aur lateefay (sab offline, kisi API ki zaroorat nahi)
// ============================================
const { def, usage, pick, randInt, num, box } = require('../lib/p29-pack');

// naam se hamesha ek hi percentage (taa ke har dafa jawab na badle)
function hash(str) { let h = 2166136261; for (const c of String(str).toLowerCase().trim()) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return Math.abs(h >>> 0); }
const pct = (seed) => hash(seed) % 101;
const bar = (p) => '█'.repeat(Math.round(p / 10)) + '░'.repeat(10 - Math.round(p / 10));
const nameOf = (ctx) => ctx.input || ctx.pushname || 'Dost';

function meter(name, alias, title, emoji, desc, lines) {
    def(name, { alias, desc, category: 'fun', use: `.${name} <naam>`, react: emoji }, (ctx) => {
        const n = nameOf(ctx), p = pct(name + n);
        const verdict = lines[Math.min(lines.length - 1, Math.floor(p / (101 / lines.length)))];
        return box(`${emoji} ${title}`, [`👤 *${n}*`, `📊 ${bar(p)} *${p}%*`, `💬 ${verdict}`]);
    });
}
meter('iqmeter', ['iqtest', 'dimagmeter'], 'IQ METER', '🧠', 'Aap ka IQ kitna hai? (mazaq ke liye)', ['Chai pee kar dobara try karo 😅', 'Theek thaak, guzara ho jata hai 🙂', 'Achha dimagh hai 👍', 'Wah! Genius ho 🧠', 'Einstein bhi hairaan 🤯']);
meter('luckmeter', ['luckcheck', 'kismat'], 'KISMAT METER', '🍀', 'Aaj aap ki kismat kitni acchi hai?', ['Aaj ghar hi baithna 😬', 'Thori si koshish karni paregi', 'Din theek guzray ga', 'Aaj kismat meharban hai 🍀', 'Lottery kharid lo! 🤑']);
meter('lookmeter', ['cutemeter', 'smartmeter'], 'LOOK METER', '😎', 'Aap kitne smart/cute hain?', ['Sheesha toot gaya 😂', 'Normal si shakal 🙂', 'Achhe lag rahe ho 👌', 'Wah! Kya baat hai 😍', 'Filmstar lag rahe ho 🌟']);
meter('attitudemeter', ['attitude', 'nakhra'], 'ATTITUDE METER', '😏', 'Aap ka attitude kitna hai?', ['Bilkul seedha saada 🙂', 'Thora sa nakhra', 'Achha khasa attitude 😏', 'Nawab sahab! 👑', 'Attitude ka badshah 🔥']);
meter('moodmeter', ['mood', 'moodcheck'], 'MOOD METER', '🎭', 'Aaj ka mood kaisa hai?', ['Mood off hai 😞', 'Thora sust', 'Theek hai', 'Mood acha hai 😊', 'Full josh mein! 🔥']);
meter('desimeter', ['desirate', 'pakistanimeter'], 'DESI METER', '🇵🇰', 'Aap kitne desi hain?', ['Bilkul foreign 🌍', 'Thora thora desi', 'Achhe khase desi', 'Pakke desi 🇵🇰', 'Asli desi — chai aur paratha wala! 🫖']);

def('lovemeter', { alias: ['lovecalc', 'pyarmeter', 'lovepercent'], desc: 'Do naamon ka pyar: .lovemeter Ali Sara', category: 'fun', use: '.lovemeter <naam1> <naam2>', react: '💘' },
    (ctx) => {
        const parts = ctx.input.split(/\s*(?:&|and|\+|aur|x)\s*|\s+/).filter(Boolean);
        if (parts.length < 2) usage('❌ Do naam likhein.\nExample: .lovemeter Ali Sara');
        const [a, b] = [parts[0], parts[parts.length - 1]];
        const p = pct([a, b].map(s => s.toLowerCase()).sort().join('+'));
        const v = p < 25 ? 'Dosti hi theek hai 🙂' : p < 50 ? 'Thori koshish karni paregi 💪' : p < 75 ? 'Achhi jori ban sakti hai 💕' : p < 90 ? 'Wah! Kamaal ki jori 😍' : 'Rab ne bana di jori! 💍';
        return box('💘 PYAR METER', [`👩‍❤️‍👨 *${a}* ❤️ *${b}*`, `📊 ${bar(p)} *${p}%*`, `💬 ${v}`]);
    });
def('friendmeter', { alias: ['dostimeter', 'friendcalc'], desc: 'Do doston ki dosti: .friendmeter Ali Ahmed', category: 'fun', use: '.friendmeter <naam1> <naam2>', react: '🤝' },
    (ctx) => {
        const parts = ctx.input.split(/\s+/).filter(Boolean);
        if (parts.length < 2) usage('❌ Do naam likhein.\nExample: .friendmeter Ali Ahmed');
        const p = pct('f' + [parts[0], parts[parts.length - 1]].map(s => s.toLowerCase()).sort().join('+'));
        return box('🤝 DOSTI METER', [`👬 *${parts[0]}* & *${parts[parts.length - 1]}*`, `📊 ${bar(p)} *${p}%*`, p > 70 ? '💬 Pakke yaar! 🤜🤛' : p > 40 ? '💬 Achhe dost 👍' : '💬 Abhi dosti barhani hai 😄']);
    });

def('coinflip', { alias: ['tosscoin', 'headtail', 'sikka'], desc: 'Sikka uchalo (heads/tails)', category: 'games', use: '.coinflip', react: '🪙' },
    () => `🪙 Sikka uchala... *${Math.random() < 0.5 ? 'HEADS (Chit) 🗿' : 'TAILS (Pat) 🦅'}*`);

def('rolldice', { alias: ['diceroll', 'throwdice'], desc: 'Dice phenko: .rolldice 2d6', category: 'games', use: '.rolldice [NdM]  (jaise 2d6)', react: '🎲' },
    (ctx) => {
        const m = (ctx.args[0] || '1d6').toLowerCase().match(/^(\d{1,2})d(\d{1,3})$/);
        if (!m || +m[1] < 1 || +m[2] < 2) usage('❌ Format: .rolldice 2d6  (2 dice, har ek 6 side wala)');
        const rolls = Array.from({ length: +m[1] }, () => randInt(1, +m[2]));
        return `🎲 *${m[1]}d${m[2]}* → ${rolls.join(' + ')} = *${rolls.reduce((a, b) => a + b, 0)}*`;
    });

def('rps', { alias: ['rockpaper', 'janken'], desc: 'Rock Paper Scissors bot ke sath: .rps rock', category: 'games', use: '.rps <rock/paper/scissors>', react: '✊' },
    (ctx) => {
        const map = { rock: '✊', paper: '✋', scissors: '✌️', r: '✊', p: '✋', s: '✌️', patthar: '✊', kagaz: '✋', kainchi: '✌️' };
        const norm = { r: 'rock', p: 'paper', s: 'scissors', patthar: 'rock', kagaz: 'paper', kainchi: 'scissors' };
        let me = (ctx.args[0] || '').toLowerCase(); me = norm[me] || me;
        if (!map[me]) usage('❌ Chuno: rock, paper ya scissors.\nExample: .rps rock');
        const bot = pick(['rock', 'paper', 'scissors']);
        const win = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
        const res = me === bot ? '🤝 *Barabar!*' : win[me] === bot ? '🎉 *Aap jeet gaye!*' : '🤖 *Bot jeet gaya!*';
        return `${map[me]} Aap  vs  Bot ${map[bot]}\n\n${res}`;
    });

def('slots', { alias: ['slotmachine', 'jackpot'], desc: 'Slot machine khelo', category: 'games', use: '.slots', react: '🎰' },
    () => {
        const s = ['🍒', '🍋', '🍇', '🍉', '⭐', '💎', '7️⃣'];
        const r = [pick(s), pick(s), pick(s)];
        const res = r[0] === r[1] && r[1] === r[2] ? '🎉 *JACKPOT!!!* 🎉' : (r[0] === r[1] || r[1] === r[2] || r[0] === r[2]) ? '✨ Do mil gaye! Thori si jeet.' : '😅 Kuch nahi mila, dobara try karo!';
        return `🎰 ┃ ${r.join(' ┃ ')} ┃ 🎰\n\n${res}`;
    });

def('choose', { alias: ['decide', 'intikhab', 'fesla'], desc: 'Options mein se ek chuno: .choose chai | coffee | lassi', category: 'fun', use: '.choose <op1> | <op2> | <op3>', react: '🤔' },
    (ctx) => {
        const opts = ctx.input.split(/\s*(?:\||,|،| ya | or )\s*/i).map(s => s.trim()).filter(Boolean);
        if (opts.length < 2) usage('❌ Kam az kam 2 options likhein (| ya , se alag karein).\nExample: .choose chai | coffee | lassi');
        return `🤔 Mera faisla: *${pick(opts)}* ✅`;
    });

def('shufflelist', { alias: ['shuffle', 'randomorder', 'teamsplit'], desc: 'List ko mila do / teams banao: .shufflelist a b c d', category: 'fun', use: '.shufflelist <naam1> <naam2> ...', react: '🔀' },
    (ctx) => {
        const items = ctx.input.split(/[\s,|]+/).filter(Boolean);
        if (items.length < 2) usage('❌ Kam az kam 2 naam likhein.\nExample: .shufflelist Ali Ahmed Sara Zain');
        for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
        const half = Math.ceil(items.length / 2);
        return box('🔀 MILAYA GAYA', [...items.map((x, i) => `${i + 1}. ${x}`), '', `🔴 Team A: ${items.slice(0, half).join(', ')}`, `🔵 Team B: ${items.slice(half).join(', ') || '—'}`]);
    });

const LATEEFAY = [
    'Teacher: Bata, sab se tez kya chalta hai?\nStudent: Sir, result! Abhi nikla aur abhi pata chal gaya 😂',
    'Biwi: Aap mujhe bahut yaad aate hain.\nShohar: Main to ghar hi mein hoon!\nBiwi: Isi liye to, jab bahar hote hain tab zyada yaad aate hain 😄',
    'Bacha: Abbu, shaadi kya hoti hai?\nAbbu: Beta, ye wo imtihan hai jis mein pass hone ke baad bhi result nahi aata 😅',
    'Doctor: Aap ko aaram ki zaroorat hai.\nMareez: Doctor sahab, wo to meri biwi ko bhi hai, par wo kehti hai pehle bartan dho lo 😂',
    'Dost 1: Tum itne dubly kyun ho?\nDost 2: Kyunke mujhe wazan ki nahi, bill ki fikar hai 😆',
    'Student: Sir, main exam mein fail kyun hua?\nTeacher: Kyunke tumne jawab nahi, sirf sawal copy kiye the 😂',
    'Ek aadmi ne dukaan par likha: "Udhaar band hai".\nDost: Kyun?\nWo: Kyunke jis ko diya wo wapas aaya hi nahi, ab dukaan bhi band hai 🤣',
    'Ammi: Beta phone chhoro, parhai karo!\nBeta: Ammi, main Google par hi to parh raha hoon!\nAmmi: Haan, aur Google par kya likha hai?\nBeta: ...Ke Ammi sahi keh rahi hain 😅',
    'Mulazim: Sir, mujhe salary badhani chahiye.\nBoss: Pehle kaam badhao.\nMulazim: Theek hai, pehle salary badhaen, phir kaam badhaenge 😎',
    'Gaahak: Ye murghi kitne ki hai?\nDukandaar: 500 ki.\nGaahak: Kal to 400 ki thi!\nDukandaar: Kal wo zinda thi, aaj uska mood kharab hai 😄',
    'Pappu: Mujhe neend nahi aati.\nDoctor: Bhairon ginte raho.\nPappu: Ginte ginte subah ho jati hai, phir school jana parta hai 😩',
    'Bhai: Tum mere bhai ho, mujhe batao, zindagi kya hai?\nDost: Zindagi wo hai jo mobile ki battery 1% par bhi chalti hai 🔋😂',
];
def('mazaq', { alias: ['lateefa', 'urdujoke', 'lateefay'], desc: 'Urdu lateefa suno', category: 'fun', use: '.mazaq', react: '😂' },
    () => `😂 *LATEEFA*\n━━━━━━━━━━━━━━━━━━\n${pick(LATEEFAY)}`);

const MUHAVRAY = [
    ['Nau nagad na tera udhaar', 'Poora paisa ek baar mein milay to behtar hai, udhaar ki umeed par bethna theek nahi.'],
    ['Jaisi karni waisi bharni', 'Jo hum karte hain, uska natija bhi wohi milta hai.'],
    ['Ek anaar sau bimar', 'Cheez kam aur maangne wale bohat.'],
    ['Ankhon ka tara', 'Bohat pyara/azeez.'],
    ['Dudh ka dudh, pani ka pani', 'Sach aur jhoot ka sahi faisla ho jana.'],
    ['Naach na jaane aangan tera', 'Apni kami ka ilzam dosron par dalna.'],
    ['Haath kangan ko arsi kya', 'Jo saamne saaf nazar aaye, usay saboot ki zaroorat nahi.'],
    ['Sabr ka phal meetha hota hai', 'Sabr karne wale ko ant mein bhalai milti hai.'],
    ['Jaisa des waisa bhes', 'Jahan jao, wahan ke rang dhang apna lo.'],
    ['Chor ki dari mein tinka', 'Jo galti kare, wo khud hi dar jata hai.'],
    ['Apni gali mein kutta bhi sher hota hai', 'Apne ilaqay mein har koi bahadur banta hai.'],
    ['Aam ke aam, guthliyon ke daam', 'Do-gunaa faida.'],
];
def('muhavra', { alias: ['proverb', 'kahawat', 'muhavray'], desc: 'Urdu muhavra aur uska matlab', category: 'fun', use: '.muhavra', react: '📜' },
    () => { const [m, t] = pick(MUHAVRAY); return `📜 *MUHAVRA*\n━━━━━━━━━━━━━━━━━━\n✨ *${m}*\n\n📖 *Matlab:* ${t}`; });

const RIDDLES = [
    ['Ek cheez jo jitni dho, utni gandi hoti hai. Wo kya?', 'Pani'],
    ['Mere paas shehar hain par ghar nahi, pahaar hain par zameen nahi, pani hai par machhli nahi. Main kya hoon?', 'Naqsha (Map)'],
    ['Wo kya hai jo bina pairon ke chalta hai?', 'Waqt (Time)'],
    ['Jitna zyada leti hoon, utni chhoti hoti jaati hoon. Main kya hoon?', 'Mombatti / Pencil'],
    ['Wo kya hai jo sab ke paas hai par kisi ko nazar nahi aata?', 'Hawa'],
    ['Aisi kaunsi cheez hai jo tootne ke baad hi kaam ki hoti hai?', 'Anda'],
    ['Wo kya hai jo bolti nahi par sab kuch batati hai?', 'Kitaab'],
    ['Kaunsa mahina sab se chhota hota hai?', 'May (kyunke is mein sirf 3 harf hain)'],
    ['Wo kaunsi cheez hai jis ke paas chaabi hai par taala nahi khulta?', 'Keyboard'],
    ['Ek darwaza hai jo kabhi khulta nahi. Wo kya?', 'Jar (jaar) — "a jar"'],
];
const lastRiddle = new Map();
def('pahelibujho', { alias: ['bujhaarat', 'riddle2'], desc: 'Nayi paheli bujho (jawab ke liye .riddleans)', category: 'games', use: '.riddle', react: '🧩' },
    (ctx) => { const r = pick(RIDDLES); lastRiddle.set(ctx.from, r[1]); return `🧩 *PAHELI*\n━━━━━━━━━━━━━━━━━━\n${r[0]}\n\n_Jawab dekhne ke liye likhein: .riddleans_`; });
def('riddleans', { alias: ['pahelians', 'jawab'], desc: 'Aakhri paheli ka jawab', category: 'games', use: '.riddleans', react: '💡' },
    (ctx) => lastRiddle.has(ctx.from) ? `💡 *Jawab:* ${lastRiddle.get(ctx.from)}` : '❌ Pehle .riddle likhein.');

const TWISTERS = [
    'Kaccha papad, pakka papad, kaccha papad, pakka papad.',
    'Chandi ki chamak chamchamati chamchi.',
    'Ek tha tota, ek thi tuti, tota bola tuti se, tuti boli tote se.',
    'Sheshe ki shelf par sheesha, sheeshe par seen sunehri.',
    'Pita ne piya pani, pani ne piya pita ko.',
    'Kala kutta kaate, kaale kapre kaat kaat kaate.',
    'Bhaag bhagwan bhaag, bhaag ke bhagat bhaage.',
    'Chaar chor chandni raat mein chane chura chuke.',
];
def('tonguetwister', { alias: ['zubantod', 'twister'], desc: 'Zuban tod jumla jaldi bolo!', category: 'fun', use: '.tonguetwister', react: '👅' },
    () => `👅 *ZUBAN TOD*\n━━━━━━━━━━━━━━━━━━\n${pick(TWISTERS)}\n\n_5 baar tez bolo!_ 😜`);

const LINES = [
    'Aap ki muskurahat mere phone ki battery se bhi zyada energy deti hai 🔋😄',
    'Kya aap WiFi hain? Kyunke mujhe aap se connection mehsoos ho raha hai 📶',
    'Aap chai hain kya? Kyunke aap ke bina meri subah shuru nahi hoti ☕',
    'Mera dil Google hai, aur har search ka result aap ho 🔍❤️',
    'Aap mere password jaise ho, kisi ko batana nahi chahta 🔐',
    'Kya aap meri charger hain? Aap ke bina meri jaan nikalti hai 🔌',
];
def('pickupline', { alias: ['flirtline', 'pyarline'], desc: 'Mazahiya pickup line', category: 'fun', use: '.pickupline', react: '😘' },
    () => `😘 *PICKUP LINE*\n━━━━━━━━━━━━━━━━━━\n${pick(LINES)}`);

const FOODS = ['Biryani 🍛', 'Nihari 🥘', 'Haleem 🍲', 'Chicken Karahi 🍗', 'Paratha aur Chai 🫓☕', 'Chapli Kebab 🥙', 'Daal Chawal 🍚', 'Aloo Gosht 🥔', 'Samosa Chaat 🥟', 'Pizza 🍕', 'Burger 🍔', 'Seekh Kebab 🍢', 'Halwa Puri 🥞', 'Lassi aur Paye 🥛', 'Qeema Naan 🫓', 'Pulao 🍚', 'Fried Fish 🐟', 'Shawarma 🌯'];
def('kyakhaen', { alias: ['whattoeat', 'khanakya', 'foodpick'], desc: 'Aaj kya khana chahiye? Bot batayega', category: 'fun', use: '.kyakhaen', react: '🍽️' },
    () => `🍽️ Aaj *${pick(FOODS)}* khao! 😋`);

const BORED = ['Koi purana dost ko call karo 📞', 'Apne kamray ki safai karo 🧹', 'Ek nayi recipe try karo 🍳', 'Koi naya hunar seekho (YouTube par) 🎓', '10 minute ki walk par jao 🚶', 'Koi achi kitaab uthao 📖', 'Apne ghar walon ke sath chai piyo ☕', 'Kuch likhna shuru karo — diary ya shayari ✍️', 'Apni purani tasveerein dekho 🖼️', 'Paani ka glass piyo aur stretching karo 🧘', 'Dil ki baat kisi ko message karo 💌', 'Naye gaane dhoondo aur playlist banao 🎧'];
def('boredom', { alias: ['bored', 'kyakarun', 'timepass'], desc: 'Bore ho rahe ho? Idea lo', category: 'fun', use: '.boredom', react: '🥱' },
    () => `🥱 *Bore ho rahe ho?*\n\n💡 ${pick(BORED)}`);

const CHALLENGES = ['Aaj 8 glass paani piyo 💧', 'Aaj kisi ek insaan ki tareef karo 🌟', 'Aaj 15 minute phone ke bina guzaro 📵', 'Aaj kisi ko dil se shukriya kaho 🙏', 'Aaj subah jaldi utho 🌅', 'Aaj 10 minute walk karo 🚶', 'Aaj koi nayi cheez seekho 🧠', 'Aaj kisi ki madad karo 🤝', 'Aaj meetha kam khao 🍬', 'Aaj raat 11 se pehle so jao 😴'];
def('dailychallenge', { alias: ['challenge', 'aajkachallenge'], desc: 'Aaj ka chhota sa challenge', category: 'fun', use: '.dailychallenge', react: '🎯' },
    () => `🎯 *AAJ KA CHALLENGE*\n\n${pick(CHALLENGES)}`);

const FORTUNES = ['Jald hi koi achi khabar milne wali hai 📩', 'Aap ki mehnat rang layegi 💪', 'Ek purana dost aap ko yaad karega 💭', 'Paise ka koi achha mauqa aane wala hai 💰', 'Sabr karo, behtar waqt aa raha hai ⏳', 'Safar mein barkat hogi ✈️', 'Aaj kisi se muskura kar milo, din ban jayega 😊', 'Aap ki dua qabool hone wali hai 🤲', 'Naya kaam shuru karne ka sahi waqt hai 🚀'];
def('fortunecookie', { alias: ['fortune', 'qismat'], desc: 'Fortune cookie kholo', category: 'fun', use: '.fortunecookie', react: '🥠' },
    () => `🥠 *FORTUNE COOKIE*\n\n✨ ${pick(FORTUNES)}`);

const WYRN = ['Kabhi kisi ka phone chhup kar dekha hai?', 'Kabhi class mein so gaye ho?', 'Kabhi kisi ko galat message bhej diya hai?', 'Kabhi raat ko phone ki wajah se parhai chhorri hai?', 'Kabhi kisi ka khana chura kar khaya hai?', 'Kabhi kisi se jhoot bol kar function se bach nikle ho?'];
def('nhie', { alias: ['neverhaveiever', 'maineneverkiya'], desc: 'Never Have I Ever sawal (group game)', category: 'games', use: '.nhie', react: '🙋' },
    () => `🙋 *NEVER HAVE I EVER*\n\n${pick(WYRN)}\n\n_Jisne kiya hai wo 🙋 reply kare!_`);

const SIGNS = [
    ['Capricorn (Jadi) ♑', '22 Dec', '19 Jan', 'Mehnati, sanjeeda aur zimmedar'],
    ['Aquarius (Dalv) ♒', '20 Jan', '18 Feb', 'Munfarid, zahin aur azaad khayal'],
    ['Pisces (Hoot) ♓', '19 Feb', '20 Mar', 'Hassas, khwab dekhne wala aur rahamdil'],
    ['Aries (Hamal) ♈', '21 Mar', '19 Apr', 'Bahadur, josheela aur leader'],
    ['Taurus (Sor) ♉', '20 Apr', '20 May', 'Sabar wala, wafadar aur mazboot irada'],
    ['Gemini (Jauza) ♊', '21 May', '20 Jun', 'Baatuni, tez aur mazahiya'],
    ['Cancer (Saratan) ♋', '21 Jun', '22 Jul', 'Pyar karne wala, ghar se judaa hua'],
    ['Leo (Asad) ♌', '23 Jul', '22 Aug', 'Itminan wala, himmati aur dilkash'],
    ['Virgo (Sunbula) ♍', '23 Aug', '22 Sep', 'Tafseel pasand aur mehnati'],
    ['Libra (Meezan) ♎', '23 Sep', '22 Oct', 'Insaaf pasand aur milansaar'],
    ['Scorpio (Aqrab) ♏', '23 Oct', '21 Nov', 'Jazbati, raaz rakhne wala aur mazboot'],
    ['Sagittarius (Qaus) ♐', '22 Nov', '21 Dec', 'Aazad, safar pasand aur khush mizaaj'],
];
function zodiac(day, month) {
    const d = month * 100 + day;
    const bounds = [[120, 0], [219, 1], [321, 2], [420, 3], [521, 4], [621, 5], [723, 6], [823, 7], [923, 8], [1023, 9], [1122, 10], [1222, 11]];
    let idx = 0; for (const [b, i] of bounds) if (d >= b) idx = i + 1;
    return SIGNS[idx % 12];
}
def('zodiacsign', { alias: ['zodiac', 'burj', 'starsign'], desc: 'Apna burj dekho: .zodiacsign 15 8 (din mahina)', category: 'fun', use: '.zodiacsign <din> <mahina>', react: '♈' },
    (ctx) => {
        const [d, m] = ctx.input.split(/[\s\/\-.]+/).map(num);
        if (!Number.isInteger(d) || !Number.isInteger(m) || d < 1 || d > 31 || m < 1 || m > 12) usage('❌ Din aur mahina number mein likhein.\nExample: .zodiacsign 15 8  (15 August)');
        const s = zodiac(d, m);
        return box('♈ BURJ', [`📅 Tareekh: ${d}/${m}`, `⭐ Burj: *${s[0]}*`, `📆 Muddat: ${s[1]} – ${s[2]}`, `💬 Khasiyat: ${s[3]}`]);
    });

const NUMEROLOGY = { 1: 'Leader, azaad aur himmati', 2: 'Narm dil, sulah pasand', 3: 'Khush mizaaj, kala-pasand', 4: 'Mehnati, qabil-e-aitmaad', 5: 'Safar pasand, zehin', 6: 'Zimmedar, pyar karne wala', 7: 'Gehra sochne wala, ilm ka shaiq', 8: 'Taqatwar, kaamyab', 9: 'Rahamdil, sab ka khayal rakhne wala' };
def('numerology', { alias: ['nameluck', 'naamnumber'], desc: 'Naam ka lucky number: .numerology Ali', category: 'fun', use: '.numerology <naam>', react: '🔮' },
    (ctx) => {
        const n = ctx.input; if (!n) usage('❌ Naam likhein.\nExample: .numerology Ahmed');
        let s = Array.from(n.toLowerCase()).filter(c => /[a-z]/.test(c)).reduce((a, c) => a + (c.charCodeAt(0) - 96), 0);
        if (!s) usage('❌ Naam English harf mein likhein.');
        while (s > 9) s = String(s).split('').reduce((a, b) => a + +b, 0);
        return box('🔮 NUMEROLOGY', [`👤 Naam: *${n}*`, `🍀 Lucky number: *${s}*`, `💬 ${NUMEROLOGY[s]}`, '_Ye sirf tafreeh ke liye hai._']);
    });

const SUBAH = ['Subah bakhair! Allah aap ka din khushiyon se bhar de ☀️🤲', 'Subah ki pehli kiran aap ke liye ek nayi umeed laaye 🌅', 'Aaj ka din aap ke liye mubarak ho, muskura kar shuru karein 😊', 'Allah aap ko har pareshani se mehfooz rakhe. Subah bakhair! 🌸'];
def('subahbakhair', { alias: ['goodmorning2', 'gm', 'morningwish'], desc: 'Subah bakhair ka message', category: 'fun', use: '.subahbakhair', react: '🌅' },
    () => `🌅 *SUBAH BAKHAIR*\n\n${pick(SUBAH)}`);

def('eidwish', { alias: ['eidmubarak', 'eidcard'], desc: 'Eid Mubarak ka message', category: 'fun', use: '.eidwish [naam]', react: '🌙' },
    (ctx) => `🌙✨ *EID MUBARAK${ctx.input ? ' ' + ctx.input : ''}!* ✨🌙\n\nAllah aap ki ibadaton ko qabool farmaye, aap ki zindagi mein khushiyan, sehat aur barkat de. Aameen 🤲\n\n🕌 Taqabbalallahu minna wa minkum`);

def('jummahwish', { alias: ['jummamubarak', 'jumma'], desc: 'Jumma Mubarak ka message', category: 'fun', use: '.jummahwish', react: '🕌' },
    () => `🕌 *JUMMA MUBARAK* 🕌\n\nAllah aap ki har jaiz dua qabool kare aur aap ko dono jahan ki bhalai ata farmaye. Aameen 🤲\n\n📿 Aaj Durood Shareef ka khaas ehtimam karein.`);

def('ramzanwish', { alias: ['ramadanwish', 'ramzanmubarak'], desc: 'Ramzan Mubarak ka message', category: 'fun', use: '.ramzanwish', react: '🌙' },
    () => `🌙 *RAMZAN MUBARAK* 🌙\n\nAllah is mubarak mahine mein humare roze, ibadaat aur duayein qabool farmaye aur humein jahannum se azaadi ata kare. Aameen 🤲`);

const EMOJIS = ['😀', '😎', '🤩', '🥳', '😴', '🤔', '😇', '🤠', '👻', '🐱', '🦁', '🐼', '🦄', '🍕', '🍔', '🍩', '🚀', '🌈', '🔥', '💎', '🎸', '⚽', '🏆', '🎯', '🌸', '🍀', '⭐', '🌙'];
def('randomemoji', { alias: ['emojipick', 'emojirandom'], desc: 'Random emoji', category: 'fun', use: '.randomemoji', react: '🎲' },
    () => `🎲 ${pick(EMOJIS)}  ${pick(EMOJIS)}  ${pick(EMOJIS)}`);
