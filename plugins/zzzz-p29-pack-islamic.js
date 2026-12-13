// ============================================
// 🕌 ISLAMIC PACK — Hijri tareekh, duain, namaz rakats, Asma-ul-Husna wagairah (sab offline)
// Note: Quran ki ayaat yahan shamil nahi (ghalti ka khatra), sirf mashhoor duain aur masail
// transliteration mein. Tasdeeq ke liye apne aalim se rujoo karein.
// ============================================
const { def, usage, num, box } = require('../lib/p29-pack');
const moment = require('moment-timezone');

const HIJRI_MONTHS = ['Muharram', 'Safar', "Rabi' ul Awwal", "Rabi' ul Aakhir", 'Jumada ul Awwal', 'Jumada ul Aakhir', 'Rajab', "Sha'ban", 'Ramadan', 'Shawwal', "Dhul Qa'dah", 'Dhul Hijjah'];
const MONTH_NOTES = [
    'Islami saal ka pehla mahina. 10 Muharram (Ashura) ko roza rakhna mustahab hai.',
    'Dosra mahina.', 'Teesra mahina.', 'Chautha mahina.', 'Paanchwa mahina.', 'Chhatha mahina.',
    'Hurmat wala mahina. 27 Rajab ko Shab-e-Meraj manayi jati hai.',
    '15 Shaban ko Shab-e-Barat manayi jati hai.',
    'Roze ka mahina. Is mein Quran nazil hua aur Laylatul Qadr hai.',
    '1 Shawwal ko Eid ul Fitr hoti hai.',
    'Hurmat wala mahina, Hajj ki tayyari ke din.',
    'Hajj ka mahina. 9 ko Youm-e-Arafah aur 10 ko Eid ul Adha hoti hai.',
];

// Hijri tareekh (Umm al-Qura calendar). Pakistan mein chand dekhne ki wajah se 1 din ka farq ho sakta hai.
function hijriOf(date) {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'Asia/Karachi' }).formatToParts(date);
    const g = (t) => parseInt(parts.find(p => p.type === t).value, 10);
    return { d: g('day'), m: g('month'), y: g('year') };
}
const hijriText = (h) => `${h.d} ${HIJRI_MONTHS[h.m - 1]} ${h.y} AH`;
const PK = 'Asia/Karachi';

def('hijridate', { alias: ['hijri', 'islamicdate', 'islamitareekh'], desc: 'Aaj ki Islami (Hijri) tareekh', category: 'islamic', use: '.hijridate', react: '📅' },
    () => {
        const now = new Date(), h = hijriOf(now);
        return box('📅 ISLAMI TAREEKH', [`🌙 *${hijriText(h)}*`, `📆 English: ${moment.tz(now, PK).format('dddd, D MMMM YYYY')}`, '_Pakistan mein chand ki ruyat ki wajah se 1 din ka farq ho sakta hai._']);
    });

def('hijriconvert', { alias: ['togregorian', 'dateconvert', 'tohijri'], desc: 'English tareekh ko Hijri mein: .hijriconvert 2026-12-25', category: 'islamic', use: '.hijriconvert <YYYY-MM-DD>', react: '🔄' },
    (ctx) => {
        const t = (ctx.args[0] || '').trim();
        const m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
        if (!m) usage('❌ Tareekh is tarah likhein: YYYY-MM-DD\nExample: .hijriconvert 2026-12-25');
        const date = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12));
        if (Number.isNaN(date.getTime()) || date.getUTCMonth() !== +m[2] - 1) usage('❌ Ye tareekh sahi nahi hai.');
        return `🔄 *${t}*  =  🌙 *${hijriText(hijriOf(date))}*`;
    });

def('islamicmonths', { alias: ['hijrimonths', 'islamimahine'], desc: 'Islami mahino ke naam', category: 'islamic', use: '.islamicmonths', react: '🌙' },
    () => box('🌙 ISLAMI MAHINE', HIJRI_MONTHS.map((n, i) => `*${i + 1}. ${n}*\n    ${MONTH_NOTES[i]}`)));

