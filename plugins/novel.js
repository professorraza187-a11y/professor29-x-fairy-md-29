// .novel <name>  -> searches free/public-domain books (Project Gutenberg via Gutendex)
// and sends the book file. Multiple matches are listed; reply with .novel <name> <number>.
const { cmd } = require('../arslan');
const axios = require('axios');

const API = 'https://gutendex.com/books/';

function pickFormat(formats) {
    const f = formats || {};
    const keys = Object.keys(f);
    const find = (re) => keys.find(k => re.test(k) && !/\.zip$/i.test(f[k]));
    const k = find(/^application\/epub\+zip/) || find(/^application\/pdf/) || find(/^text\/plain/);
    if (!k) return null;
    const url = f[k];
    if (/epub/.test(k)) return { url, mimetype: 'application/epub+zip', ext: 'epub' };
    if (/pdf/.test(k)) return { url, mimetype: 'application/pdf', ext: 'pdf' };
    return { url, mimetype: 'text/plain', ext: 'txt' };
}

cmd({
    pattern: 'novel',
    alias: ['book', 'novels'],
    desc: 'Search and download a novel by name (free public-domain library)',
    category: 'download',
    react: '📚',
    use: '.novel <name> [number]',
    filename: __filename
}, async (conn, mek, m, { args, reply, from }) => {
    try {
        let list = (args || []).slice();
        let pick = 0;
        if (list.length > 1 && /^\d{1,2}$/.test(list[list.length - 1])) pick = parseInt(list.pop(), 10);
        const query = list.join(' ').trim();
        if (!query) return reply('📚 Novel ka naam likhein.\n\nExample:\n.novel pride and prejudice\n.novel dracula 2');

        const { data } = await axios.get(API, { params: { search: query }, timeout: 20000 });
        const books = (data.results || []).filter(b => pickFormat(b.formats));
        if (!books.length) return reply(`❌ "${query}" naam ka novel nahi mila.\nEnglish naam try karein (sirf free/public-domain books milti hain).`);

        if (!pick && books.length > 1) {
            const lines = books.slice(0, 10).map((b, i) =>
                `${i + 1}. ${b.title}${b.authors && b.authors[0] ? ' - ' + b.authors[0].name : ''}`);
            return reply(`📚 *Results for "${query}"*\n\n${lines.join('\n')}\n\nDownload ke liye number likhein:\n.novel ${query} 1`);
        }

        const book = books[Math.max(0, Math.min((pick || 1) - 1, books.length - 1))];
        const fmt = pickFormat(book.formats);
        await reply(`⏳ *${book.title}* bheji ja rahi hai...`);

        const file = await axios.get(fmt.url, { responseType: 'arraybuffer', timeout: 120000, maxContentLength: 90 * 1024 * 1024 });
        const fileName = `${book.title.replace(/[\\/:*?"<>|]/g, '').slice(0, 80)}.${fmt.ext}`;
        await conn.sendMessage(from, {
            document: Buffer.from(file.data),
            mimetype: fmt.mimetype,
            fileName,
            caption: `📖 ${book.title}`
        }, { quoted: mek });
    } catch (e) {
        return reply(`❌ Novel nahi mil saka: ${e.message}`);
    }
});
