// ============================================
// lib/p29-pack.js — chhoti "text-in, text-out" commands banane ka helper.
// Har command ek hi jagah (def) se register hoti hai, error khud pakar kar
// saaf Roman-Urdu message deti hai — bot kabhi crash nahi hota.
// ============================================
const { cmd } = require('../arslan');

class UsageError extends Error {
    constructor(msg) { super(msg); this.userMessage = msg; }
}
const usage = (msg) => { throw new UsageError(msg); };

/**
 * Command ka input: command ke sath likha text, nahi to reply kiye hue message ka text.
 */
function inputOf(ctx) {
    const own = String(ctx.q || (ctx.args || []).join(' ') || '').trim();
    if (own) return own;
    const q = ctx.quoted;
    return String((q && (q.text || q.body)) || '').trim();
}

/**
 * def('naam', { alias, desc, category, use, react }, async (ctx, helpers) => string | undefined)
 *   ctx.input  = command ka text (ya quoted text)
 *   ctx.args   = lafzon ki list
 *   helpers    = { conn, mek, m }
 */
const registered = [];
const skipped = [];
function taken() {
    const { commands } = require('../arslan');
    const set = new Set();
    for (const c of commands) {
        if (!c || c.on === 'body') continue;
        if (typeof c.pattern === 'string') set.add(c.pattern.toLowerCase());
        for (const a of (c.alias || [])) set.add(String(a).toLowerCase());
    }
    return set;
}

function def(pattern, opts, fn) {
    const o = opts || {};
    // Pehle se maujood command (ya alias) ho to uski jagah NAYI command nahi banti — duplicate nahi hone dete
    const used = taken();
    if (used.has(String(pattern).toLowerCase())) { skipped.push(pattern); return null; }
    const alias = (o.alias || []).filter(a => !used.has(String(a).toLowerCase()) && String(a).toLowerCase() !== String(pattern).toLowerCase());
    registered.push(pattern);
    return cmd({
        pattern,
        alias,
        desc: o.desc || '',
        category: o.category || 'tools',
        use: o.use || '',
        react: o.react,
        filename: __filename,
    }, async (conn, mek, m, ctx) => {
        try {
            const c = Object.assign({}, ctx, { input: inputOf(ctx), args: ctx.args || [] });
            const out = await fn(c, { conn, mek, m });
            if (out !== undefined && out !== null && out !== '') await ctx.reply(String(out));
        } catch (e) {
            if (e instanceof UsageError) return ctx.reply(e.userMessage);
            console.error(`[pack:${pattern}]`, e.message);
            return ctx.reply(`❌ *${pattern}* chal nahi saki. Input check kar ke dobara try karein.`);
        }
    });
}

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const num = (s) => {
    const n = Number(String(s).replace(/,/g, ''));
    return Number.isFinite(n) ? n : NaN;
};
// "1,234.5" jaisa number ko 2 hindson tak khoobsurat dikhana
const fmt = (n, d = 2) => Number(n).toLocaleString('en-US', { maximumFractionDigits: d });
const box = (title, lines) => `*${title}*\n━━━━━━━━━━━━━━━━━━\n${lines.join('\n')}\n━━━━━━━━━━━━━━━━━━`;

module.exports = { registered, skipped, def, usage, UsageError, inputOf, pick, randInt, num, fmt, box };
