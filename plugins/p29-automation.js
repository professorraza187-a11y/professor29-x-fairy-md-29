// Filters, mention reply, schedules, budget, greet, sticker commands, variables, command toggle
const moment = require('moment-timezone');
const { cmd, commands } = require('../arslan');
const db = require('../lib/database');
const config = require('../config');
const { def, me, load, save } = require('../lib/p29-kit');

const TZ = config.TIMEZONE || 'Asia/Karachi';
const canManage = ctx => ctx.isOwner || (ctx.isGroup && ctx.isAdmins);

// ================= FILTERS =================
// scope: the chat id (.filter), 'groups' (.gfilter) or 'private' (.pfilter)
function filterCommands(add, stop, scopeOf, ownerOnly, label) {
    def(add, 'autoreply', `Auto reply (${label}): .${add} lafz | jawab`, async (conn, mek, m, ctx) => {
        const { q, reply, prefix } = ctx;
        if (ownerOnly ? !ctx.isOwner : !canManage(ctx)) return reply('❌ Sirf owner / group admin.');
        const scope = scopeOf(ctx);
        const all = load(conn, 'filters', {});
        const list = all[scope] || [];
        if (!q) return reply(list.length ? `📋 *Filters (${label})*\n${list.map(f => `• ${f.word}`).join('\n')}` : `Likhein: *${prefix}${add} salam | walaikum salam*`);
        const [head, ...rest] = q.split('|');
        const word = head.trim().toLowerCase();
        const answer = rest.join('|').trim() || m.quoted?.text;
        if (!word || !answer) return reply(`Likhein: *${prefix}${add} lafz | jawab*`);
        all[scope] = [...list.filter(f => f.word !== word), { word, answer }].slice(-100);
        save(conn, 'filters', all);
        await reply(`✅ Filter lag gaya: *${word}*`);
    });
    def(stop, 'autoreply', `Filter hatayein (${label}): .${stop} lafz`, async (conn, mek, m, ctx) => {
        const { q, reply } = ctx;
        if (ownerOnly ? !ctx.isOwner : !canManage(ctx)) return reply('❌ Sirf owner / group admin.');
        const scope = scopeOf(ctx);
        const all = load(conn, 'filters', {});
        const word = q.trim().toLowerCase();
        const list = all[scope] || [];
        if (!list.some(f => f.word === word)) return reply('ℹ️ Aisa koi filter nahi.');
        all[scope] = list.filter(f => f.word !== word);
        save(conn, 'filters', all);
        await reply(`🗑️ Filter hata diya: *${word}*`);
    });
}
filterCommands('filter', 'stop', c => c.from, false, 'is chat');
filterCommands('gfilter', 'gstop', () => 'groups', true, 'sab groups');
filterCommands('pfilter', 'pstop', () => 'private', true, 'sab inbox');

const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
cmd({ pattern: 'p29_filter_hook', on: 'body', dontAddCommandList: true, filename: __filename }, async (conn, mek, m, ctx) => {
    if (mek.key.fromMe || ctx.isCmd || ctx.from.endsWith('@newsletter') || ctx.from === 'status@broadcast') return;
    const all = load(conn, 'filters', {});
    const list = [...(all[ctx.from] || []), ...(all[ctx.isGroup ? 'groups' : 'private'] || [])];
    const hit = list.find(f => new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRe(f.word)}($|[^\\p{L}\\p{N}])`, 'iu').test(ctx.body));
    if (hit) return conn.sendMessage(ctx.from, { text: hit.answer }, { quoted: mek });

    const mention = load(conn, 'mention', '');
    if (mention && ctx.isGroup) {
        const ids = [conn.user.id, conn.user.lid].filter(Boolean).map(j => String(j).split(/[:@]/)[0]);
        if (ctx.mentionedJid.some(j => ids.includes(String(j).split(/[:@]/)[0]))) {
            await conn.sendMessage(ctx.from, { text: mention }, { quoted: mek });
        }
    }
});

def('mention', 'misc', 'Group me aap ko tag karne par auto reply: .mention <text> | off', async (conn, mek, m, { q, isOwner, reply }) => {
    if (!isOwner) return reply('❌ Sirf owner.');
    if (!q) return reply(`Mention reply: ${load(conn, 'mention', '') || 'OFF'}\nLikhein: *.mention <text>* ya *.mention off*`);
    save(conn, 'mention', q.toLowerCase() === 'off' ? '' : q);
    await reply('✅ Ho gaya.');
});

// ================= SCHEDULES =================
function nextRun(time, after = Date.now()) {
    const [h, min] = time.split(':').map(Number);
    const t = moment(after).tz(TZ).hour(h).minute(min).second(0).millisecond(0);
    if (t.valueOf() <= after) t.add(1, 'day');
    return t.valueOf();
}
const validTime = t => /^([01]?\d|2[0-3]):[0-5]\d$/.test(t || '');

function addSchedule(conn, job) {
    const jobs = load(conn, 'schedules', []);
    const id = jobs.reduce((a, j) => Math.max(a, j.id), 0) + 1;
    jobs.push({ id, next: nextRun(job.time), ...job });
    save(conn, 'schedules', jobs);
    return id;
}

def('setschedule', 'schedule', '.setschedule [daily] HH:MM message', async (conn, mek, m, ctx) => {
    const { from, q, reply } = ctx;
    if (!canManage(ctx)) return reply('❌ Sirf owner / group admin.');
    const match = q.match(/^(daily\s+)?(\d{1,2}:\d{2})\s*([\s\S]*)$/i);
    const text = match && (match[3].trim() || m.quoted?.text);
    if (!match || !validTime(match[2]) || !text) return reply(`⏰ Likhein: *.setschedule 21:30 Assalam o alaikum*\nRoz ke liye: *.setschedule daily 06:00 Subah bakhair*\n(${TZ} time)`);
    if (load(conn, 'schedules', []).length >= 50) return reply('⚠️ Zyada se zyada 50 schedules.');
    const id = addSchedule(conn, { chat: from, time: match[2], daily: !!match[1], action: 'send', text });
    await reply(`✅ Schedule #${id}: ${match[2]} (${TZ})${match[1] ? ' roz' : ''}`);
});

