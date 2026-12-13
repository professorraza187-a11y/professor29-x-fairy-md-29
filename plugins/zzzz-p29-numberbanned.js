// 😂 "number banned" likhne par mazaaqiya jawab (har kisi ke liye)
// Dono tarah chalta hai:  .numberbanned   aur   number banned  (bina prefix ke)
const { cmd } = require('../arslan');
const { def } = require('../lib/p29-pack');

const TEXT = [
    'api ka reshta dya ha kia 😂💅🏻 ju command chaha use krlo 🥴',
    'ya command bs bot owner ka lia ha 🚩😂',
    'hu gya ab niklo 🤭😂mind na krna 😂reshta deta reahna api ka crush smjh kr 🫶🏻🌷😂',
].join('\n');

def('numberbanned', { alias: ['nmbbanned'], desc: 'Number banned wala mazaaq', category: 'fun', use: '.numberbanned', react: '😂' }, () => TEXT);

// bina prefix: koi bhi "number banned" likhe
cmd({ on: 'body', dontAddCommandList: true, filename: __filename }, async (conn, mek, m, ctx) => {
    try {
        const body = String((ctx && ctx.body) || (m && (m.body || m.text)) || '').trim();
        if (!/^[.!#\/]?\s*number\s+banned[\s.!?]*$/i.test(body)) return;
        await ctx.reply(TEXT);
    } catch (e) { /* mazaaq hai, crash nahi hona chahiye */ }
});
