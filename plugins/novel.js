// .novel <name>  -> searches free/public-domain books (gutenberg.org)
// and sends the book file. Multiple matches are listed; reply with .novel <name> <number>.
const { cmd } = require('../arslan');
const axios = require('axios');

const SEARCH = 'https://www.gutenberg.org/ebooks/search/';
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; fairy-md-bot)' };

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
}, async (conn, mek, m, { args, reply, from }) => {
    try {
        let list = (args || []).slice();
        let pick = 0;
        if (list.length > 1 && /^\d{1,2}$/.test(list[list.length - 1])) pick = parseInt(list.pop(), 10);
        const query = list.join(' ').trim();
        if (!query) return reply('📚 Novel ka naam likhein.\n\nExample:\n.novel pride and prejudice\n.novel dracula 2');

        const books = await searchBooks(query);
        if (!books.length) return reply(`❌ "${query}" naam ka novel nahi mila.\nEnglish naam try karein (sirf free/public-domain books milti hain).`);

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