// Agle islami din tak kitne din
function daysUntil(targetMonth, targetDay) {
    const start = new Date();
    for (let i = 0; i < 400; i++) {
        const d = new Date(start.getTime() + i * 86400000), h = hijriOf(d);
        if (h.m === targetMonth && h.d === targetDay) return i;
    }
    return null;
}
def('islamicevents', { alias: ['countdown_islamic', 'eidcountdown', 'ramzancountdown', 'kitnedinbaqi'], desc: 'Ramzan, Eid wagairah mein kitne din baqi', category: 'islamic', use: '.islamicevents', react: '⏳' },
    () => {
        const ev = [['🌙 Ramzan shuru (1 Ramadan)', 9, 1], ['🎉 Eid ul Fitr (1 Shawwal)', 10, 1], ['⛰️ Youm-e-Arafah (9 Dhul Hijjah)', 12, 9], ['🐑 Eid ul Adha (10 Dhul Hijjah)', 12, 10], ['🗓️ Islami naya saal (1 Muharram)', 1, 1], ['🤲 Ashura (10 Muharram)', 1, 10]];
        const rows = ev.map(([n, m, d]) => { const k = daysUntil(m, d); return `${n}\n    ⏳ *${k === null ? '?' : k === 0 ? 'Aaj!' : k + ' din baqi'}*`; });
        return box('⏳ ISLAMI ONE-LINE COUNTDOWN', [...rows, '_Chand ki ruyat se 1-2 din ka farq mumkin hai._']);
    });

const RAKATS = [
    ['🌅 Fajr', '2 Sunnat (muakkada) + 2 Farz'],
    ['☀️ Zuhr', '4 Sunnat (muakkada) + 4 Farz + 2 Sunnat (muakkada) + 2 Nafl'],
    ['🌤️ Asr', '4 Sunnat (ghair muakkada) + 4 Farz'],
    ['🌇 Maghrib', '3 Farz + 2 Sunnat (muakkada) + 2 Nafl'],
    ['🌙 Isha', '4 Sunnat (ghair muakkada) + 4 Farz + 2 Sunnat (muakkada) + 2 Nafl + 3 Witr + 2 Nafl'],
    ['🕌 Jumma', '4 Sunnat + 2 Farz (khutbay ke baad) + 4 Sunnat + 2 Sunnat + 2 Nafl'],
];
def('namazrakats', { alias: ['rakats', 'rakat', 'namazchart'], desc: 'Paanch namazon ki rakats (Hanafi)', category: 'islamic', use: '.namazrakats', react: '🕌' },
    () => box('🕌 NAMAZ KI RAKATS (Hanafi)', [...RAKATS.map(([n, r]) => `*${n}*\n    ${r}`), '_Tafseel ke liye apne aalim se pooch lein._']));

def('wuduguide', { alias: ['wuzu', 'wudu_tareeqa', 'wazu'], desc: 'Wuzu ka tareeqa', category: 'islamic', use: '.wuduguide', react: '💧' },
    () => box('💧 WUZU KA TAREEQA', ['1️⃣ Dil mein wuzu ki niyyat karein', '2️⃣ "Bismillah" kehein', '3️⃣ Dono hath kalaiyon tak 3 baar dhoen', '4️⃣ Kulli karein (3 baar) — miswak karein', '5️⃣ Naak mein pani daal kar saaf karein (3 baar)', '6️⃣ Poora chehra 3 baar dhoen', '7️⃣ Pehle dayan phir bayan hath kohniyon samet 3 baar dhoen', '8️⃣ Sar ka masah karein (ek baar)', '9️⃣ Kaanon ka masah karein', '🔟 Pehle dayan phir bayan paon takhnon samet 3 baar dhoen', '✅ Aakhir mein Kalma Shahadat parhein']));

def('ghuslguide', { alias: ['ghusl', 'ghusl_tareeqa', 'gusul'], desc: 'Ghusl ka tareeqa', category: 'islamic', use: '.ghuslguide', react: '🚿' },
    () => box('🚿 GHUSL KA TAREEQA', ['1️⃣ Dil mein ghusl ki niyyat karein', '2️⃣ Dono hath gat-tay tak dhoen', '3️⃣ Istinja karein aur jism par jahan najasat ho dhoen', '4️⃣ Mukammal wuzu karein', '5️⃣ Sar par 3 baar pani bahayen', '6️⃣ Phir dayen kandhay par, phir bayen kandhay par pani bahayen', '7️⃣ Poore jism par is tarah pani pohanchayen ke koi hissa khushk na rahe', '_Kulli aur naak mein pani daalna ghusl mein farz hai._']));

