// ============================================
// 🧰 UTILITY PACK — tareekh/waqt, hisaab-kitaab (business), aur AD CREATORS ke kaam ki tools
// (sab offline, kisi API ki zaroorat nahi)
// ============================================
const crypto = require('crypto');
const moment = require('moment-timezone');
const { def, usage, num, fmt, box, pick, randInt } = require('../lib/p29-pack');

const nums = (ctx, min, ex) => {
    const v = ctx.args.map(num).filter(n => !Number.isNaN(n));
    if (v.length < min) usage(`❌ ${min === 1 ? 'Ek number' : min + ' number'} likhein.\nExample: ${ex}`);
    return v;
};
const parseDate = (s) => { const m = String(s || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/); if (!m) return null; const d = moment.utc([+m[1], +m[2] - 1, +m[3]]); return d.isValid() ? d : null; };
const DATE_HINT = 'Tareekh is tarah likhein: YYYY-MM-DD';

// ── password / ids / colours ──
def('passgen', { alias: ['genpassword', 'strongpass', 'randompass'], desc: 'Mazboot password banao: .passgen 16', category: 'tools', use: '.passgen [lambai 8-64]', react: '🔐' },
    (ctx) => {
        const n = Math.min(Math.max(parseInt(ctx.args[0], 10) || 16, 8), 64);
        const sets = ['abcdefghijkmnopqrstuvwxyz', 'ABCDEFGHJKLMNPQRSTUVWXYZ', '23456789', '!@#$%^&*-_=+?'];
        const all = sets.join('');
        const out = sets.map(s => s[crypto.randomInt(s.length)]);
        while (out.length < n) out.push(all[crypto.randomInt(all.length)]);
        for (let i = out.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [out[i], out[j]] = [out[j], out[i]]; }
        return `🔐 *Aap ka password (${n}):*\n\n\`\`\`${out.join('')}\`\`\`\n\n_Is ko kisi ko na batayein, aur kahin save kar lein._`;
    });

def('uuidgen', { alias: ['uuid', 'guid', 'randomid'], desc: 'Naya UUID banao', category: 'tools', use: '.uuidgen', react: '🆔' },
    () => `🆔 \`\`\`${crypto.randomUUID()}\`\`\``);

