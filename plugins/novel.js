// .novel <name>  -> Urdu classics (public domain, PDF from archive.org), otherwise
// searches free/public-domain English books (gutenberg.org) and sends the book file.
// .novel alone lists the Urdu novels; .novel <number> sends one from that list.
const { cmd } = require('../arslan');
const axios = require('axios');

const SEARCH = 'https://www.gutenberg.org/ebooks/search/';
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; fairy-md-bot)' };

// Only works whose authors' copyright has expired belong here.
// files: [archive.org item, PDF name]; more than one = volumes.
const URDU_NOVELS = [
    { title: 'امراؤ جان ادا', roman: 'Umrao Jan Ada', author: 'مرزا ہادی رسوا',
      aliases: ['umrao jaan', 'امراو جان'], files: [['UmraoJaanAda', 'Umrao-Jaan-Ada.pdf']] },
    { title: 'مراۃ العروس', roman: 'Mirat ul Uroos', author: 'ڈپٹی نذیر احمد',
      aliases: ['miratul uroos', 'mirat ul urus', 'مرات العروس', 'مراۃ'], files: [['MiratUlUroosByDeputyNazeerAhmad', 'Mirat Ul Uroos By Deputy Nazeer Ahmad.pdf']] },
    { title: 'توبۃ النصوح', roman: 'Taubat un Nasuh', author: 'ڈپٹی نذیر احمد',
      aliases: ['tauba tun nasooh', 'taubatun nasooh', 'toba tun nasuh', 'توبتہ النصوح', 'توبة النصوح'], files: [['TaubaTunNasooh', 'Tauba Tun Nasooh.pdf']] },
    { title: 'ابن الوقت', roman: 'Ibn ul Waqt', author: 'ڈپٹی نذیر احمد',
      aliases: ['ibnul waqt', 'ibne waqt'], files: [['IbnUl-Waqt-DeputyNazeerAhmad', 'Ibn-ul-Waqt By Dept. Nazeer Ahmad.pdf']] },
    { title: 'فردوس بریں', roman: 'Firdaus e Bareen', author: 'عبدالحلیم شرر',
      aliases: ['firdous e bareen', 'firdos e barin'], files: [['FirdausEBareen', 'Firdaus-e-Bareen.pdf']] },
    { title: 'فسانۂ آزاد', roman: 'Fasana e Azad', author: 'رتن ناتھ سرشار',
      aliases: ['fasana azad', 'فسانہ آزاد'], files: [1, 2, 3, 4].map(v => [`fasanaiazad-v${v}`, `fasanaiazad-v${v}.pdf`]) },
    { title: 'باغ و بہار', roman: 'Bagh o Bahar', author: 'میر امن دہلوی',
      aliases: ['bagh bahar', 'qissa chahar darvesh', 'chahar darvesh', 'قصہ چہار درویش'], files: [['bagh-o-bahar', 'باغ و بہار.pdf']] },
];