def('tasbeehguide', { alias: ['tasbeeh', 'tasbih', 'namazkebaad'], desc: 'Namaz ke baad ki tasbeeh', category: 'islamic', use: '.tasbeehguide', react: '📿' },
    () => box('📿 NAMAZ KE BAAD KI TASBEEH', ['1️⃣ *Subhanallah* — 33 baar', '2️⃣ *Alhamdulillah* — 33 baar', '3️⃣ *Allahu Akbar* — 34 baar', '', '_Phir Ayatul Kursi aur dua mangein._']));

def('jummahsunnat', { alias: ['jummaadab', 'jummasunnahs', 'jummakiamal'], desc: 'Jumma ke din ki sunnatein', category: 'islamic', use: '.jummahsunnat', react: '🕌' },
    () => box('🕌 JUMMA KI SUNNATEIN', ['🚿 Ghusl karna', '👔 Saaf suthre/acchay kapre pehenna', '🌸 Khushboo (itr) lagana', '🪥 Miswak karna', '🚶 Masjid jaldi pohanchna', '📖 Surah Al-Kahf ki tilawat', '📿 Kasrat se Durood Shareef parhna', '🤲 Aaj dua qabool hone ki ghari ki talaash']));

def('kalmalist', { alias: ['kalma', 'kalmay', 'sixkalma'], desc: 'Chhe Kalmay (transliteration)', category: 'islamic', use: '.kalmalist [1-6]', react: '☪️' },
    (ctx) => {
        const K = [
            ['Pehla Kalma — Tayyab', 'La ilaha illallahu Muhammadur Rasulullah'],
            ['Dusra Kalma — Shahadat', "Ash-hadu an la ilaha illallahu wahdahu la sharika lahu wa ash-hadu anna Muhammadan abduhu wa rasuluhu"],
            ['Teesra Kalma — Tamjeed', "Subhanallahi walhamdulillahi wa la ilaha illallahu wallahu akbar, wa la hawla wa la quwwata illa billahil aliyyil azeem"],
            ['Chautha Kalma — Tawheed', "La ilaha illallahu wahdahu la sharika lahu, lahul mulku wa lahul hamdu, yuhyi wa yumeetu wa huwa hayyun la yamootu abadan abada, zul jalali wal ikram, biyadihil khair, wa huwa ala kulli shay'in qadeer"],
            ['Paanchwa Kalma — Astaghfar', "Astaghfirullaha rabbi min kulli dhambin adhnabtuhu amadan aw khata'an sirran aw alaniyatan wa atubu ilayhi minaz zambil lazi a'lamu wa minaz zambil lazi la a'lamu innaka anta allamul ghuyubi wa sattarul uyubi wa ghaffaruz zunubi wa la hawla wa la quwwata illa billahil aliyyil azeem"],
            ['Chhata Kalma — Radd-e-Kufr', "Allahumma inni a'udhu bika min an ushrika bika shay'an wa ana a'lamu bihi wa astaghfiruka lima la a'lamu bihi, tubtu anhu wa tabarra'tu minal kufri wash shirki wal kidhibi wal ghibati wal bid'ati wan namimati wal fawahishi wal buhtani wal ma'asi kullaha, wa aslamtu wa aqulu la ilaha illallahu Muhammadur Rasulullah"],
        ];
        const n = parseInt(ctx.args[0], 10);
        const list = n >= 1 && n <= 6 ? [K[n - 1]] : K;
        return `☪️ *KALMAY*\n━━━━━━━━━━━━━━━━━━\n` + list.map(([t, x]) => `*${t}*\n${x}`).join('\n\n') + `\n━━━━━━━━━━━━━━━━━━\n_Ek kalma dekhne ke liye: .kalmalist 3_`;
    });

