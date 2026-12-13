// ============================================
// 🎴 Welcome / Goodbye CARD (image) — sharp + opentype.js
// Text ko SVG "path" bana kar draw kiya jata hai, is liye server par
// koi font install na ho tab bhi card sahi banta hai (font media/fonts me hai).
// ============================================
const path = require('path');
const sharp = require('sharp');
const opentype = require('opentype.js');

const FONT_DIR = path.join(__dirname, '..', 'media', 'fonts');
let fonts = null;
function loadFonts() {
    if (!fonts) {
        fonts = {
            bold: opentype.loadSync(path.join(FONT_DIR, 'Poppins-Bold.ttf')),
            regular: opentype.loadSync(path.join(FONT_DIR, 'Poppins-Regular.ttf')),
        };
    }
    return fonts;
}

// Sirf wo characters rakho jo font me hain (fancy unicode naam ke dabbe na banein)
function cleanFor(font, text) {
    let out = '';
    for (const ch of Array.from(String(text || ''))) {
        if (ch === ' ' || font.charToGlyphIndex(ch) > 0) out += ch;
    }
    return out.replace(/\s+/g, ' ').trim();
}

// Text ko path bana do; bohat lamba ho to size chhota / kaat do
function textPath(font, text, x, y, size, maxWidth, anchor = 'start') {
    let t = text;
    let s = size;
    while (s > size * 0.55 && font.getAdvanceWidth(t, s) > maxWidth) s -= 2;
    while (t.length > 1 && font.getAdvanceWidth(t, s) > maxWidth) t = t.slice(0, -2) + '…';
    const w = font.getAdvanceWidth(t, s);
    const startX = anchor === 'middle' ? x - w / 2 : x;
    return font.getPath(t, startX, y, s).toPathData(2);
}

const THEMES = {
    welcome: ['#7b2ff7', '#f107a3', '#ffffff'],
    goodbye: ['#232526', '#414345', '#ffd6e0'],
};

/**
 * @param {{type:'welcome'|'goodbye', name:string, group:string, count?:number, avatar?:Buffer}} o
 * @returns {Promise<Buffer>} jpeg
 */
async function makeCard(o) {
    const { bold, regular } = loadFonts();
    const W = 1000, H = 420, AV = 230, AX = 70, AY = (H - AV) / 2;
    const [c1, c2, accent] = THEMES[o.type] || THEMES.welcome;

    const title = o.type === 'goodbye' ? 'GOODBYE' : 'WELCOME';
    const name = cleanFor(bold, o.name) || 'New Member';
    const count = o.count ? (o.type === 'goodbye' ? `${o.count} members left` : `Member #${o.count}`) : '';

    const TX = AX + AV + 55, TW = W - TX - 50;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
  </defs>
  <rect width="${W}" height="${H}" rx="36" fill="url(#g)"/>
  <circle cx="${W - 90}" cy="70" r="120" fill="#ffffff" opacity="0.07"/>
  <circle cx="${W - 40}" cy="${H - 30}" r="90" fill="#ffffff" opacity="0.06"/>
  <circle cx="${AX + AV / 2}" cy="${AY + AV / 2}" r="${AV / 2 + 9}" fill="${accent}"/>
  <path d="${textPath(bold, title, TX, count ? 165 : 185, 82, TW)}" fill="${accent}"/>
  <path d="${textPath(bold, name, TX, count ? 245 : 265, 52, TW)}" fill="#ffffff"/>
  ${count ? `<path d="${textPath(regular, count, TX, 305, 30, TW)}" fill="#ffffff" opacity="0.85"/>` : ''}
</svg>`;

    // gol (circle) avatar
    let avatar = o.avatar;
    if (!avatar) {
        const initial = cleanFor(bold, name).charAt(0).toUpperCase() || '?';
        avatar = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${AV}" height="${AV}"><rect width="${AV}" height="${AV}" fill="${c1}"/><rect width="${AV}" height="${AV}" fill="#000000" fill-opacity="0.18"/><path d="${textPath(bold, initial, AV / 2, AV / 2 + 38, 110, AV, 'middle')}" fill="#ffffff"/></svg>`);
    }
    const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${AV}" height="${AV}"><circle cx="${AV / 2}" cy="${AV / 2}" r="${AV / 2}" fill="#fff"/></svg>`);
    let round;
    try {
        round = await sharp(avatar).resize(AV, AV, { fit: 'cover' }).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
    } catch (e) {
        round = await sharp({ create: { width: AV, height: AV, channels: 4, background: '#ffffff55' } })
            .composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
    }

    return sharp(Buffer.from(svg))
        .composite([{ input: round, left: AX, top: Math.round(AY) }])
        .jpeg({ quality: 88 })
        .toBuffer();
}

// Card par BOT ki DP: .setbotdp wali photo, warna bot ki default DP
async function getBotDp(conn) {
    try {
        const img = conn && conn.brand && conn.brand.botImage;
        if (img && img.startsWith('data:')) return Buffer.from(img.split(',')[1] || '', 'base64');
        if (img && /^https?:\/\//.test(img)) {
            const axios = require('axios');
            return Buffer.from((await axios.get(img, { responseType: 'arraybuffer', timeout: 10000 })).data);
        }
    } catch (e) { /* default par chale jao */ }
    try {
        const config = require('../config');
        const fs = require('fs');
        const p = config.IMAGE_PATH;
        if (p && /^https?:\/\//.test(p)) {
            const axios = require('axios');
            return Buffer.from((await axios.get(p, { responseType: 'arraybuffer', timeout: 10000 })).data);
        }
        if (p && fs.existsSync(p)) return fs.readFileSync(p);
        const def = path.join(__dirname, '..', 'media', 'bot-dp.jpg');
        if (fs.existsSync(def)) return fs.readFileSync(def);
    } catch (e) {}
    return null;
}

module.exports = { makeCard, getBotDp };