def('randomcolor', { alias: ['colorgen', 'randcolor', 'rang'], desc: 'Random rang (HEX + RGB)', category: 'tools', use: '.randomcolor', react: '🎨' },
    () => { const [r, g, b] = [randInt(0, 255), randInt(0, 255), randInt(0, 255)]; const hex = '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase(); return box('🎨 RANDOM RANG', [`🔹 HEX: *${hex}*`, `🔹 RGB: *${r}, ${g}, ${b}*`]); });

def('hex2rgb', { alias: ['hextorgb', 'colorrgb'], desc: 'HEX rang ko RGB mein: .hex2rgb #FF5733', category: 'convert', use: '.hex2rgb <#hex>', react: '🎨' },
    (ctx) => {
        let h = (ctx.args[0] || '').replace('#', '');
        if (/^[0-9a-f]{3}$/i.test(h)) h = h.split('').map(c => c + c).join('');
        if (!/^[0-9a-f]{6}$/i.test(h)) usage('❌ Sahi HEX rang likhein.\nExample: .hex2rgb #FF5733');
        return `🎨 #${h.toUpperCase()}  =  *rgb(${parseInt(h.slice(0, 2), 16)}, ${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)})*`;
    });

def('rgb2hex', { alias: ['rgbtohex'], desc: 'RGB ko HEX mein: .rgb2hex 255 87 51', category: 'convert', use: '.rgb2hex <r> <g> <b>', react: '🎨' },
    (ctx) => {
        const v = ctx.args.join(' ').split(/[\s,]+/).map(num);
        if (v.length < 3 || v.slice(0, 3).some(x => !Number.isInteger(x) || x < 0 || x > 255)) usage('❌ 3 number (0-255) likhein.\nExample: .rgb2hex 255 87 51');
        return `🎨 rgb(${v[0]}, ${v[1]}, ${v[2]})  =  *#${v.slice(0, 3).map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase()}*`;
    });

// ── time / date ──
const CITIES = {
    karachi: 'Asia/Karachi', lahore: 'Asia/Karachi', islamabad: 'Asia/Karachi', peshawar: 'Asia/Karachi', quetta: 'Asia/Karachi', pakistan: 'Asia/Karachi',
    dubai: 'Asia/Dubai', abudhabi: 'Asia/Dubai', riyadh: 'Asia/Riyadh', makkah: 'Asia/Riyadh', mecca: 'Asia/Riyadh', madina: 'Asia/Riyadh', jeddah: 'Asia/Riyadh', doha: 'Asia/Qatar', kuwait: 'Asia/Kuwait', muscat: 'Asia/Muscat',
    london: 'Europe/London', paris: 'Europe/Paris', berlin: 'Europe/Berlin', madrid: 'Europe/Madrid', rome: 'Europe/Rome', istanbul: 'Europe/Istanbul', moscow: 'Europe/Moscow',
    newyork: 'America/New_York', washington: 'America/New_York', chicago: 'America/Chicago', losangeles: 'America/Los_Angeles', la: 'America/Los_Angeles', toronto: 'America/Toronto', vancouver: 'America/Vancouver', mexico: 'America/Mexico_City', saopaulo: 'America/Sao_Paulo',
    delhi: 'Asia/Kolkata', mumbai: 'Asia/Kolkata', dhaka: 'Asia/Dhaka', kabul: 'Asia/Kabul', tehran: 'Asia/Tehran', colombo: 'Asia/Colombo', kathmandu: 'Asia/Kathmandu',
    beijing: 'Asia/Shanghai', shanghai: 'Asia/Shanghai', tokyo: 'Asia/Tokyo', seoul: 'Asia/Seoul', singapore: 'Asia/Singapore', kualalumpur: 'Asia/Kuala_Lumpur', jakarta: 'Asia/Jakarta', bangkok: 'Asia/Bangkok', manila: 'Asia/Manila',
    sydney: 'Australia/Sydney', melbourne: 'Australia/Melbourne', auckland: 'Pacific/Auckland',
    cairo: 'Africa/Cairo', lagos: 'Africa/Lagos', nairobi: 'Africa/Nairobi', johannesburg: 'Africa/Johannesburg', capetown: 'Africa/Johannesburg',
};
def('worldtime', { alias: ['citytime', 'timein', 'waqtkahan'], desc: 'Kisi shehar ka abhi ka waqt: .worldtime dubai', category: 'tools', use: '.worldtime <shehar>', react: '🕐' },
    (ctx) => {
        const key = ctx.input.toLowerCase().replace(/[^a-z]/g, '');
        if (!key) {
            const list = ['karachi', 'dubai', 'riyadh', 'london', 'newyork', 'losangeles', 'toronto', 'tokyo', 'sydney', 'delhi'];
            return box('🕐 DUNIYA KA WAQT', list.map(c => `📍 ${c.padEnd(11)} ${moment.tz(CITIES[c]).format('ddd HH:mm')}`).concat(['', '_Kisi bhi shehar ke liye: .worldtime paris_']));
        }
        const tz = CITIES[key];
        if (!tz) usage(`❌ "${ctx.input}" shehar nahi mila.\nIn mein se likhein: karachi, dubai, riyadh, london, paris, newyork, losangeles, toronto, tokyo, sydney, delhi, dhaka, istanbul, cairo ...`);
        const t = moment.tz(tz);
        return box(`🕐 ${ctx.input.toUpperCase()}`, [`⏰ Waqt: *${t.format('hh:mm:ss A')}*`, `📅 Tareekh: *${t.format('dddd, D MMMM YYYY')}*`, `🌍 Zone: ${tz} (UTC${t.format('Z')})`]);
    });

def('unixtime', { alias: ['epoch', 'timestamp'], desc: 'Unix timestamp: .unixtime ya .unixtime 1700000000', category: 'tools', use: '.unixtime [timestamp]', react: '🕐' },
    (ctx) => {
        const t = num(ctx.args[0]);
        if (ctx.args[0] && Number.isNaN(t)) usage('❌ Sahi number likhein.');
        const secs = ctx.args[0] ? (t > 1e12 ? Math.floor(t / 1000) : Math.floor(t)) : Math.floor(Date.now() / 1000);
        const m = moment.unix(secs);
        return box('🕐 UNIX TIME', [`🔢 Timestamp: *${secs}*`, `🌐 UTC: ${m.utc().format('YYYY-MM-DD HH:mm:ss')}`, `🇵🇰 Pakistan: ${moment.unix(secs).tz('Asia/Karachi').format('YYYY-MM-DD hh:mm:ss A')}`]);
    });

def('agecalc', { alias: ['myage', 'umar', 'ageinfo'], desc: 'Umar nikalo: .agecalc 2000-05-15', category: 'tools', use: '.agecalc <YYYY-MM-DD>', react: '🎂' },
    (ctx) => {
        const b = parseDate(ctx.args[0]); if (!b) usage(`❌ ${DATE_HINT}\nExample: .agecalc 2000-05-15`);
        const now = moment.utc().startOf('day'); if (b.isAfter(now)) usage('❌ Ye tareekh mustaqbil ki hai.');
        const y = now.diff(b, 'years'), m = now.clone().subtract(y, 'years').diff(b, 'months'), d = now.clone().subtract(y, 'years').subtract(m, 'months').diff(b, 'days');
        let next = b.clone().year(now.year()); if (!next.isAfter(now) && !next.isSame(now)) next.add(1, 'year');
        const left = next.diff(now, 'days');
        return box('🎂 UMAR', [`📅 Paidaish: ${b.format('D MMMM YYYY, dddd')}`, `🎈 Umar: *${y} saal, ${m} mahine, ${d} din*`, `📆 Kul din: *${fmt(now.diff(b, 'days'), 0)}*`, left === 0 ? '🎉 *Aaj aap ki salgirah hai! Mubarak!*' : `🎁 Agli salgirah mein: *${left} din*`]);
    });

def('datediff', { alias: ['daysbetween', 'tareekhfarq'], desc: 'Do tareekhon ke beech farq: .datediff 2026-01-01 2026-12-31', category: 'tools', use: '.datediff <tareekh1> <tareekh2>', react: '📆' },
    (ctx) => {
        const a = parseDate(ctx.args[0]), b = parseDate(ctx.args[1]); if (!a || !b) usage(`❌ ${DATE_HINT}\nExample: .datediff 2026-01-01 2026-12-31`);
        const days = Math.abs(b.diff(a, 'days'));
        return box('📆 TAREEKH KA FARQ', [`📅 ${a.format('D MMM YYYY')}  →  ${b.format('D MMM YYYY')}`, `🔢 Kul din: *${fmt(days, 0)}*`, `🗓️ Hafte: *${Math.floor(days / 7)}* (+${days % 7} din)`, `🌙 Taqreeban mahine: *${(days / 30.44).toFixed(1)}*`]);
    });

def('daysuntil', { alias: ['dinbaqi', 'countdowndate', 'daysleft'], desc: 'Kisi tareekh mein kitne din baqi: .daysuntil 2026-12-31', category: 'tools', use: '.daysuntil <YYYY-MM-DD>', react: '⏳' },
    (ctx) => {
        const t = parseDate(ctx.args[0]); if (!t) usage(`❌ ${DATE_HINT}\nExample: .daysuntil 2026-12-31`);
        const today = moment.tz('Asia/Karachi').format('YYYY-MM-DD'); const d = t.diff(parseDate(today), 'days');
        return d === 0 ? '🎉 *Wo din aaj hi hai!*' : d > 0 ? `⏳ ${t.format('D MMMM YYYY')} mein *${fmt(d, 0)} din* baqi hain (${Math.floor(d / 7)} hafte).` : `⌛ ${t.format('D MMMM YYYY')} ko *${fmt(-d, 0)} din* guzar chuke hain.`;
    });

def('dayofweek', { alias: ['konsadin', 'weekday', 'dinkon'], desc: 'Tareekh ka din: .dayofweek 2026-08-14', category: 'tools', use: '.dayofweek <YYYY-MM-DD>', react: '📅' },
    (ctx) => { const d = parseDate(ctx.args[0]); if (!d) usage(`❌ ${DATE_HINT}\nExample: .dayofweek 2026-08-14`); return `📅 ${d.format('D MMMM YYYY')} ko *${d.format('dddd')}* hai.`; });

def('weeknumber', { alias: ['haftanumber', 'weekno'], desc: 'Saal ka kaun sa hafta chal raha hai', category: 'tools', use: '.weeknumber', react: '🗓️' },
    () => { const n = moment.tz('Asia/Karachi'); return box('🗓️ AAJ', [`📅 ${n.format('dddd, D MMMM YYYY')}`, `🔢 Hafta number: *${n.isoWeek()}* / ${n.isoWeeksInYear()}`, `📆 Saal ka din: *${n.dayOfYear()}* / ${n.isLeapYear() ? 366 : 365}`, `⏳ Saal ke baqi din: *${(n.isLeapYear() ? 366 : 365) - n.dayOfYear()}*`]); });

def('isleapyear', { alias: ['leapyear', 'kabisa'], desc: 'Kya saal leap year hai? .isleapyear 2028', category: 'tools', use: '.isleapyear <saal>', react: '📅' },
    (ctx) => { const y = parseInt(ctx.args[0], 10) || new Date().getFullYear(); const l = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; return l ? `✅ *${y}* leap year hai (366 din).` : `❌ *${y}* leap year nahi hai (365 din).`; });

def('monthcal', { alias: ['calendar2', 'mahinacalendar', 'cal'], desc: 'Mahine ka calendar: .monthcal 2026 12', category: 'tools', use: '.monthcal [saal] [mahina]', react: '🗓️' },
    (ctx) => {
        const now = moment.tz('Asia/Karachi');
        const y = parseInt(ctx.args[0], 10) || now.year(), mo = parseInt(ctx.args[1], 10) || (ctx.args[0] && ctx.args[0].length > 2 ? 1 : now.month() + 1);
        if (mo < 1 || mo > 12 || y < 1900 || y > 2200) usage('❌ Example: .monthcal 2026 12');
        const first = moment.utc([y, mo - 1, 1]), days = first.daysInMonth(), start = first.day();
        let t = `   ${first.format('MMMM YYYY')}\nSu Mo Tu We Th Fr Sa\n` + '   '.repeat(start);
        for (let d = 1; d <= days; d++) { t += String(d).padStart(2, ' ') + ' '; if ((d + start) % 7 === 0) t += '\n'; }
        return '```' + t.trimEnd() + '```';
    });

const PK_DAYS = [['🕊️ Kashmir Day', 2, 5], ['🇵🇰 Pakistan Day', 3, 23], ['👷 Labour Day', 5, 1], ['🎆 Youm-e-Azadi (Independence Day)', 8, 14], ['📜 Iqbal Day', 11, 9], ['🌟 Quaid-e-Azam Day', 12, 25]];
def('pakdays', { alias: ['pkdays', 'qaumidin', 'pakholidays'], desc: 'Pakistan ke qaumi dino mein kitne din baqi', category: 'tools', use: '.pakdays', react: '🇵🇰' },
    () => {
        const today = parseDate(moment.tz('Asia/Karachi').format('YYYY-MM-DD'));
        const rows = PK_DAYS.map(([n, m, d]) => { let t = moment.utc([today.year(), m - 1, d]); if (t.isBefore(today)) t = t.add(1, 'year'); const left = t.diff(today, 'days'); return { n, t, left }; }).sort((a, b) => a.left - b.left)
            .map(r => `${r.n}\n    📅 ${r.t.format('D MMM YYYY')} — ${r.left === 0 ? '*Aaj!*' : `*${r.left} din baqi*`}`);
        return box('🇵🇰 QAUMI DIN', [...rows, '_Islami chuttiyan chand ke hisaab se badalti hain, wo yahan shamil nahi._']);
    });

// ── reminders (bot band/restart ho to khatam ho jati hain) ──
def('remindme', { alias: ['reminder', 'yaaddihani', 'remind'], desc: 'Yaad dihani: .remindme 10m chai banani hai', category: 'tools', use: '.remindme <10s/5m/2h> <baat>', react: '⏰' },
    (ctx, { conn, mek }) => {
        const m = String(ctx.args[0] || '').toLowerCase().match(/^(\d{1,4})(s|m|h)$/);
        const what = ctx.args.slice(1).join(' ').trim();
        if (!m || !what) usage('❌ Format: .remindme <waqt> <baat>\nWaqt: 30s, 10m, 2h\nExample: .remindme 10m chai banani hai');
        const ms = +m[1] * { s: 1000, m: 60000, h: 3600000 }[m[2]];
        if (ms < 5000 || ms > 24 * 3600000) usage('❌ Waqt 5 second se 24 ghante ke beech rakhein.');
        const t = setTimeout(() => { conn.sendMessage(ctx.from, { text: `⏰ *YAAD DIHANI*\n\n${what}`, mentions: [ctx.sender] }, { quoted: mek }).catch(() => { }); }, ms);
        if (t.unref) t.unref();
        return `✅ Theek hai! *${m[1]}${m[2]}* baad yaad dila dunga:\n📝 ${what}\n\n_Bot restart ho to reminder khatam ho jata hai._`;
    });

// ── business / money ──
def('profitcalc', { alias: ['munafa', 'profit', 'marginprofit'], desc: 'Munafa/nuqsan %: .profitcalc 800 1000 (lagat, bikri)', category: 'tools', use: '.profitcalc <lagat> <bikri qeemat>', react: '💼' },
    (ctx) => {
        const [cost, sell] = nums(ctx, 2, '.profitcalc 800 1000'); if (cost <= 0) usage('❌ Lagat positive likhein.');
        const p = sell - cost;
        return box(p >= 0 ? '💼 MUNAFA' : '💼 NUQSAN', [`🏷️ Lagat: *${fmt(cost)}*`, `💵 Bikri: *${fmt(sell)}*`, `${p >= 0 ? '📈 Munafa' : '📉 Nuqsan'}: *${fmt(Math.abs(p))}*`, `📊 Markup: *${fmt(Math.abs(p) / cost * 100)}%*`, `📊 Margin: *${fmt(sell ? Math.abs(p) / sell * 100 : 0)}%*`]);
    });
def('taxcalc', { alias: ['gst', 'salestax', 'taxlagao'], desc: 'Tax lagao/hatao: .taxcalc 1000 18  ya  .taxcalc 1180 18 remove', category: 'tools', use: '.taxcalc <rakam> <tax%> [remove]', react: '🧾' },
    (ctx) => {
        const [amt, rate] = nums(ctx, 2, '.taxcalc 1000 18');
        if (/remove|hatao|minus/i.test(ctx.args.join(' '))) { const base = amt / (1 + rate / 100); return box('🧾 TAX', [`💵 Total (tax samet): *${fmt(amt)}*`, `➖ Tax (${fmt(rate)}%): *${fmt(amt - base)}*`, `✅ Tax ke baghair: *${fmt(base)}*`]); }
        const tax = amt * rate / 100; return box('🧾 TAX', [`💵 Rakam: *${fmt(amt)}*`, `➕ Tax (${fmt(rate)}%): *${fmt(tax)}*`, `✅ Kul: *${fmt(amt + tax)}*`]);
    });
def('petrolcost', { alias: ['fuelcost', 'safarkharcha', 'tripcost'], desc: 'Safar ka petrol kharcha: .petrolcost 300 15 270 (km, km/litre, rate)', category: 'tools', use: '.petrolcost <km> <mileage km/L> <petrol rate/L>', react: '⛽' },
    (ctx) => { const [km, mil, rate] = nums(ctx, 3, '.petrolcost 300 15 270'); if (mil <= 0) usage('❌ Mileage positive likhein.'); const l = km / mil; return box('⛽ PETROL KHARCHA', [`🛣️ Faasla: *${fmt(km)} km*`, `⛽ Petrol lagega: *${fmt(l)} litre*`, `💰 Kul kharcha: *${fmt(l * rate)}*`, `🔁 Aana-jaana: *${fmt(l * rate * 2)}*`]); });
def('savegoal', { alias: ['bachat', 'savingplan', 'savingcalc'], desc: 'Bachat ka plan: .savegoal 100000 8000 (hadaf, mahana bachat)', category: 'tools', use: '.savegoal <hadaf> <mahana bachat>', react: '🐖' },
    (ctx) => { const [goal, per] = nums(ctx, 2, '.savegoal 100000 8000'); if (per <= 0) usage('❌ Mahana bachat positive likhein.'); const m = Math.ceil(goal / per); return box('🐖 BACHAT PLAN', [`🎯 Hadaf: *${fmt(goal)}*`, `💵 Mahana bachat: *${fmt(per)}*`, `⏳ Lagenge: *${m} mahine* (${(m / 12).toFixed(1)} saal)`]); });
def('downloadtime', { alias: ['dltime', 'internetspeedtime'], desc: 'Download mein kitna waqt: .downloadtime 700 5 (MB, Mbps)', category: 'tools', use: '.downloadtime <size MB> <speed Mbps>', react: '📥' },
    (ctx) => { const [mb, mbps] = nums(ctx, 2, '.downloadtime 700 5'); if (mbps <= 0) usage('❌ Speed positive likhein.'); const s = mb * 8 / mbps, mm = Math.floor(s / 60); return `📥 *${fmt(mb)} MB* ko *${fmt(mbps)} Mbps* par download hone mein:\n⏳ *${mm ? mm + ' min ' : ''}${Math.round(s % 60)} sec*`; });

// ── AD CREATORS ke liye (video / script) ──
const gcd = (a, b) => b ? gcd(b, a % b) : a;
def('aspectratio', { alias: ['ratiocalc', 'videoratio'], desc: 'Aspect ratio: .aspectratio 1920 1080', category: 'tools', use: '.aspectratio <chorai> <lambai>', react: '📐' },
    (ctx) => { const [w, h] = nums(ctx, 2, '.aspectratio 1920 1080'); if (!Number.isInteger(w) || !Number.isInteger(h) || w < 1 || h < 1) usage('❌ Do poore number likhein.'); const g = gcd(w, h); return box('📐 ASPECT RATIO', [`📏 ${w} × ${h}`, `🔹 Ratio: *${w / g}:${h / g}*`, `🔹 Decimal: *${(w / h).toFixed(3)}*`, w > h ? '🖥️ Landscape (YouTube)' : w < h ? '📱 Portrait (Reels/TikTok/Shorts)' : '⬛ Square']); });
def('scaledim', { alias: ['resizecalc', 'resizeratio'], desc: 'Naya size nikalo: .scaledim 1920 1080 1280 (nayi chorai)', category: 'tools', use: '.scaledim <chorai> <lambai> <nayi chorai>', react: '📐' },
    (ctx) => { const [w, h, nw] = nums(ctx, 3, '.scaledim 1920 1080 1280'); if (w <= 0 || h <= 0 || nw <= 0) usage('❌ Positive numbers likhein.'); return `📐 ${w}×${h}  →  *${Math.round(nw)} × ${Math.round(nw * h / w)}*`; });
def('videosize', { alias: ['vidsize', 'filesizecalc'], desc: 'Video ki file size: .videosize 8 60 (Mbps, seconds)', category: 'tools', use: '.videosize <bitrate Mbps> <seconds>', react: '🎞️' },
    (ctx) => { const [mbps, sec] = nums(ctx, 2, '.videosize 8 60'); const mb = mbps * sec / 8; return `🎞️ *${fmt(mbps)} Mbps* par *${fmt(sec, 0)} sec* ki video taqreeban *${fmt(mb)} MB* hogi.${mb > 16 ? '\n⚠️ WhatsApp par video 16 MB se bari ho to quality kam ho jati hai.' : ''}`; });
def('framecalc', { alias: ['fpscalc', 'framecount'], desc: 'Frames nikalo: .framecalc 30 15 (fps, seconds)', category: 'tools', use: '.framecalc <fps> <seconds>', react: '🎬' },
    (ctx) => { const [fps, sec] = nums(ctx, 2, '.framecalc 30 15'); return `🎬 *${fmt(fps, 0)} fps* × *${fmt(sec, 0)} sec* = *${fmt(fps * sec, 0)} frames*`; });
def('timecode', { alias: ['secs2time', 'hhmmss', 'secondstotime'], desc: 'Seconds ↔ mm:ss: .timecode 135  ya  .timecode 2:15', category: 'tools', use: '.timecode <seconds ya mm:ss>', react: '⏱️' },
    (ctx) => {
        const t = (ctx.args[0] || '').trim(); if (!t) usage('❌ Example: .timecode 135  ya  .timecode 2:15');
        if (t.includes(':')) { const p = t.split(':').map(Number); if (p.some(Number.isNaN) || p.length > 3) usage('❌ Format: mm:ss ya hh:mm:ss'); const s = p.reduce((a, b) => a * 60 + b, 0); return `⏱️ ${t} = *${s} seconds*`; }
        const s = Math.floor(num(t)); if (Number.isNaN(s) || s < 0) usage('❌ Sahi number likhein.');
        const hh = Math.floor(s / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60;
        return `⏱️ ${s} seconds = *${hh ? hh + ':' + String(mm).padStart(2, '0') : mm}:${String(ss).padStart(2, '0')}*`;
    });
def('voiceduration', { alias: ['scriptlength', 'scripttime', 'voiceoverlen'], desc: 'Script bolne mein kitne second: reply ya .voiceduration <script>', category: 'tools', use: '.voiceduration <script>', react: '🎙️' },
    (ctx) => {
        if (!ctx.input) usage('❌ Script likhein ya kisi script par reply karein.');
        const words = ctx.input.split(/\s+/).filter(Boolean).length;
        const at = (wpm) => { const s = Math.round(words / wpm * 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} (${s}s)`; };
        return box('🎙️ SCRIPT KA WAQT', [`📝 Lafz: *${words}*`, `🐢 Aahista (130 wpm): *${at(130)}*`, `🙂 Normal (160 wpm): *${at(160)}*`, `⚡ Tez (190 wpm): *${at(190)}*`, '', '_Ek 8 second ke clip mein taqreeban 18-21 lafz aate hain._']);
    });
def('hooklen', { alias: ['clipsplit', 'splitscript'], desc: 'Script ko clips mein todo: .hooklen 8 <script> (har clip ke seconds)', category: 'tools', use: '.hooklen <seconds> <script>', react: '✂️' },
    (ctx) => {
        const sec = parseInt(ctx.args[0], 10); const text = ctx.args.slice(1).join(' ').trim();
        if (!sec || sec < 3 || sec > 20 || !text) usage('❌ Pehle har clip ke seconds (3-20), phir script.\nExample: .hooklen 8 Aap ka script yahan...');
        const per = Math.max(4, Math.round(sec * 2.6)), w = text.split(/\s+/), parts = [];
        for (let i = 0; i < w.length; i += per) parts.push(w.slice(i, i + per).join(' '));
        return box(`✂️ ${parts.length} CLIPS (${sec}s each)`, parts.map((p, i) => `*Clip ${i + 1}* (${p.split(/\s+/).length} lafz)\n${p}`));
    });