const DUAS = {
    khanashuru: ['🍽️ Khaane se pehle', 'Bismillahi wa ala barakatillah'],
    khanakhatam: ['🍽️ Khaane ke baad', "Alhamdulillahil lazi at'amana wa saqana wa ja'alana minal muslimeen"],
    sona: ['😴 Sone se pehle', 'Bismika Allahumma amootu wa ahya'],
    uthna: ['🌅 Neend se uthne par', "Alhamdulillahil lazi ahyana ba'da ma amatana wa ilayhin nushoor"],
    gharse: ['🚪 Ghar se nikalte waqt', 'Bismillahi tawakkaltu alallah, wa la hawla wa la quwwata illa billah'],
    gharmein: ['🏠 Ghar mein dakhil hote waqt', 'Bismillahi walajna wa bismillahi kharajna wa ala rabbina tawakkalna'],
    masjidmein: ['🕌 Masjid mein dakhil hote waqt', 'Allahummaftah li abwaba rahmatik'],
    masjidse: ['🕌 Masjid se nikalte waqt', "Allahumma inni as'aluka min fadlik"],
    sawari: ['🚗 Sawari par baithte waqt', "Subhanal lazi sakhkhara lana hadha wa ma kunna lahu muqrineen, wa inna ila rabbina lamunqalibun"],
    pareshani: ['😔 Pareshani mein (Dua-e-Yunus)', 'La ilaha illa anta subhanaka inni kuntu minaz zalimeen'],
    ilm: ['📚 Ilm mein izafe ke liye', 'Rabbi zidni ilma'],
};
def('dailydua', { alias: ['dua', 'roz_ki_dua', 'duain'], desc: 'Rozmarra ki duain: .dailydua sona', category: 'islamic', use: '.dailydua [naam]', react: '🤲' },
    (ctx) => {
        const key = (ctx.args[0] || '').toLowerCase();
        if (DUAS[key]) return `🤲 *${DUAS[key][0]}*\n━━━━━━━━━━━━━━━━━━\n${DUAS[key][1]}`;
        return box('🤲 ROZMARRA KI DUAIN', [...Object.entries(DUAS).map(([k, v]) => `• *${k}* — ${v[0]}`), '', '_Dua dekhne ke liye likhein: .dailydua <naam>_\n_Example: .dailydua sona_']);
    });

def('duaqunoot', { alias: ['qunoot', 'witrdua'], desc: 'Dua-e-Qunoot (Witr ki namaz)', category: 'islamic', use: '.duaqunoot', react: '🤲' },
    () => `🤲 *DUA-E-QUNOOT*\n━━━━━━━━━━━━━━━━━━\nAllahumma inna nasta'inuka wa nastaghfiruka wa nu'minu bika wa natawakkalu alayka wa nuthni alaykal khayr, wa nashkuruka wa la nakfuruka, wa nakhla'u wa natruku man yafjuruk. Allahumma iyyaka na'budu wa laka nusalli wa nasjud, wa ilayka nas'a wa nahfid, wa narju rahmatak, wa nakhsha adhabak, inna adhabaka bil kuffari mulhiq.`);