// ignore case, spaces, punctuation and Urdu diacritics
const norm = (t) => String(t || '').normalize('NFD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

function findUrdu(query) {
    const q = norm(query);
    if (q.length < 4) return null;
    return URDU_NOVELS.find(n => [n.title, n.roman, ...n.aliases].map(norm)
        .some(a => q.includes(a) || a.startsWith(q))) || null;
}

const urduList = (pfx) => `📚 *اردو ناول*\n\n` +
    URDU_NOVELS.map((n, i) => `${i + 1}. ${n.title} (${n.roman})${n.files.length > 1 ? ` - ${n.files.length} jildein` : ''}`).join('\n') +
    `\n\nMangwane ke liye: ${pfx}novel 1  ya  ${pfx}novel umrao jan`;

async function sendUrdu(conn, mek, from, reply, novel, volume, pfx) {
    const many = novel.files.length > 1;
    const v = Math.max(1, Math.min(volume || 1, novel.files.length));
    const [item, file] = novel.files[v - 1];
    await reply(`⏳ *${novel.title}*${many ? ` (جلد ${v})` : ''} bheja ja raha hai...`);
    const res = await get(`https://archive.org/download/${item}/${encodeURIComponent(file)}`, {
        responseType: 'arraybuffer', timeout: 180000, maxContentLength: 90 * 1024 * 1024
    });
    await conn.sendMessage(from, {
        document: Buffer.from(res.data),
        mimetype: 'application/pdf',
        fileName: `${novel.title}${many ? ` - ${v}` : ''}.pdf`,
        caption: `📖 ${novel.title}\n✍️ ${novel.author}` +
            (many && v < novel.files.length ? `\n\nAgli jild: ${pfx}novel ${novel.roman.toLowerCase()} ${v + 1}` : '')
    }, { quoted: mek });
}

async function get(url, opts = {}, tries = 3) {
    let err;
    for (let i = 0; i < tries; i++) {
        try { return await axios.get(url, { headers: UA, ...opts }); } catch (e) { err = e; }
    }
    throw err;
}

// Search gutenberg.org and return [{ id, title, author }]
async function searchBooks(query) {
    const { data } = await get(SEARCH, { params: { query }, timeout: 20000, responseType: 'text' });
    const out = [];
    const re = /<li class="booklink">[\s\S]*?href="\/ebooks\/(\d+)"[\s\S]*?<span class="title">([\s\S]*?)<\/span>(?:\s*<span class="subtitle">([\s\S]*?)<\/span>)?/g;
    let m;
    while ((m = re.exec(String(data)))) {
        const dec = (t) => (t || '').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/<[^>]+>/g, '').trim();
        out.push({ id: m[1], title: dec(m[2]), author: dec(m[3]) });
        if (out.length >= 10) break;
    }
    return out;
}

cmd({
    pattern: 'novel',
    alias: ['book', 'novels'],
    desc: 'Search and download a novel by name (free public-domain library)',
    category: 'download',
    react: '📚',
    use: '.novel <name> [number]',
    filename: __filename
}, async (conn, mek, m, { args, reply, from, prefix }) => {
    try {
        let list = (args || []).slice();
        let pick = 0;
        if (list.length > 1 && /^\d{1,2}$/.test(list[list.length - 1])) pick = parseInt(list.pop(), 10);
        const query = list.join(' ').trim();
        const pfx = prefix || '.';
        if (!query) return reply(urduList(pfx));

        const byNumber = /^\d{1,2}$/.test(query) ? URDU_NOVELS[query - 1] : null;
        const urdu = byNumber || findUrdu(query);
        if (urdu) return await sendUrdu(conn, mek, from, reply, urdu, pick, pfx);
        if (/^\d+$/.test(query) || /\p{Script=Arabic}/u.test(query)) {
            return reply(`❌ "${query}" free library mein nahi hai.\n\n${urduList(pfx)}`);
        }

        const books = await searchBooks(query);
        if (!books.length) return reply(`❌ "${query}" nahi mila. Sirf free (copyright-khatam) novels milte hain.\n\n${urduList(pfx)}`);

        if (!pick && books.length > 1) {
            const lines = books.map((b, i) => `${i + 1}. ${b.title}${b.author ? ' - ' + b.author : ''}`);
            return reply(`📚 *Results for "${query}"*\n\n${lines.join('\n')}\n\nDownload ke liye number likhein:\n.novel ${query} 1`);
        }

        const book = books[Math.max(0, Math.min((pick || 1) - 1, books.length - 1))];
        await reply(`⏳ *${book.title}* bheji ja rahi hai...`);

        const file = await get(`https://www.gutenberg.org/ebooks/${book.id}.epub.noimages`, {
            responseType: 'arraybuffer', timeout: 120000, maxContentLength: 90 * 1024 * 1024
        });
        const fileName = `${book.title.replace(/[\\/:*?"<>|]/g, '').slice(0, 80)}.epub`;
        await conn.sendMessage(from, {
            document: Buffer.from(file.data),
            mimetype: 'application/epub+zip',
            fileName,
            caption: `📖 ${book.title}${book.author ? '\n✍️ ' + book.author : ''}`
        }, { quoted: mek });
    } catch (e) {
        return reply(`❌ Novel nahi mil saka: ${e.message}`);
    }
});