def('getschedule', 'schedule', 'Is chat ke schedules', async (conn, mek, m, ctx) => {
    if (!canManage(ctx)) return ctx.reply('❌ Sirf owner / group admin.');
    const jobs = load(conn, 'schedules', []).filter(j => j.chat === ctx.from);
    await ctx.reply(jobs.length
        ? jobs.map(j => `#${j.id} ${j.time}${j.daily ? ' (roz)' : ''} ${j.action === 'send' ? j.text.slice(0, 40) : j.action}`).join('\n')
        : 'ℹ️ Koi schedule nahi.');
});

def('delschedule', 'schedule', '.delschedule <number> | all', async (conn, mek, m, ctx) => {
    if (!canManage(ctx)) return ctx.reply('❌ Sirf owner / group admin.');
    const jobs = load(conn, 'schedules', []);
    const want = (ctx.args[0] || '').replace('#', '');
    const keep = jobs.filter(j => !(j.chat === ctx.from && (want === 'all' || String(j.id) === want)));
    if (keep.length === jobs.length) return ctx.reply('Likhein: *.delschedule 1* (number .getschedule se)');
    save(conn, 'schedules', keep);
    await ctx.reply('🗑️ Schedule hata diya.');
});

for (const [name, action, label] of [['amute', 'mute', 'band'], ['aunmute', 'unmute', 'khula']]) {
    def(name, 'group', `Roz group ${label}: .${name} HH:MM | off`, async (conn, mek, m, ctx) => {
        const { from, args, reply } = ctx;
        if (!ctx.isGroup || !canManage(ctx)) return reply('❌ Sirf group admin, group ke andar.');
        const time = args[0];
        const off = String(time).toLowerCase() === 'off';
        if (!off && !validTime(time)) return reply(`Likhein: *.${name} 23:00* ya *.${name} off* (${TZ} time)`);
        if (!off && !ctx.isBotAdmins) return reply('❌ Pehle bot ko admin banayein.');
        save(conn, 'schedules', load(conn, 'schedules', []).filter(j => !(j.chat === from && j.action === action)));
        if (!off) addSchedule(conn, { chat: from, time, daily: true, action });
        await reply(off ? '✅ Auto band.' : `✅ Group roz ${time} (${TZ}) par ${label} hoga.`);
    });
}

async function runSchedules() {
    for (const [number, conn] of global.p29Sockets || []) {
        if (!conn.isReady) continue;
        try {
            const jobs = load(conn, 'schedules', []);
            const now = Date.now();
            const due = jobs.filter(j => j.next <= now);
            if (!due.length) continue;
            // update first, so a slow send can never fire the same job twice
            save(conn, 'schedules', jobs.filter(j => j.next > now || j.daily)
                .map(j => j.next <= now ? { ...j, next: nextRun(j.time, now) } : j));
            for (const job of due) {
                if (now - job.next > 3600000) continue; // bot was offline for over an hour
                if (job.action === 'send') await conn.sendMessage(job.chat, { text: job.text });
                else await conn.groupSettingUpdate(job.chat, job.action === 'mute' ? 'announcement' : 'not_announcement');
            }
        } catch (e) {
            console.error(`[p29] schedule ${number}:`, e.message);
        }
    }
}
setInterval(runSchedules, 30000).unref();