const NAMES = [
    ['Ar-Rahman', 'Bohat meharban'], ['Ar-Raheem', 'Rehem karne wala'], ['Al-Malik', 'Badshah'], ['Al-Quddus', 'Nihayat pak'], ['As-Salam', 'Salamati dene wala'],
    ["Al-Mu'min", 'Aman dene wala'], ['Al-Muhaymin', 'Nigehbaan'], ['Al-Aziz', 'Zabardast / Ghalib'], ['Al-Jabbar', 'Bigri banane wala'], ['Al-Mutakabbir', 'Badai wala'],
    ['Al-Khaliq', 'Paida karne wala'], ["Al-Bari'", 'Banane wala'], ['Al-Musawwir', 'Soorat banane wala'], ['Al-Ghaffar', 'Bohat bakhshne wala'], ['Al-Qahhar', 'Sab par ghalib'],
    ['Al-Wahhab', 'Bohat ata karne wala'], ['Ar-Razzaq', 'Rizq dene wala'], ['Al-Fattah', 'Kholne wala / faisla karne wala'], ['Al-Alim', 'Sab kuch jaanne wala'], ['Al-Qabid', 'Tang karne wala'],
    ['Al-Basit', 'Kushada karne wala'], ['Al-Khafid', 'Past karne wala'], ["Ar-Rafi'", 'Buland karne wala'], ["Al-Mu'izz", 'Izzat dene wala'], ['Al-Mudhill', 'Zillat dene wala'],
    ["As-Sami'", 'Sab kuch sunne wala'], ['Al-Basir', 'Sab kuch dekhne wala'], ['Al-Hakam', 'Faisla karne wala'], ['Al-Adl', 'Insaaf karne wala'], ['Al-Latif', 'Bareek-been, meharban'],
    ['Al-Khabir', 'Har cheez ki khabar rakhne wala'], ['Al-Halim', 'Burdbar'], ['Al-Azim', 'Azmat wala'], ['Al-Ghafur', 'Bakhshne wala'], ['Ash-Shakur', 'Qadardan'],
    ['Al-Aliyy', 'Buland'], ['Al-Kabir', 'Sab se bara'], ['Al-Hafiz', 'Hifazat karne wala'], ['Al-Muqit', 'Rozi pohanchane wala'], ['Al-Hasib', 'Hisaab lene wala'],
    ['Al-Jalil', 'Bozurg'], ['Al-Karim', 'Karam karne wala'], ['Ar-Raqib', 'Nigraan'], ['Al-Mujib', 'Dua qabool karne wala'], ["Al-Wasi'", 'Wusat wala'],
    ['Al-Hakim', 'Hikmat wala'], ['Al-Wadud', 'Mohabbat karne wala'], ['Al-Majid', 'Buzurgi wala'], ["Al-Ba'ith", 'Dobara uthane wala'], ['Ash-Shahid', 'Har cheez ka gawah'],
    ['Al-Haqq', 'Sacha'], ['Al-Wakil', 'Kaar-saaz'], ['Al-Qawiyy', 'Taqatwar'], ['Al-Matin', 'Nihayat mazboot'], ['Al-Waliyy', 'Dost / madadgar'],
    ['Al-Hamid', 'Tareef ke laiq'], ['Al-Muhsi', 'Sab ginne wala'], ["Al-Mubdi'", 'Pehli baar paida karne wala'], ["Al-Mu'id", 'Dobara lautane wala'], ['Al-Muhyi', 'Zindagi dene wala'],
    ['Al-Mumit', 'Maut dene wala'], ['Al-Hayy', 'Hamesha zinda'], ['Al-Qayyum', 'Sab ko qaayim rakhne wala'], ['Al-Wajid', 'Paane wala'], ['Al-Majid', 'Buzurg'],
    ['Al-Wahid', 'Akela'], ['Al-Ahad', 'Yakta'], ['As-Samad', 'Be-niyaz'], ['Al-Qadir', 'Qudrat wala'], ['Al-Muqtadir', 'Poori qudrat wala'],
    ['Al-Muqaddim', 'Aage karne wala'], ["Al-Mu'akhkhir", 'Peechay karne wala'], ['Al-Awwal', 'Sab se pehle'], ['Al-Akhir', 'Sab ke baad'], ['Az-Zahir', 'Zaahir'],
    ['Al-Batin', 'Posheeda'], ['Al-Wali', 'Kaar-saaz / malik'], ["Al-Muta'ali", 'Bohat buland'], ['Al-Barr', 'Nihayat ehsan karne wala'], ['At-Tawwab', 'Tauba qabool karne wala'],
    ['Al-Muntaqim', 'Badla lene wala'], ['Al-Afuww', 'Maaf karne wala'], ["Ar-Ra'uf", 'Nihayat shafeeq'], ['Malik-ul-Mulk', 'Saltanat ka malik'], ['Dhul-Jalali wal-Ikram', 'Azmat o ikram wala'],
    ['Al-Muqsit', 'Insaaf qaayim karne wala'], ["Al-Jami'", 'Jama karne wala'], ['Al-Ghaniyy', 'Be-parwah / ameer'], ['Al-Mughni', 'Ghani karne wala'], ["Al-Mani'", 'Rokne wala'],
    ['Ad-Darr', 'Nuqsan pohanchane wala'], ["An-Nafi'", 'Nafa dene wala'], ['An-Nur', 'Roshni'], ['Al-Hadi', 'Hidayat dene wala'], ["Al-Badi'", 'Nayi cheez banane wala'],
    ['Al-Baqi', 'Hamesha rehne wala'], ['Al-Warith', 'Sab ka waris'], ['Ar-Rashid', 'Sahi raasta dikhane wala'], ['As-Sabur', 'Bohat sabr wala'],
];
def('asmaulhusna', { alias: ['99names', 'allahnames', 'asma'], desc: 'Allah ke 99 naam: .asmaulhusna 5', category: 'islamic', use: '.asmaulhusna [1-99]', react: '✨' },
    (ctx) => {
        const n = parseInt(ctx.args[0], 10);
        if (n >= 1 && n <= 99) return `✨ *${n}. ${NAMES[n - 1][0]}*\n📖 ${NAMES[n - 1][1]}`;
        return `✨ *ASMA-UL-HUSNA (99 Naam)*\n━━━━━━━━━━━━━━━━━━\n` + NAMES.map(([a, b], i) => `${i + 1}. *${a}* — ${b}`).join('\n') + `\n━━━━━━━━━━━━━━━━━━\n_Ek naam dekhne ke liye: .asmaulhusna 7_`;
    });
