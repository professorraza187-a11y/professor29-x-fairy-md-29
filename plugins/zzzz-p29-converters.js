// ============================================
// 🔁 Unit converter pack: every pair of units in a group is its own command.
//   .km2mi 10     .c2f 36.6     .kg2lb 5     .mb2gb 2048 ...
// Loaded last (zzzz-) so it never overrides an existing command.
// ============================================
const { cmd, commands } = require('../arslan');

// unit: [aliasWord, factor to base unit]
const GROUPS = {
    length: { base: 'm', icon: '📏', units: { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344, nmi: 1852, mil: 0.0000254 } },
    mass: { base: 'g', icon: '⚖️', units: { mg: 0.001, g: 1, kg: 1000, ton: 1e6, oz: 28.3495231, lb: 453.59237, st: 6350.29318, qt: 100000 } },
    volume: { base: 'l', icon: '🧪', units: { ml: 0.001, l: 1, m3: 1000, tsp: 0.00492892, tbsp: 0.0147868, floz: 0.0295735, cup: 0.24, pt: 0.473176, qtus: 0.946353, gal: 3.78541 } },
    area: { base: 'm2', icon: '🗺️', units: { cm2: 0.0001, m2: 1, km2: 1e6, in2: 0.00064516, ft2: 0.09290304, yd2: 0.83612736, ac: 4046.8564224, ha: 10000, mi2: 2589988.110336 } },
    speed: { base: 'ms', icon: '🏎️', units: { ms: 1, kmh: 1 / 3.6, mph: 0.44704, kn: 0.514444, fts: 0.3048 } },
    time: { base: 's', icon: '⏱️', units: { ms_: 0.001, s: 1, min: 60, hr: 3600, day: 86400, wk: 604800, mo: 2629800, yr: 31557600 } },
    data: { base: 'b', icon: '💾', units: { bit: 1 / 8, byte: 1, kb: 1024, mb: 1048576, gb: 1073741824, tb: 1099511627776, pb: 1125899906842624 } },
    energy: { base: 'j', icon: '⚡', units: { j: 1, kj: 1000, cal: 4.184, kcal: 4184, wh: 3600, kwh: 3.6e6, btu: 1055.06 } },
    pressure: { base: 'pa', icon: '🌀', units: { pa: 1, kpa: 1000, bar: 100000, atm: 101325, psi: 6894.757, mmhg: 133.322 } },
    angle: { base: 'rad', icon: '📐', units: { deg: Math.PI / 180, rad: 1, grad: Math.PI / 200, turn: 2 * Math.PI } },
    power: { base: 'w', icon: '🔌', units: { w: 1, kw: 1000, mw: 1e6, hp: 745.7 } },
};

const TEMP = {
    c: { to: (v) => v, from: (v) => v },
    f: { to: (v) => (v - 32) * 5 / 9, from: (v) => v * 9 / 5 + 32 },
    k: { to: (v) => v - 273.15, from: (v) => v + 273.15 },
    r: { to: (v) => (v - 491.67) * 5 / 9, from: (v) => (v + 273.15) * 9 / 5 },
};

const taken = new Set();
for (const c of commands) {
    if (typeof c.pattern === 'string') taken.add(c.pattern.toLowerCase());
    for (const a of c.alias || []) taken.add(String(a).toLowerCase());
}

const fmt = (n) => {
    if (!isFinite(n)) return String(n);
    const a = Math.abs(n);
    if (a !== 0 && (a >= 1e12 || a < 1e-6)) return n.toExponential(6);
    return String(parseFloat(n.toPrecision(10)));
};
const clean = (u) => u.replace(/_$/, '');

function register(name, label, icon, convert) {
    if (taken.has(name)) return;
    taken.add(name);
    cmd({
        pattern: name,
        desc: `${icon} ${label} — .${name} <number>`,
        category: 'converter',
        react: icon,
        filename: __filename,
    }, async (conn, mek, m, { args, reply }) => {
        const raw = (args[0] || '').replace(',', '.');
        const v = Number(raw);
        if (raw === '' || Number.isNaN(v)) return reply(`${icon} Number likhein.\nExample: .${name} 10`);
        return reply(`${icon} *${label}*\n\n${fmt(v)} → *${fmt(convert(v))}*`);
    });
}

