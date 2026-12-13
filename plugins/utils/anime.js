/**
 * Anime images / info — har cheez ke liye KAI servers.
 * Pehle sirf ek API (princetechn) thi; wo band hoti to saari anime
 * commands error deti thin. Ab jo server pehle sahi jawab de, wahi use hota hai.
 */
const axios = require('axios');

const HTTP = { timeout: 20000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' } };
const get = async (url) => (await axios.get(url, HTTP)).data;
const isUrl = (u) => typeof u === 'string' && /^https?:\/\//i.test(u);

const IMAGE_SOURCES = {
    neko: [
        async () => (await get('https://api.princetechn.com/api/anime/neko?apikey=prince')).result,
        async () => (await get('https://nekos.best/api/v2/neko')).results?.[0]?.url,
        async () => (await get('https://api.waifu.pics/sfw/neko')).url,
        async () => (await get('https://nekos.life/api/v2/img/neko')).url,
    ],
    waifu: [
        async () => (await get('https://api.princetechn.com/api/anime/waifu?apikey=prince')).result,
        async () => (await get('https://api.waifu.pics/sfw/waifu')).url,
        async () => (await get('https://nekos.best/api/v2/waifu')).results?.[0]?.url,
        async () => (await get('https://api.waifu.im/search?included_tags=waifu&is_nsfw=false')).images?.[0]?.url,
    ],
    konachan: [
        async () => (await get('https://api.princetechn.com/api/anime/konachan?apikey=prince')).result,
        async () => {
            const d = await get('https://konachan.net/post.json?limit=1&tags=' + encodeURIComponent('order:random rating:safe'));
            return d?.[0]?.sample_url || d?.[0]?.file_url || d?.[0]?.jpeg_url;
        },
        async () => (await get('https://api.waifu.pics/sfw/waifu')).url,
    ],
};

async function downloadImage(url) {
    const r = await axios.get(url, { responseType: 'arraybuffer', timeout: 30000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'image/*' } });
    const type = String(r.headers['content-type'] || '');
    const buf = Buffer.from(r.data);
    if (!buf.length || /text\/html|application\/json/.test(type)) throw new Error('not an image');
    if (buf.length > 5 * 1024 * 1024) throw new Error('image too large');
    return buf;
}

/** @returns {Promise<Buffer>} */
async function getAnimeImage(kind) {
    const errors = [];
    for (const src of IMAGE_SOURCES[kind] || []) {
        try {
            const url = await src();
            if (!isUrl(url)) throw new Error('no image url');
            return await downloadImage(url);
        } catch (e) {
            errors.push(e.message);
        }
    }
    console.error(`[anime:${kind}] all sources failed:`, errors.join(' | '));
    throw new Error('Abhi anime servers jawab nahi de rahe, thori der baad try karein.');
}

/** Random anime ki info: { title, episodes, status, synopsis, link, thumbnail } */
async function getRandomAnime() {
    const errors = [];
    try {
        const d = (await get('https://api.princetechn.com/api/anime/random?apikey=prince')).result;
        if (d && d.title) return d;
        throw new Error('princetechn: empty');
    } catch (e) { errors.push(e.message); }
    for (let i = 0; i < 2; i++) {
        try {
            const a = (await get('https://api.jikan.moe/v4/random/anime')).data;
            if (!a || !a.title) throw new Error('jikan: empty');
            if (a.rating && /^Rx/i.test(a.rating)) continue; // adult skip
            return {
                title: a.title_english || a.title,
                episodes: a.episodes,
                status: a.status,
                synopsis: a.synopsis ? String(a.synopsis).slice(0, 700) : '',
                link: a.url,
                thumbnail: a.images?.jpg?.large_image_url || a.images?.jpg?.image_url,
                score: a.score,
            };
        } catch (e) { errors.push(e.message); }
    }
    console.error('[anime:random] all sources failed:', errors.join(' | '));
    throw new Error('Abhi anime servers jawab nahi de rahe, thori der baad try karein.');
}

module.exports = { getAnimeImage, getRandomAnime, downloadImage };