// ================= BUDGET (har user ka apna) =================
function wallet(conn, ctx) {
    const all = load(conn, 'budget', {});
    const who = ctx.senderNumber || ctx.sender.split(/[:@]/)[0];
    const mine = all[who] || { limit: 0, items: [] };
    return { mine, store: () => { all[who] = mine; save(conn, 'budget', all); } };
}
function summaryText(mine) {
    const month = moment().tz(TZ).format('YYYY-MM');
    const items = mine.items.filter(i => i.date.startsWith(month));
    const total = type => items.filter(i => i.type === type).reduce((a, i) => a + i.amount, 0);
    const spent = total('expense'), earned = total('income');
    const last = items.slice(-8).map(i => `${i.type === 'income' ? '➕' : '➖'} ${i.amount} ${i.note}`).join('\n');
    return `💰 *Budget ${month}*\nIncome: ${earned}\nKharcha: ${spent}\nBaqi: ${earned - spent}` +
        (mine.limit ? `\nLimit: ${mine.limit} (${mine.limit - spent} bacha)` : '') + (last ? `\n\n${last}` : '');
}
for (const type of ['income', 'expense']) {
    def(type, 'budget', `.${type} <raqam> <note>`, async (conn, mek, m, ctx) => {
        const amount = Number(ctx.args[0]);
        if (!(amount > 0) || !Number.isFinite(amount)) return ctx.reply(`Likhein: *.${type} 500 chai*`);
        const { mine, store } = wallet(conn, ctx);
        mine.items = [...mine.items, { type, amount, note: ctx.args.slice(1).join(' ').slice(0, 60), date: moment().tz(TZ).format('YYYY-MM-DD') }].slice(-300);
        store();
        await ctx.reply(summaryText(mine));
    });
}
def('budget', 'budget', 'Mahine ki limit: .budget <raqam>', async (conn, mek, m, ctx) => {
    const { mine, store } = wallet(conn, ctx);
    const amount = Number(ctx.args[0]);
    if (amount > 0 && Number.isFinite(amount)) { mine.limit = amount; store(); }
    await ctx.reply(summaryText(mine));
});
def('delbudget', 'budget', 'Apna budget record saaf karein', async (conn, mek, m, ctx) => {
    const { mine, store } = wallet(conn, ctx);
    mine.limit = 0;
    mine.items = [];
    store();
    await ctx.reply('🗑️ Budget record saaf.');
});
// .summary pehle AI summarize ka alias tha: text diya ho to wahi chalta hai
def('summary', 'budget', 'Budget summary (text ke saath: AI summary)', async (conn, mek, m, ctx) => {
    const summarize = commands.find(c => c.pattern === 'summarize');
    if (summarize && (ctx.q || m.quoted?.text)) return summarize.function(conn, mek, m, ctx);
    await ctx.reply(summaryText(wallet(conn, ctx).mine));
});

// ================= GREET (.firstmessage ka short form) =================
def('setgreet', 'personal', 'Naye inbox walon ke liye greeting', async (conn, mek, m, { q, isOwner, reply }) => {
    if (!isOwner) return reply('❌ Sirf owner.');
    const text = q || m.quoted?.text;
    if (!text) return reply('Likhein: *.setgreet Assalam o alaikum*');
    db.setGlobalSetting('firstmsg_message', text);
    db.setGlobalSetting('firstmsg_enabled', true);
    await reply('✅ Greeting lag gayi.');
});
def('getgreet', 'personal', 'Maujooda greeting', async (conn, mek, m, { isOwner, reply }) => {
    if (!isOwner) return reply('❌ Sirf owner.');
    await reply(db.getGlobalSetting('firstmsg_enabled') ? (db.getGlobalSetting('firstmsg_message') || '(default)') : 'ℹ️ Greeting OFF hai.');
});
def('delgreet', 'personal', 'Greeting band karein', async (conn, mek, m, { isOwner, reply }) => {
    if (!isOwner) return reply('❌ Sirf owner.');
    db.setGlobalSetting('firstmsg_enabled', false);
    db.setGlobalSetting('firstmsg_message', '');
    await reply('🗑️ Greeting hata di.');
});

