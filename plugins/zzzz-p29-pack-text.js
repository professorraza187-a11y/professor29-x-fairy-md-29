// ============================================
// 🔤 TEXT PACK — lafzon ke saath khelne wali commands (sab offline, kisi API ki zaroorat nahi)
// ============================================
const { def, usage, pick, randInt, box } = require('../lib/p29-pack');

const need = (ctx, ex) => { if (!ctx.input) usage(`❌ Text likhein ya kisi message par reply karein.\nExample: ${ex}`); return ctx.input; };

// ── unicode font maps ──
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', a = 'abcdefghijklmnopqrstuvwxyz', D = '0123456789';
const cp = (n) => String.fromCodePoint(n);
function rangeMap(upStart, lowStart, digStart, exc = {}) {
    const m = {};
    for (let i = 0; i < 26; i++) {
        if (upStart) m[A[i]] = cp(upStart + i);
        if (lowStart) m[a[i]] = cp(lowStart + i);
    }
    if (digStart) for (let i = 0; i < 10; i++) m[D[i]] = cp(digStart + i);
    return Object.assign(m, exc);
}
const mapText = (s, m) => Array.from(s).map(ch => m[ch] || ch).join('');

const FONTS = {
    bold: rangeMap(0x1D400, 0x1D41A, 0x1D7CE),
    italic: rangeMap(0x1D434, 0x1D44E, 0, { h: 'ℎ' }),
    bolditalic: rangeMap(0x1D468, 0x1D482, 0),
    script: rangeMap(0x1D4D0, 0x1D4EA, 0),
    gothic: rangeMap(0x1D56C, 0x1D586, 0),
    double: rangeMap(0x1D538, 0x1D552, 0x1D7D8, { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' }),
    mono: rangeMap(0x1D670, 0x1D68A, 0x1D7F6),
    sans: rangeMap(0x1D5D4, 0x1D5EE, 0x1D7EC),
};
const BUBBLE = (() => {
    const m = {};
    for (let i = 0; i < 26; i++) { m[A[i]] = cp(0x24B6 + i); m[a[i]] = cp(0x24D0 + i); }
    m['0'] = '⓪'; for (let i = 1; i <= 9; i++) m[String(i)] = cp(0x2460 + i - 1);
    return m;
})();
const SMALLCAPS = Object.fromEntries(Object.entries({ a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' }));
const FLIP = { a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ', k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z', '?': '¿', '!': '¡', '.': '˙', ',': "'", '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '<': '>', '>': '<', '_': '‾', '&': '⅋', '1': 'Ɩ', '2': 'ᄅ', '3': 'Ɛ', '4': 'ㄣ', '5': 'ϛ', '6': '9', '7': 'ㄥ', '8': '8', '9': '6', '0': '0' };

const fontCmd = (name, alias, key, desc) => def(name, { alias, desc, category: 'text', use: `.${name} <text>`, react: '✍️' }, (ctx) =>
    mapText(need(ctx, `.${name} Professor`), FONTS[key]));

fontCmd('boldtext', ['boldfont', 'bld'], 'bold', '𝐁𝐨𝐥𝐝 font mein text');
fontCmd('italictext', ['italicfont', 'itl'], 'italic', '𝐼𝑡𝑎𝑙𝑖𝑐 font mein text');
fontCmd('bolditalic', ['bifont'], 'bolditalic', 'Bold italic font');
fontCmd('scripttext', ['cursive', 'scriptfont'], 'script', '𝓢𝓬𝓻𝓲𝓹𝓽 / cursive font');
fontCmd('gothictext', ['frakturfont', 'gothicfont'], 'gothic', '𝕲𝖔𝖙𝖍𝖎𝖈 font');
fontCmd('doublestruck', ['dblfont', 'outlinefont'], 'double', '𝕕𝕠𝕦𝕓𝕝𝕖 𝕤𝕥𝕣𝕦𝕔𝕜 font');
fontCmd('monotext', ['monofont', 'typewriter'], 'mono', '𝚖𝚘𝚗𝚘𝚜𝚙𝚊𝚌𝚎 font');
fontCmd('sanstext', ['sansfont', 'boldsans'], 'sans', '𝗦𝗮𝗻𝘀 𝗯𝗼𝗹𝗱 font');

def('circletext', { alias: ['bubblefont', 'circles'], desc: 'ⓒⓘⓡⓒⓛⓔ font', category: 'text', use: '.circletext <text>', react: '⭕' },
    (ctx) => mapText(need(ctx, '.circletext hello 123'), BUBBLE));

def('smallcaps', { alias: ['smcaps', 'tinytext'], desc: 'sᴍᴀʟʟ ᴄᴀᴘs font', category: 'text', use: '.smallcaps <text>', react: '🔡' },
    (ctx) => mapText(need(ctx, '.smallcaps hello world').toLowerCase(), SMALLCAPS));

def('fullwidth', { alias: ['vaporwave', 'wide'], desc: 'Ｆｕｌｌ ｗｉｄｔｈ (vaporwave) text', category: 'text', use: '.fullwidth <text>', react: '🌐' },
    (ctx) => Array.from(need(ctx, '.fullwidth hello')).map(c => c === ' ' ? '　' : (c.charCodeAt(0) >= 33 && c.charCodeAt(0) <= 126 ? String.fromCharCode(c.charCodeAt(0) + 0xFEE0) : c)).join(''));

def('fliptext', { alias: ['upsidedown', 'flipit'], desc: 'ǝpısdn ɯoɹɟ text ulta karna', category: 'text', use: '.fliptext <text>', react: '🙃' },
    (ctx) => Array.from(need(ctx, '.fliptext hello').toLowerCase()).map(c => FLIP[c] || c).reverse().join(''));

def('strikeit', { alias: ['linethrough', 'cutline'], desc: 'S̶t̶r̶i̶k̶e̶ text', category: 'text', use: '.strikeit <text>', react: '➖' },
    (ctx) => Array.from(need(ctx, '.strikeit galat')).map(c => c === ' ' ? c : c + '̶').join(''));

def('underlineit', { alias: ['ulinetext'], desc: 'U̲n̲d̲e̲r̲l̲i̲n̲e̲ text', category: 'text', use: '.underlineit <text>', react: '➖' },
    (ctx) => Array.from(need(ctx, '.underlineit zaroori')).map(c => c === ' ' ? c : c + '̲').join(''));

def('zalgo', { alias: ['glitchtext', 'cursedtext'], desc: 'Z̷a̴l̶g̸o̷ daravna text', category: 'text', use: '.zalgo <text>', react: '👹' },
    (ctx) => {
        const up = [0x0300, 0x0301, 0x0302, 0x0303, 0x0306, 0x0307, 0x0308, 0x030A, 0x030B, 0x030C, 0x0312, 0x0313, 0x033D, 0x0346, 0x034A, 0x0350];
        const mid = [0x0334, 0x0335, 0x0336, 0x0337, 0x0338];
        const low = [0x0316, 0x0317, 0x0318, 0x0319, 0x031C, 0x031D, 0x0323, 0x0324, 0x0325, 0x0329, 0x032A, 0x032D, 0x0330];
        return Array.from(need(ctx, '.zalgo boo')).map(c => c === ' ' ? c : c +
            Array.from({ length: randInt(1, 3) }, () => cp(pick(up))).join('') +
            cp(pick(mid)) +
            Array.from({ length: randInt(1, 3) }, () => cp(pick(low))).join('')).join('');
    });

def('mocktext', { alias: ['spongebob', 'sarcasm'], desc: 'sPoNgEbOb mocking text', category: 'text', use: '.mocktext <text>', react: '🧽' },
    (ctx) => { let i = 0; return Array.from(need(ctx, '.mocktext tum bahut samajhdar ho')).map(c => /[a-z]/i.test(c) ? (i++ % 2 ? c.toUpperCase() : c.toLowerCase()) : c).join(''); });

def('clapify', { alias: ['clapit', 'clapback'], desc: 'Lafzon ke beech 👏 laga do', category: 'text', use: '.clapify <text>', react: '👏' },
    (ctx) => need(ctx, '.clapify ye bahut zabardast hai').split(/\s+/).join(' 👏 ') + ' 👏');

def('spacify', { alias: ['spreadtext', 'spaceout'], desc: 'S p a c e  o u t text', category: 'text', use: '.spacify <text>', react: '↔️' },
    (ctx) => Array.from(need(ctx, '.spacify hello')).join(' '));

def('emojitext', { alias: ['emojiletters', 'letterbox'], desc: 'Text ko 🇦 🇧 🇨 letters mein badlo', category: 'text', use: '.emojitext <text>', react: '🔤' },
    (ctx) => Array.from(need(ctx, '.emojitext hello 123').toLowerCase()).map(c => {
        if (/[a-z]/.test(c)) return cp(0x1F1E6 + c.charCodeAt(0) - 97) + '​';
        const dg = ['0️⃣', '1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣'];
        return /\d/.test(c) ? dg[+c] : c;
    }).join(''));

def('reversetext', { alias: ['revtext', 'ulta'], desc: 'Text ko ulta kar do', category: 'text', use: '.reversetext <text>', react: '🔁' },
    (ctx) => Array.from(need(ctx, '.reversetext pakistan')).reverse().join(''));

def('reversewords', { alias: ['revwords', 'ultalafz'], desc: 'Lafzon ki tarteeb ulti karo', category: 'text', use: '.reversewords <text>', react: '🔁' },
    (ctx) => need(ctx, '.reversewords main ghar ja raha hoon').split(/\s+/).reverse().join(' '));

def('uppercase', { alias: ['caps', 'bara'], desc: 'POORA TEXT BARE HARF MEIN', category: 'text', use: '.uppercase <text>', react: '🔠' },
    (ctx) => need(ctx, '.uppercase hello').toUpperCase());

def('lowercase', { alias: ['nocaps', 'chhota'], desc: 'poora text chhote harf mein', category: 'text', use: '.lowercase <text>', react: '🔡' },
    (ctx) => need(ctx, '.lowercase HELLO').toLowerCase());

def('titlecase', { alias: ['capitalizewords', 'titlecap'], desc: 'Har Lafz Ka Pehla Harf Bara', category: 'text', use: '.titlecase <text>', react: '🔤' },
    (ctx) => need(ctx, '.titlecase professor md bot').toLowerCase().replace(/(^|\s)(\S)/g, (_, s, c) => s + c.toUpperCase()));

def('sentencecase', { alias: ['sentcase'], desc: 'Sirf jumlay ka pehla harf bara', category: 'text', use: '.sentencecase <text>', react: '🔤' },
    (ctx) => need(ctx, '.sentencecase HELLO. HOW ARE YOU?').toLowerCase().replace(/(^\s*|[.!?]\s+)([a-z])/g, (_, s, c) => s + c.toUpperCase()));

def('swapcase', { alias: ['togglecase', 'invertcase'], desc: 'bARA ko chhota aur CHHOTA ko BARA', category: 'text', use: '.swapcase <text>', react: '🔄' },
    (ctx) => Array.from(need(ctx, '.swapcase Hello World')).map(c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join(''));

def('wordcount', { alias: ['wc', 'countwords'], desc: 'Text mein kitne lafz/harf/jumlay hain', category: 'text', use: '.wordcount <text>', react: '🔢' },
    (ctx) => {
        const t = need(ctx, '.wordcount ye mera text hai');
        const words = t.split(/\s+/).filter(Boolean);
        const sentences = t.split(/[.!?۔]+/).filter(s => s.trim()).length;
        const readMin = Math.max(1, Math.round(words.length / 200));
        return box('📝 TEXT GINTI', [
            `🔤 Lafz: *${words.length}*`,
            `🔡 Harf (spaces ke sath): *${Array.from(t).length}*`,
            `🔠 Harf (bina spaces): *${Array.from(t.replace(/\s/g, '')).length}*`,
            `📄 Jumlay: *${sentences}*`,
            `⏱️ Parhne mein: ~*${readMin}* min`,
        ]);
    });

def('vowelcount', { alias: ['countvowels', 'swar'], desc: 'Vowels aur consonants ginti', category: 'text', use: '.vowelcount <text>', react: '🔢' },
    (ctx) => {
        const t = need(ctx, '.vowelcount education');
        const v = (t.match(/[aeiou]/gi) || []).length, c = (t.match(/[b-df-hj-np-tv-z]/gi) || []).length;
        return box('🔡 VOWELS', [`🅰️ Vowels: *${v}*`, `🅱️ Consonants: *${c}*`]);
    });

def('palindrome', { alias: ['ispalindrome'], desc: 'Kya lafz/jumla seedha ulta barabar hai?', category: 'text', use: '.palindrome <text>', react: '🔍' },
    (ctx) => {
        const t = need(ctx, '.palindrome madam');
        const s = Array.from(t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''));
        return s.length && s.join('') === s.slice().reverse().join('') ? `✅ *Haan!* "${t}" palindrome hai.` : `❌ Nahi, "${t}" palindrome nahi hai.`;
    });

def('anagram', { alias: ['isanagram'], desc: 'Do lafz anagram hain ya nahi: .anagram listen silent', category: 'text', use: '.anagram <lafz1> <lafz2>', react: '🔍' },
    (ctx) => {
        if (ctx.args.length < 2) usage('❌ Do lafz likhein.\nExample: .anagram listen silent');
        const norm = (s) => Array.from(s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')).sort().join('');
        const [x, y] = [ctx.args[0], ctx.args.slice(1).join('')];
        return norm(x) === norm(y) ? `✅ *Haan!* "${x}" aur "${ctx.args.slice(1).join(' ')}" anagram hain.` : '❌ Nahi, ye anagram nahi hain.';
    });

def('sortwords', { alias: ['alphasort', 'sortlafz'], desc: 'Lafzon ko A-Z tarteeb mein lagao', category: 'text', use: '.sortwords <text>', react: '🔠' },
    (ctx) => need(ctx, '.sortwords zebra apple mango').split(/\s+/).sort((x, y) => x.localeCompare(y)).join(' '));

def('uniquewords', { alias: ['dedupewords', 'nodupes'], desc: 'Dohray lafz hata do', category: 'text', use: '.uniquewords <text>', react: '🧹' },
    (ctx) => [...new Set(need(ctx, '.uniquewords a b a c b').split(/\s+/))].join(' '));

def('removespaces', { alias: ['nospaces', 'trimall'], desc: 'Extra spaces hata do', category: 'text', use: '.removespaces <text>', react: '🧹' },
    (ctx) => need(ctx, '.removespaces a    b   c').replace(/\s+/g, ' ').trim());

def('slugify', { alias: ['makeslug', 'urlslug'], desc: 'Text ko url-slug banao: hello-world', category: 'text', use: '.slugify <text>', react: '🔗' },
    (ctx) => need(ctx, '.slugify Hello World Bot!').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''));

def('acronym', { alias: ['initials', 'shortform'], desc: 'Lafzon ke pehle harf: .acronym Pakistan Super League', category: 'text', use: '.acronym <text>', react: '🔤' },
    (ctx) => need(ctx, '.acronym Pakistan Super League').split(/\s+/).map(w => Array.from(w)[0].toUpperCase()).join(''));

def('leetspeak', { alias: ['leet', 'l33t'], desc: 'Text ko 1337 style mein', category: 'text', use: '.leetspeak <text>', react: '🤓' },
    (ctx) => Array.from(need(ctx, '.leetspeak elite hacker').toLowerCase()).map(c => ({ a: '4', e: '3', i: '1', o: '0', s: '5', t: '7', b: '8', g: '9', l: '1' }[c] || c)).join(''));

// ── encoders ──
const MORSE = { a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.', '.': '.-.-.-', ',': '--..--', '?': '..--..', '!': '-.-.--', '/': '-..-.', '@': '.--.-.', '-': '-....-' };
const UNMORSE = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));

def('tomorse', { alias: ['morse', 'morsecode'], desc: 'Text ko Morse code mein', category: 'text', use: '.tomorse <text>', react: '📡' },
    (ctx) => need(ctx, '.tomorse sos').toLowerCase().split(/\s+/).map(w => Array.from(w).map(c => MORSE[c] || '').filter(Boolean).join(' ')).join(' / '));

def('frommorse', { alias: ['unmorse', 'demorse'], desc: 'Morse code ko text mein (. - / )', category: 'text', use: '.frommorse <morse>', react: '📡' },
    (ctx) => need(ctx, '.frommorse ... --- ...').split(/\s*\/\s*|\s{3,}/).map(w => w.trim().split(/\s+/).map(c => UNMORSE[c] || '?').join('')).join(' '));

def('tobinary', { alias: ['text2bin', 'binary'], desc: 'Text ko binary (0/1) mein', category: 'text', use: '.tobinary <text>', react: '💻' },
    (ctx) => Array.from(Buffer.from(need(ctx, '.tobinary hi'), 'utf8')).map(b => b.toString(2).padStart(8, '0')).join(' '));

def('frombinary', { alias: ['bin2text', 'unbinary'], desc: 'Binary ko text mein', category: 'text', use: '.frombinary <01010101>', react: '💻' },
    (ctx) => {
        const t = need(ctx, '.frombinary 01101000 01101001').replace(/[^01]/g, '');
        if (!t || t.length % 8) usage('❌ Binary 8-8 bits ke hisson mein honi chahiye.');
        return Buffer.from(t.match(/.{8}/g).map(b => parseInt(b, 2))).toString('utf8');
    });

def('tohex', { alias: ['text2hex'], desc: 'Text ko hex mein', category: 'text', use: '.tohex <text>', react: '💻' },
    (ctx) => Buffer.from(need(ctx, '.tohex hello'), 'utf8').toString('hex').match(/.{1,2}/g).join(' '));

def('fromhex', { alias: ['hex2text', 'unhex'], desc: 'Hex ko text mein', category: 'text', use: '.fromhex <68 65 6c 6c 6f>', react: '💻' },
    (ctx) => {
        const t = need(ctx, '.fromhex 68 65 6c 6c 6f').replace(/[^0-9a-f]/gi, '');
        if (!t || t.length % 2) usage('❌ Hex sahi nahi hai.');
        return Buffer.from(t, 'hex').toString('utf8');
    });

def('b64encode', { alias: ['base64', 'tobase64', 'b64'], desc: 'Text ko Base64 mein', category: 'text', use: '.b64encode <text>', react: '🔐' },
    (ctx) => Buffer.from(need(ctx, '.b64encode hello'), 'utf8').toString('base64'));

def('b64decode', { alias: ['unbase64', 'frombase64', 'ub64'], desc: 'Base64 ko text mein', category: 'text', use: '.b64decode <base64>', react: '🔐' },
    (ctx) => {
        const t = need(ctx, '.b64decode aGVsbG8=').replace(/\s+/g, '');
        if (!/^[A-Za-z0-9+/_-]+={0,2}$/.test(t)) usage('❌ Ye sahi Base64 nahi hai.');
        return Buffer.from(t, 'base64').toString('utf8');
    });

const rot = (s, n) => s.replace(/[a-z]/gi, c => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode(((c.charCodeAt(0) - b + n) % 26 + 26) % 26 + b); });

def('rot13', { alias: ['rot13text'], desc: 'ROT13 (A↔N) cipher', category: 'text', use: '.rot13 <text>', react: '🔐' },
    (ctx) => rot(need(ctx, '.rot13 hello'), 13));

def('caesar', { alias: ['caesarcipher', 'shiftcipher'], desc: 'Caesar cipher: .caesar 3 hello', category: 'text', use: '.caesar <shift> <text>', react: '🔐' },
    (ctx) => {
        const n = parseInt(ctx.args[0], 10);
        const t = ctx.args.slice(1).join(' ');
        if (!Number.isInteger(n) || !t) usage('❌ Pehle shift number, phir text.\nExample: .caesar 3 hello  (wapas karne ke liye -3)');
        return rot(t, n);
    });

def('atbash', { alias: ['atbashcipher', 'mirrorcipher'], desc: 'Atbash cipher (A↔Z)', category: 'text', use: '.atbash <text>', react: '🔐' },
    (ctx) => need(ctx, '.atbash hello').replace(/[a-z]/gi, c => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode(b + 25 - (c.charCodeAt(0) - b)); }));

def('urlencode', { alias: ['encodeurl', 'urlenc'], desc: 'Text ko URL-safe banao', category: 'text', use: '.urlencode <text>', react: '🔗' },
    (ctx) => encodeURIComponent(need(ctx, '.urlencode salam dost')));

def('urldecode', { alias: ['decodeurl', 'urldec'], desc: 'URL-encoded text ko wapas text', category: 'text', use: '.urldecode <text>', react: '🔗' },
    (ctx) => decodeURIComponent(need(ctx, '.urldecode salam%20dost')));

def('jsonpretty', { alias: ['jsonformat', 'prettyjson'], desc: 'JSON ko saaf suthra format karo', category: 'text', use: '.jsonpretty <json>', react: '🧾' },
    (ctx) => { try { return '```' + JSON.stringify(JSON.parse(need(ctx, '.jsonpretty {"a":1}')), null, 2) + '```'; } catch (e) { if (e.userMessage) throw e; usage('❌ Ye sahi JSON nahi hai.'); } });

def('lorem', { alias: ['loremipsum', 'dummytext'], desc: 'Dummy text banao: .lorem 3 (jumlay)', category: 'text', use: '.lorem [jumlay]', react: '📄' },
    (ctx) => {
        const words = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur'.split(' ');
        const n = Math.min(Math.max(parseInt(ctx.args[0], 10) || 3, 1), 12);
        return Array.from({ length: n }, () => { const s = Array.from({ length: randInt(7, 14) }, () => pick(words)).join(' '); return s[0].toUpperCase() + s.slice(1) + '.'; }).join(' ');
    });

def('charinfo', { alias: ['unicodeinfo', 'charcode'], desc: 'Harf/emoji ka unicode code', category: 'text', use: '.charinfo <harf>', react: '🔎' },
    (ctx) => {
        const chars = Array.from(need(ctx, '.charinfo 😀')).slice(0, 8);
        return box('🔎 UNICODE', chars.map(c => `${c}  →  U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}  (${c.codePointAt(0)})`));
    });

def('repeater', { alias: ['rpt', 'multiplytext'], desc: 'Text ko kai baar dohrao: .repeater 3 hi', category: 'text', use: '.repeater <baar> <text>', react: '🔁' },
    (ctx) => {
        const n = parseInt(ctx.args[0], 10);
        const t = ctx.args.slice(1).join(' ');
        if (!n || !t) usage('❌ Pehle kitni baar, phir text.\nExample: .repeater 3 hello');
        return Array.from({ length: Math.min(n, 30) }, () => t).join(' ');
    });

def('textbox', { alias: ['framedtext', 'boxit'], desc: 'Text ke gird frame banao', category: 'text', use: '.textbox <text>', react: '🔲' },
    (ctx) => {
        const lines = need(ctx, '.textbox Professor MD').split('\n').map(s => s.trim());
        const w = Math.max(...lines.map(l => Array.from(l).length));
        const bar = '═'.repeat(w + 2);
        return '```╔' + bar + '╗\n' + lines.map(l => '║ ' + l + ' '.repeat(w - Array.from(l).length) + ' ║').join('\n') + '\n╚' + bar + '╝```';
    });

def('typewriter', { alias: ['typingtext', 'dotdot'], desc: 'T.y.p.i.n.g style text', category: 'text', use: '.typewriter <text>', react: '⌨️' },
    (ctx) => Array.from(need(ctx, '.typewriter hello')).join('.') + '...');
