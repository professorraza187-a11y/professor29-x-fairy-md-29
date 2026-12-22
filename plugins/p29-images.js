// Photo filters, sticker tools, PDF and ephoto360 text effects
const path = require('path');
const sharp = require('sharp');
const { def, me, media, ffmpeg } = require('../lib/p29-kit');
const config = require('../config');

const base = buf => sharp(buf).rotate().resize(1280, 1280, { fit: 'inside', withoutEnlargement: true }).flatten({ background: '#fff' });
const jpg = img => img.jpeg({ quality: 90 }).toBuffer();

async function pencil(buf) {
    const gray = await base(buf).grayscale().png().toBuffer();
    const blurred = await sharp(gray).negate({ alpha: false }).blur(8).png().toBuffer();
    return jpg(sharp(gray).composite([{ input: blurred, blend: 'colour-dodge' }]));
}

async function bokeh(buf) {
    const sharpImg = await base(buf).png().toBuffer();
    const { width, height } = await sharp(sharpImg).metadata();
    const mask = Buffer.from(`<svg width="${width}" height="${height}"><defs><radialGradient id="g"><stop offset="45%" stop-color="#fff"/><stop offset="85%" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
    const focus = await sharp(sharpImg).ensureAlpha().composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
    return jpg(sharp(sharpImg).blur(14).composite([{ input: focus }]));
}

async function wanted(buf) {
    const opentype = require('opentype.js');
    const font = opentype.loadSync(path.join(__dirname, '..', 'media', 'fonts', 'Poppins-Bold.ttf'));
    const text = (str, size, y) => {
        const x = (800 - font.getAdvanceWidth(str, size)) / 2;
        return `<path d="${font.getPath(str, x, y, size).toPathData(2)}" fill="#3b2412"/>`;
    };
    const photo = await sharp(buf).rotate().resize(640, 640, { fit: 'cover' }).toColourspace('srgb').tint({ r: 190, g: 150, b: 100 }).png().toBuffer();
    const layer = Buffer.from(`<svg width="800" height="1100">${text('WANTED', 140, 160)}${text('DEAD OR ALIVE', 56, 960)}${text('REWARD $1,000,000', 46, 1040)}</svg>`);
    return jpg(sharp({ create: { width: 800, height: 1100, channels: 3, background: '#d9bd8a' } })
        .composite([{ input: photo, left: 80, top: 210 }, { input: layer }]));
}

const FILTERS = {
    bloody: buf => jpg(base(buf).tint({ r: 255, g: 30, b: 30 }).modulate({ brightness: 0.85, saturation: 1.3 })),
    dark: buf => jpg(base(buf).modulate({ brightness: 0.5, saturation: 0.8 })),
    enhance: buf => jpg(base(buf).normalise().modulate({ saturation: 1.15 }).sharpen()),
    upscale: async buf => {
        const { width = 640 } = await sharp(buf).metadata();
        return jpg(sharp(buf).rotate().resize({ width: Math.min(width * 2, 3000), kernel: 'lanczos3' }).sharpen());
    },
    pencil,
    sketch: async buf => jpg(sharp(await pencil(buf)).linear(1.6, -130)),
    bokeh,
    wanted
};

for (const [name, apply] of Object.entries(FILTERS)) {
    def(name, 'editor', `Photo effect: reply to a photo with .${name}`, async (conn, mek, m, { from, reply, prefix }) => {
        const src = media(m, ['image', 'sticker']);
        if (!src) return reply(`🖼️ Kisi photo ko reply kar ke *${prefix}${name}* likhein.`);
        await conn.sendMessage(from, { image: await apply(await src.download()) }, { quoted: mek });
    });
}

// ---------------- sticker tools ----------------
def('mp4', 'sticker', 'Animated sticker se video', async (conn, mek, m, { from, reply }) => {
    const src = media(m, ['sticker']);
    if (!src || !src.content.isAnimated) return reply('🎞️ Kisi *animated* sticker ko reply kar ke *.mp4* likhein.');
    // ffmpeg cannot decode animated webp, sharp can -> go through GIF
    const gif = await sharp(await src.download(), { animated: true }).gif().toBuffer();
    const video = await ffmpeg([gif], 'mp4', ([i], o) =>
        ['-i', i, '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', o]);
    await conn.sendMessage(from, { video, mimetype: 'video/mp4', gifPlayback: true }, { quoted: mek });
});

def('exif', 'sticker', 'Sticker ka pack name / author', async (conn, mek, m, { reply }) => {
    const src = media(m, ['sticker']);
    if (!src) return reply('🏷️ Kisi sticker ko reply kar ke *.exif* likhein.');
    const webp = require('node-webpmux');
    const img = new webp.Image();
    await img.load(await src.download());
    const raw = img.exif ? img.exif.toString('utf8') : '';
    const json = raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1);
    let info;
    try { info = JSON.parse(json); } catch (e) { return reply('ℹ️ Is sticker me koi pack info nahi.'); }
    await reply(`🏷️ *Sticker info*\nPack: ${info['sticker-pack-name'] || '-'}\nAuthor: ${info['sticker-pack-publisher'] || '-'}\nEmojis: ${(info.emojis || []).join(' ') || '-'}`);
});

// ---------------- PDF ----------------
// Small PDF writer: A4 pages holding either a JPEG or lines of Latin text
function makePdf(pages) {
    const objects = [null, null, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
    const add = o => objects.push(o);
    const stream = (dict, data) => Buffer.concat([Buffer.from(`<< ${dict} /Length ${data.length} >>\nstream\n`), data, Buffer.from('\nendstream')]);
    const kids = [];
    for (const page of pages) {
        let content, resources;
        if (page.image) {
            const image = add(stream(`/Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`, page.image));
            const scale = Math.min(555 / page.width, 802 / page.height);
            const w = page.width * scale, h = page.height * scale;
            content = `q ${w} 0 0 ${h} ${(595 - w) / 2} ${(842 - h) / 2} cm /I Do Q`;
            resources = `/XObject << /I ${image} 0 R >>`;
        } else {
            const esc = s => s.replace(/[\\()]/g, '\\$&');
            content = `BT /F 12 Tf 16 TL 50 790 Td ${page.lines.map(l => `(${esc(l)}) Tj T*`).join(' ')} ET`;
            resources = '/Font << /F 3 0 R >>';
        }
        const c = add(stream('', Buffer.from(content, 'latin1')));
        kids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << ${resources} >> /Contents ${c} 0 R >>`));
    }
    objects[0] = '<< /Type /Catalog /Pages 2 0 R >>';
    objects[1] = `<< /Type /Pages /Kids [${kids.map(k => `${k} 0 R`).join(' ')}] /Count ${kids.length} >>`;
    const parts = [Buffer.from('%PDF-1.4\n')];
    const offsets = [];
    let size = parts[0].length;
    objects.forEach((o, i) => {
        const obj = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`), Buffer.isBuffer(o) ? o : Buffer.from(o), Buffer.from('\nendobj\n')]);
        offsets.push(size);
        size += obj.length;
        parts.push(obj);
    });
    parts.push(Buffer.from(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${size}\n%%EOF\n`));
    return Buffer.concat(parts);
}