// ================= STICKER COMMANDS (main.js runs them) =================
const stickerHash = m => m.quoted?.mtype === 'stickerMessage' ? Buffer.from(m.quoted.msg.fileSha256 || []).toString('base64') : '';
def('setcmd', 'misc', 'Sticker par command lagayein: sticker ko reply + .setcmd ping', async (conn, mek, m, { q, isOwner, reply }) => {
    if (!isOwner) return reply('❌ Sirf owner.');
    const hash = stickerHash(m);
    if (!hash || !q) return reply('Sticker ko reply kar ke likhein: *.setcmd ping*');
    const all = load(conn, 'stickercmd', {});
    all[hash] = q.replace(/^\./, '');
    save(conn, 'stickercmd', all);
    await reply(`✅ Ab ye sticker *${all[hash]}* chalayega.`);
});
def('getcmd', 'misc', 'Sticker commands ki list', async (conn, mek, m, { isOwner, reply }) => {
    if (!isOwner) return reply('❌ Sirf owner.');
    const list = Object.values(load(conn, 'stickercmd', {}));
    await reply(list.length ? list.map(c => `• ${c}`).join('\n') : 'ℹ️ Koi sticker command nahi.');
});
def('delcmd', 'misc', 'Sticker command hatayein: sticker ko reply + .delcmd', async (conn, mek, m, { isOwner, reply }) => {
    if (!isOwner) return reply('❌ Sirf owner.');
    const all = load(conn, 'stickercmd', {});
    const hash = stickerHash(m);
    if (!all[hash]) return reply('Command wale sticker ko reply kar ke *.delcmd* likhein.');
    delete all[hash];
    save(conn, 'stickercmd', all);
    await reply('🗑️ Hata diya.');
});

// ================= VARIABLES (is number ki settings) =================
const VARS = ['PREFIX', 'WORK_TYPE', 'AUTO_REACT', 'AUTO_REACT_EMOJIS', 'AUTO_TYPING', 'AUTO_RECORDING', 'ANTI_CALL',
    'REJECT_MSG', 'READ_MESSAGE', 'AUTO_VIEW_STATUS', 'AUTO_LIKE_STATUS', 'AUTO_STATUS_REPLY', 'AUTO_STATUS_MSG', 'ANTIDELETE'];
const show = v => v === undefined || v === null || v === '' ? '(default)' : String(v);
function varCommand(name, desc, fn) {
    def(name, 'vars', desc, async (conn, mek, m, ctx) => {
        if (!ctx.isOwner) return ctx.reply('❌ Sirf owner.');
        const key = String(ctx.args[0] || '').toUpperCase();
        if (name !== 'allvar' && !VARS.includes(key)) return ctx.reply(`Variables:\n${VARS.join('\n')}`);
        await fn(conn, ctx, key);
    });
}
varCommand('allvar', 'Sab variables', async (conn, ctx) => {
    const current = await db.getUserConfigFromMongoDB(me(conn));
    await ctx.reply(VARS.map(k => `*${k}*: ${show(current[k])}`).join('\n'));
});
varCommand('getvar', '.getvar KEY', async (conn, ctx, key) => {
    const current = await db.getUserConfigFromMongoDB(me(conn));
    await ctx.reply(`*${key}*: ${show(current[key])}`);
});
varCommand('setvar', '.setvar KEY value', async (conn, ctx, key) => {
    const value = ctx.q.slice(ctx.args[0].length).trim();
    if (!value) return ctx.reply('Likhein: *.setvar AUTO_TYPING true*');
    if (!await db.updateUserConfigInMongoDB(me(conn), { [key]: value })) throw new Error('Database me save nahi hua');
    await ctx.reply(`✅ ${key} = ${value}`);
});
varCommand('delvar', '.delvar KEY', async (conn, ctx, key) => {
    if (!await db.updateUserConfigInMongoDB(me(conn), { [key]: null })) throw new Error('Database me save nahi hua');
    await ctx.reply(`🗑️ ${key} default par.`);
});

// ================= TOGGLE COMMAND (main.js enforces it) =================
def('tog', 'bot', 'Command band/chalu: .tog ping off', async (conn, mek, m, { args, isOwner, reply }) => {
    if (!isOwner) return reply('❌ Sirf owner.');
    const off = load(conn, 'disabled', []);
    if (!args.length) return reply(off.length ? `🚫 Band commands: ${off.join(', ')}` : 'Likhein: *.tog ping off* / *.tog ping on*');
    const want = args[0].toLowerCase().replace(/^\./, '');
    const state = (args[1] || '').toLowerCase();
    const found = commands.find(c => c.on !== 'body' && c.pattern === want) || commands.find(c => c.on !== 'body' && c.alias?.includes(want));
    if (!found || !['on', 'off'].includes(state)) return reply('Likhein: *.tog ping off* / *.tog ping on*');
    const name = found.pattern.toLowerCase();
    if (name === 'tog') return reply('❌ .tog band nahi ho sakta.');
    save(conn, 'disabled', state === 'off' ? [...new Set([...off, name])] : off.filter(c => c !== name));
    await reply(`✅ *${name}* ${state === 'off' ? 'band' : 'chalu'}.`);
});