for (const [group, { icon, units }] of Object.entries(GROUPS)) {
    const names = Object.keys(units);
    for (const a of names) for (const b of names) {
        if (a === b) continue;
        const ua = clean(a), ub = clean(b);
        register(`${ua}2${ub}`, `${ua} to ${ub} (${group})`, icon, (v) => v * units[a] / units[b]);
    }
}
for (const a of Object.keys(TEMP)) for (const b of Object.keys(TEMP)) {
    if (a === b) continue;
    register(`${a}2${b}`, `${a.toUpperCase()} to ${b.toUpperCase()} (temperature)`, '🌡️', (v) => TEMP[b].from(TEMP[a].to(v)));
}
// number bases: .dec2bin 10, .bin2dec 1010 ...
const BASES = { bin: 2, oct: 8, dec: 10, hex: 16 };
for (const a of Object.keys(BASES)) for (const b of Object.keys(BASES)) {
    if (a === b) continue;
    const name = `${a}2${b}`;
    if (taken.has(name)) continue;
    taken.add(name);
    cmd({ pattern: name, desc: `🔢 ${a} to ${b} — .${name} <value>`, category: 'converter', react: '🔢', filename: __filename },
    async (conn, mek, m, { args, reply }) => {
        const s = (args[0] || '').trim();
        const n = parseInt(s, BASES[a]);
        if (!s || Number.isNaN(n)) return reply(`🔢 Sahi ${a} value likhein.\nExample: .${name} ${a === 'dec' ? '255' : a === 'hex' ? 'ff' : '101'}`);
        return reply(`🔢 *${a} → ${b}*\n\n${s} → *${n.toString(BASES[b]).toUpperCase()}*`);
    });
}

// ───────── live currency: .usd2pkr 100, .pkr2sar 5000 ... (open.er-api.com, cached 1h) ─────────
const axios = require('axios');
const CURRENCIES = ['usd', 'pkr', 'inr', 'eur', 'gbp', 'sar', 'aed', 'cad', 'aud', 'cny', 'jpy', 'try', 'qar', 'kwd', 'omr', 'bdt', 'myr', 'sgd', 'chf', 'egp'];
const rateCache = {};
async function rates(base) {
    const hit = rateCache[base];
    if (hit && Date.now() - hit.t < 3600e3) return hit.r;
    const { data } = await axios.get(`https://open.er-api.com/v6/latest/${base.toUpperCase()}`, { timeout: 15000 });
    if (!data || data.result !== 'success') throw new Error('rates unavailable');
    rateCache[base] = { t: Date.now(), r: data.rates };
    return data.rates;
}
for (const a of CURRENCIES) for (const b of CURRENCIES) {
    if (a === b) continue;
    const name = `${a}2${b}`;
    if (taken.has(name)) continue;
    taken.add(name);
    cmd({ pattern: name, desc: `💱 ${a.toUpperCase()} to ${b.toUpperCase()} (live) — .${name} <amount>`, category: 'converter', react: '💱', filename: __filename },
    async (conn, mek, m, { args, reply }) => {
        const raw = (args[0] || '1').replace(',', '.');
        const v = Number(raw);
        if (Number.isNaN(v)) return reply(`💱 Amount likhein.\nExample: .${name} 100`);
        try {
            const r = await rates(a);
            const rate = r[b.toUpperCase()];
            if (!rate) return reply('❌ Is currency ka rate nahi mila.');
            return reply(`💱 *${a.toUpperCase()} → ${b.toUpperCase()}*\n\n${fmt(v)} ${a.toUpperCase()} = *${fmt(v * rate)} ${b.toUpperCase()}*\n_1 ${a.toUpperCase()} = ${fmt(rate)} ${b.toUpperCase()}_`);
        } catch (e) {
            return reply(`❌ Rate nahi mil saka: ${e.message}`);
        }
    });
}