async function imagePage(buf) {
    const { data, info } = await base(buf).toColourspace('srgb').jpeg({ quality: 88 }).toBuffer({ resolveWithObject: true });
    return { image: data, width: info.width, height: info.height };
}

function textPages(text) {
    if (/[^\x09\x0a\x0d\x20-\x7e\xa0-\xff]/.test(text)) throw new Error('PDF text sirf English/Latin huroof me ban sakta hai. Urdu ke liye screenshot ko .pdf karein');
    const lines = text.replace(/\r/g, '').replace(/\t/g, '    ').split('\n').flatMap(l => l.match(/.{1,80}(\s|$)|.{1,80}/g) || ['']);
    const pages = [];
    for (let i = 0; i < lines.length; i += 46) pages.push({ lines: lines.slice(i, i + 46).map(l => l.trimEnd()) });
    return pages;
}

const books = new Map();
const bookKey = (conn, from, sender) => `${me(conn)}|${from}|${sender}`;

def('page', 'document', 'Photo ko PDF page banayein (phir .pdf)', async (conn, mek, m, { from, sender, args, reply }) => {
    const key = bookKey(conn, from, sender);
    if ((args[0] || '') === 'clear') { books.delete(key); return reply('🗑️ Pages saaf.'); }
    const src = media(m, ['image']);
    if (!src) return reply('📄 Photo ko reply kar ke *.page* likhein (har page ke liye), phir *.pdf*.');
    const pages = books.get(key) || [];
    if (pages.length >= 20) return reply('⚠️ Zyada se zyada 20 pages. *.pdf* likhein.');
    pages.push(await imagePage(await src.download()));
    books.set(key, pages);
    await reply(`✅ Page ${pages.length} add ho gaya. PDF banane ke liye *.pdf* likhein.`);
});

def('pdf', 'document', 'Photo ya text se PDF', async (conn, mek, m, { from, sender, q, reply }) => {
    const key = bookKey(conn, from, sender);
    let pages = books.get(key);
    if (!pages) {
        const src = media(m, ['image']);
        const text = q || m.quoted?.text;
        if (src) pages = [await imagePage(await src.download())];
        else if (text) pages = textPages(text);
        else return reply('📄 Photo/text ko reply kar ke *.pdf* likhein, ya *.pdf <text>*.');
    }
    books.delete(key);
    await conn.sendMessage(from, { document: makePdf(pages), mimetype: 'application/pdf', fileName: 'document.pdf' }, { quoted: mek });
});

// ---------------- text effects (ephoto360) ----------------
const E = 'https://en.ephoto360.com/';
const TEXT = {
    '3d': ['create-3d-colorful-paint-text-effect-online-801', 1],
    angel: ['angel-wing-effect-329', 1],
    avenger: ['create-logo-3d-style-avengers-online-427', 2],
    blub: ['create-online-3d-comic-style-text-effects-817', 1],
    bpink: ['create-blackpink-logo-online-free-607', 1],
    glitter: ['free-glitter-text-effect-maker-online-656', 2],
    marvel: ['create-marvel-style-logo-419', 2],
    sign: ['create-multicolored-neon-light-signatures-591', 1],
    tattoo: ['make-tattoos-online-by-your-name-309', 1]
};

for (const [name, [page, fields]] of Object.entries(TEXT)) {
    def(name, 'textmaker', fields === 2 ? `.${name} text1 | text2` : `.${name} <text>`, async (conn, mek, m, { from, q, reply, prefix }) => {
        const parts = q.split(fields === 2 ? /\s*[|;]\s*|\s+/ : /$/).filter(Boolean);
        if (parts.length < fields) return reply(`✍️ Likhein: *${prefix}${name} ${fields === 2 ? 'Raza | Khan' : 'Raza'}*`);
        const input = fields === 2 ? [parts[0], parts.slice(1).join(' ')] : q;
        const result = await require('mumaker').ephoto(`${E}${page}.html`, input);
        if (!result?.image) throw new Error('Effect website ne image nahi di');
        await conn.sendMessage(from, { image: { url: result.image }, caption: `GENERATED BY ${conn.brand?.botName || config.BOT_NAME}` }, { quoted: mek });
    });
}
