// ============================================
// 🧮 MATH & CONVERT PACK — hisaab kitaab aur unit badalna (sab offline)
// ============================================
const { def, usage, num, fmt, box } = require('../lib/p29-pack');

const nums = (ctx, min, ex) => {
    const v = ctx.args.map(num).filter(n => !Number.isNaN(n));
    if (v.length < min) usage(`❌ ${min === 1 ? 'Ek number' : min + ' number'} likhein.\nExample: ${ex}`);
    return v;
};
const one = (ctx, ex) => nums(ctx, 1, ex)[0];

// ── unit converters (table-driven) ──
function conv(name, alias, desc, ex, unitFrom, unitTo, fn, d = 4) {
    def(name, { alias, desc, category: 'convert', use: `.${name} <number>`, react: '🔄' }, (ctx) => {
        const x = one(ctx, `.${name} ${ex}`);
        return `🔄 *${fmt(x, d)} ${unitFrom}*  =  *${fmt(fn(x), d)} ${unitTo}*`;
    });
}
conv('c2f', ['celsius2fahrenheit', 'ctof'], 'Celsius se Fahrenheit', '37', '°C', '°F', x => x * 9 / 5 + 32);
conv('f2c', ['fahrenheit2celsius', 'ftoc'], 'Fahrenheit se Celsius', '98.6', '°F', '°C', x => (x - 32) * 5 / 9);
conv('c2k', ['celsius2kelvin', 'ctok'], 'Celsius se Kelvin', '25', '°C', 'K', x => x + 273.15);
conv('km2mi', ['kmtomiles', 'km2miles'], 'Kilometer se Miles', '10', 'km', 'miles', x => x * 0.621371);
conv('mi2km', ['milestokm', 'miles2km'], 'Miles se Kilometer', '10', 'miles', 'km', x => x * 1.609344);
conv('kg2lb', ['kgtopounds', 'kg2pounds'], 'Kilogram se Pounds', '70', 'kg', 'lb', x => x * 2.204623);
conv('lb2kg', ['poundstokg', 'pounds2kg'], 'Pounds se Kilogram', '150', 'lb', 'kg', x => x * 0.453592);
conv('cm2in', ['cmtoinch', 'cm2inch'], 'Centimeter se Inch', '170', 'cm', 'in', x => x / 2.54);
conv('in2cm', ['inchtocm', 'inch2cm'], 'Inch se Centimeter', '5.5', 'in', 'cm', x => x * 2.54);
conv('m2ft', ['metertofeet', 'm2feet'], 'Meter se Feet', '100', 'm', 'ft', x => x * 3.280840);
conv('ft2m', ['feettometer', 'feet2m'], 'Feet se Meter', '6', 'ft', 'm', x => x * 0.3048);
conv('l2gal', ['litertogallon', 'liter2gallon'], 'Litre se Gallon (US)', '10', 'L', 'gal', x => x * 0.264172);
conv('gal2l', ['gallontoliter', 'gallon2liter'], 'Gallon (US) se Litre', '5', 'gal', 'L', x => x * 3.785412);
conv('kmh2mph', ['kmhtomph'], 'km/h se mph', '100', 'km/h', 'mph', x => x * 0.621371);
conv('mph2kmh', ['mphtokmh'], 'mph se km/h', '60', 'mph', 'km/h', x => x * 1.609344);
conv('tola2gram', ['tolatogram', 'tola2g'], 'Tola se Gram (1 tola = 11.664 g)', '2', 'tola', 'gram', x => x * 11.664);
conv('gram2tola', ['gramtotola', 'g2tola'], 'Gram se Tola', '50', 'gram', 'tola', x => x / 11.664);
conv('marla2sqft', ['marlatosqft', 'marla2ft'], 'Marla se Square Feet (1 marla = 272.25 sqft)', '5', 'marla', 'sqft', x => x * 272.25);
conv('sqft2marla', ['sqfttomarla', 'ft2marla'], 'Square Feet se Marla', '1000', 'sqft', 'marla', x => x / 272.25);
conv('kanal2marla', ['kanaltomarla'], 'Kanal se Marla (1 kanal = 20 marla)', '2', 'kanal', 'marla', x => x * 20);
conv('mb2gb', ['mbtogb'], 'MB se GB', '2048', 'MB', 'GB', x => x / 1024);
conv('gb2mb', ['gbtomb'], 'GB se MB', '2', 'GB', 'MB', x => x * 1024);

// ── number bases ──
def('dec2bin', { alias: ['decimal2binary', 'd2b'], desc: 'Decimal se Binary', category: 'convert', use: '.dec2bin <number>', react: '🔢' },
    (ctx) => { const x = one(ctx, '.dec2bin 25'); if (!Number.isInteger(x) || x < 0) usage('❌ Positive poora number likhein.'); return `🔢 ${x} = *${x.toString(2)}* (binary)`; });
def('bin2dec', { alias: ['binary2decimal', 'b2d'], desc: 'Binary se Decimal', category: 'convert', use: '.bin2dec <binary>', react: '🔢' },
    (ctx) => { const t = (ctx.args[0] || '').trim(); if (!/^[01]+$/.test(t)) usage('❌ Sirf 0 aur 1 likhein.\nExample: .bin2dec 11001'); return `🔢 ${t} (binary) = *${parseInt(t, 2)}*`; });
def('dec2hex', { alias: ['decimal2hex', 'd2h'], desc: 'Decimal se Hex', category: 'convert', use: '.dec2hex <number>', react: '🔢' },
    (ctx) => { const x = one(ctx, '.dec2hex 255'); if (!Number.isInteger(x) || x < 0) usage('❌ Positive poora number likhein.'); return `🔢 ${x} = *${x.toString(16).toUpperCase()}* (hex)`; });
def('hex2dec', { alias: ['hexadecimal2decimal', 'h2d'], desc: 'Hex se Decimal', category: 'convert', use: '.hex2dec <hex>', react: '🔢' },
    (ctx) => { const t = (ctx.args[0] || '').replace(/^0x/i, ''); if (!/^[0-9a-f]+$/i.test(t)) usage('❌ Sahi hex likhein.\nExample: .hex2dec FF'); return `🔢 ${t.toUpperCase()} (hex) = *${parseInt(t, 16)}*`; });

// ── roman numerals / number to words ──
const ROMAN = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
def('toroman', { alias: ['roman', 'int2roman'], desc: 'Number ko Roman numeral mein (1-3999)', category: 'convert', use: '.toroman <number>', react: '🏛️' },
    (ctx) => { let x = one(ctx, '.toroman 2026'); if (!Number.isInteger(x) || x < 1 || x > 3999) usage('❌ 1 se 3999 ke beech poora number likhein.'); const orig = x; let r = ''; for (const [v, s] of ROMAN) while (x >= v) { r += s; x -= v; } return `🏛️ ${orig} = *${r}*`; });
def('fromroman', { alias: ['unroman', 'roman2int'], desc: 'Roman numeral ko number mein', category: 'convert', use: '.fromroman <XIV>', react: '🏛️' },
    (ctx) => {
        const t = (ctx.args[0] || '').toUpperCase();
        if (!/^[MDCLXVI]+$/.test(t)) usage('❌ Sahi Roman numeral likhein.\nExample: .fromroman MMXXVI');
        const val = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
        let total = 0; for (let i = 0; i < t.length; i++) { const v = val[t[i]], n = val[t[i + 1]] || 0; total += v < n ? -v : v; }
        return `🏛️ ${t} = *${total}*`;
    });

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
function words(n) {
    if (n < 20) return ONES[n];
    if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
    if (n < 1000) return ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' and ' + words(n % 100) : '');
    for (const [v, s] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']]) {
        if (n >= v) return words(Math.floor(n / v)) + ' ' + s + (n % v ? ' ' + words(n % v) : '');
    }
}
def('numwords', { alias: ['number2words', 'numtoword', 'spellnumber'], desc: 'Number ko English lafzon mein', category: 'convert', use: '.numwords <number>', react: '🔤' },
    (ctx) => { const x = one(ctx, '.numwords 12345'); if (!Number.isInteger(x) || x < 0 || x > 999999999999999) usage('❌ 0 se 999 trillion tak poora number likhein.'); return `🔤 ${fmt(x, 0)} = *${words(x)}*`; });

// ── math ──
def('percentof', { alias: ['pctof', 'percentage'], desc: 'X ka Y% kitna hota hai: .percentof 20 500', category: 'tools', use: '.percentof <percent> <number>', react: '➗' },
    (ctx) => { const [p, n] = nums(ctx, 2, '.percentof 20 500'); return `➗ *${fmt(n)}* ka *${fmt(p)}%* = *${fmt(n * p / 100)}*`; });
def('whatpercent', { alias: ['pctwhat', 'kitnapercent'], desc: 'A, B ka kitna % hai: .whatpercent 25 200', category: 'tools', use: '.whatpercent <a> <b>', react: '➗' },
    (ctx) => { const [a, b] = nums(ctx, 2, '.whatpercent 25 200'); if (b === 0) usage('❌ Doosra number 0 nahi ho sakta.'); return `➗ *${fmt(a)}* , *${fmt(b)}* ka *${fmt(a / b * 100)}%* hai`; });
def('percentchange', { alias: ['pctchange', 'increasedecrease'], desc: 'Pehle se ab tak kitna % farq: .percentchange 80 100', category: 'tools', use: '.percentchange <purana> <naya>', react: '📈' },
    (ctx) => { const [a, b] = nums(ctx, 2, '.percentchange 80 100'); if (a === 0) usage('❌ Purana number 0 nahi ho sakta.'); const p = (b - a) / Math.abs(a) * 100; return `${p >= 0 ? '📈 Izafa' : '📉 Kami'}: *${fmt(Math.abs(p))}%*\n(${fmt(a)} → ${fmt(b)})`; });
def('discount', { alias: ['sale', 'offcalc'], desc: 'Discount hisaab: .discount 5000 20', category: 'tools', use: '.discount <qeemat> <percent>', react: '🏷️' },
    (ctx) => { const [price, p] = nums(ctx, 2, '.discount 5000 20'); const off = price * p / 100; return box('🏷️ DISCOUNT', [`💰 Asal qeemat: *${fmt(price)}*`, `✂️ Discount (${fmt(p)}%): *${fmt(off)}*`, `✅ Ab dena hai: *${fmt(price - off)}*`]); });
def('tipcalc', { alias: ['tip', 'billsplit'], desc: 'Tip aur bill taqseem: .tipcalc 3000 10 4', category: 'tools', use: '.tipcalc <bill> <tip%> [log]', react: '🧾' },
    (ctx) => { const v = nums(ctx, 2, '.tipcalc 3000 10 4'); const [bill, t] = v; const people = Math.max(1, Math.floor(v[2] || 1)); const tip = bill * t / 100; const total = bill + tip; return box('🧾 BILL', [`💵 Bill: *${fmt(bill)}*`, `🙏 Tip (${fmt(t)}%): *${fmt(tip)}*`, `💰 Kul: *${fmt(total)}*`, `👥 ${people} log: har ek *${fmt(total / people)}*`]); });
def('emicalc', { alias: ['loanemi', 'emi'], desc: 'Qist (EMI): .emicalc 500000 15 24 (rakam, saalana %, mahine)', category: 'tools', use: '.emicalc <rakam> <saalana %> <mahine>', react: '🏦' },
    (ctx) => {
        const [P, rate, n] = nums(ctx, 3, '.emicalc 500000 15 24');
        if (P <= 0 || n <= 0 || rate < 0) usage('❌ Sahi numbers likhein.');
        const r = rate / 12 / 100;
        const emi = r === 0 ? P / n : P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
        return box('🏦 QIST', [`💰 Rakam: *${fmt(P, 0)}*`, `📊 Saalana: *${fmt(rate)}%*  •  ⏳ *${fmt(n, 0)}* mahine`, `📅 Mahana qist: *${fmt(emi)}*`, `💸 Kul wapsi: *${fmt(emi * n)}*`, `➕ Sood: *${fmt(emi * n - P)}*`]);
    });
def('simpleinterest', { alias: ['si', 'soodsada'], desc: 'Sada sood: .simpleinterest 10000 12 3 (rakam, %, saal)', category: 'tools', use: '.simpleinterest <rakam> <%> <saal>', react: '💹' },
    (ctx) => { const [P, r, t] = nums(ctx, 3, '.simpleinterest 10000 12 3'); const i = P * r * t / 100; return box('💹 SADA SOOD', [`💰 Rakam: *${fmt(P)}*`, `➕ Sood: *${fmt(i)}*`, `✅ Kul: *${fmt(P + i)}*`]); });
def('compoundinterest', { alias: ['ci', 'soodmurakkab'], desc: 'Murakkab sood: .compoundinterest 10000 12 3', category: 'tools', use: '.compoundinterest <rakam> <%> <saal>', react: '💹' },
    (ctx) => { const [P, r, t] = nums(ctx, 3, '.compoundinterest 10000 12 3'); const A = P * Math.pow(1 + r / 100, t); return box('💹 MURAKKAB SOOD', [`💰 Rakam: *${fmt(P)}*`, `➕ Sood: *${fmt(A - P)}*`, `✅ Kul: *${fmt(A)}*`]); });
def('bmicalc', { alias: ['bmi', 'bodymass'], desc: 'BMI: .bmicalc 70 175 (kg, cm)', category: 'tools', use: '.bmicalc <wazan kg> <qad cm>', react: '⚖️' },
    (ctx) => {
        const [kg, cm] = nums(ctx, 2, '.bmicalc 70 175');
        if (kg <= 0 || cm < 50 || cm > 260) usage('❌ Wazan kg mein aur qad cm mein likhein.\nExample: .bmicalc 70 175');
        const b = kg / Math.pow(cm / 100, 2);
        const cat = b < 18.5 ? '🔵 Kam wazan' : b < 25 ? '🟢 Normal' : b < 30 ? '🟠 Zyada wazan' : '🔴 Mota-pa';
        return box('⚖️ BMI', [`📊 BMI: *${b.toFixed(1)}*`, `🏷️ ${cat}`, '_Ye sirf andaza hai, sehat ke liye doctor se mashwara karein._']);
    });
def('zakatcalc', { alias: ['zakat', 'zakaat'], desc: 'Zakat (2.5%): .zakatcalc 800000', category: 'tools', use: '.zakatcalc <qabil-e-zakat rakam>', react: '🕌' },
    (ctx) => { const x = one(ctx, '.zakatcalc 800000'); return box('🕌 ZAKAT', [`💰 Rakam: *${fmt(x)}*`, `✅ Zakat (2.5%): *${fmt(x * 0.025)}*`, '_Zakat tabhi farz hai jab rakam nisab se zyada ho aur 1 saal guzar jaye. Nisab ke liye apne aalim se pooch lein._']); });
def('avgcalc', { alias: ['average', 'mean'], desc: 'Average: .avgcalc 10 20 30', category: 'tools', use: '.avgcalc <numbers>', react: '➗' },
    (ctx) => { const v = nums(ctx, 1, '.avgcalc 10 20 30'); const s = v.reduce((a, b) => a + b, 0); return box('➗ AVERAGE', [`🔢 Numbers: ${v.length}`, `➕ Jama: *${fmt(s)}*`, `📊 Average: *${fmt(s / v.length)}*`, `⬇️ Sab se chhota: *${fmt(Math.min(...v))}*`, `⬆️ Sab se bara: *${fmt(Math.max(...v))}*`]); });
def('mediancalc', { alias: ['median', 'darmiyani'], desc: 'Median aur mode: .mediancalc 3 1 4 1 5', category: 'tools', use: '.mediancalc <numbers>', react: '➗' },
    (ctx) => {
        const v = nums(ctx, 1, '.mediancalc 3 1 4 1 5').sort((a, b) => a - b);
        const mid = Math.floor(v.length / 2), med = v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
        const cnt = {}; v.forEach(x => cnt[x] = (cnt[x] || 0) + 1); const mx = Math.max(...Object.values(cnt));
        const modes = Object.keys(cnt).filter(k => cnt[k] === mx);
        return box('📊 MEDIAN / MODE', [`🔢 Tarteeb: ${v.join(', ')}`, `🎯 Median: *${fmt(med)}*`, `🔁 Mode: *${mx === 1 ? 'koi nahi' : modes.join(', ')}*`]);
    });
def('sqrtcalc', { alias: ['squareroot', 'jazr'], desc: 'Square root aur square', category: 'tools', use: '.sqrtcalc <number>', react: '√' },
    (ctx) => { const x = one(ctx, '.sqrtcalc 144'); if (x < 0) usage('❌ Negative number ka square root nahi hota.'); return box('√ SQUARE ROOT', [`√${fmt(x)} = *${fmt(Math.sqrt(x), 6)}*`, `${fmt(x)}² = *${fmt(x * x, 6)}*`, `${fmt(x)}³ = *${fmt(x ** 3, 6)}*`]); });
def('powercalc', { alias: ['power', 'expo'], desc: 'Power: .powercalc 2 10 = 1024', category: 'tools', use: '.powercalc <base> <power>', react: '⚡' },
    (ctx) => { const [b, p] = nums(ctx, 2, '.powercalc 2 10'); const r = Math.pow(b, p); if (!Number.isFinite(r)) usage('❌ Jawab bohat bara hai.'); return `⚡ ${fmt(b)} ^ ${fmt(p)} = *${fmt(r, 8)}*`; });
def('factorial', { alias: ['fact_of', 'factorialcalc'], desc: 'Factorial: .factorial 10', category: 'tools', use: '.factorial <number 0-170>', react: '❗' },
    (ctx) => { const n = one(ctx, '.factorial 10'); if (!Number.isInteger(n) || n < 0 || n > 170) usage('❌ 0 se 170 tak poora number likhein.'); let r = 1n; for (let i = 2n; i <= BigInt(n); i++) r *= i; const s = r.toString(); return `❗ ${n}! = *${s.length > 60 ? s.slice(0, 20) + '... (' + s.length + ' digits)' : s}*`; });
def('primecheck', { alias: ['isprime', 'tak'], desc: 'Kya number prime hai?', category: 'tools', use: '.primecheck <number>', react: '🔍' },
    (ctx) => {
        const n = one(ctx, '.primecheck 97');
        if (!Number.isInteger(n) || n < 2 || n > 1e12) usage('❌ 2 se 1,000,000,000,000 ke beech poora number likhein.');
        for (let i = 2; i * i <= n; i++) if (n % i === 0) return `❌ *${fmt(n, 0)}* prime nahi hai (${i} se divide hota hai).`;
        return `✅ *${fmt(n, 0)}* prime number hai!`;
    });
def('primefactors', { alias: ['factorize', 'factors'], desc: 'Prime factors: .primefactors 360', category: 'tools', use: '.primefactors <number>', react: '🧩' },
    (ctx) => {
        let n = one(ctx, '.primefactors 360');
        if (!Number.isInteger(n) || n < 2 || n > 1e12) usage('❌ 2 se 1,000,000,000,000 ke beech poora number likhein.');
        const orig = n, f = []; for (let i = 2; i * i <= n; i++) while (n % i === 0) { f.push(i); n /= i; } if (n > 1) f.push(n);
        return `🧩 ${fmt(orig, 0)} = *${f.join(' × ')}*`;
    });
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
def('gcdlcm', { alias: ['hcflcm', 'gcd', 'lcm'], desc: 'HCF (GCD) aur LCM: .gcdlcm 12 18', category: 'tools', use: '.gcdlcm <a> <b>', react: '🧩' },
    (ctx) => { const [a, b] = nums(ctx, 2, '.gcdlcm 12 18'); if (!Number.isInteger(a) || !Number.isInteger(b) || !a || !b) usage('❌ Do poore (non-zero) number likhein.'); const g = gcd(a, b); return box('🧩 HCF / LCM', [`🔹 HCF (GCD): *${g}*`, `🔸 LCM: *${Math.abs(a * b) / g}*`]); });
def('fibonacci', { alias: ['fib', 'fibseries'], desc: 'Fibonacci series: .fibonacci 10', category: 'tools', use: '.fibonacci <kitne (1-80)>', react: '🌀' },
    (ctx) => { const n = one(ctx, '.fibonacci 10'); if (!Number.isInteger(n) || n < 1 || n > 80) usage('❌ 1 se 80 tak poora number likhein.'); const s = [0, 1]; while (s.length < n) s.push(s[s.length - 1] + s[s.length - 2]); return `🌀 *Fibonacci (${n})*\n${s.slice(0, n).join(', ')}`; });
def('quadratic', { alias: ['quad', 'solvequad'], desc: 'ax²+bx+c=0 hal karo: .quadratic 1 -3 2', category: 'tools', use: '.quadratic <a> <b> <c>', react: '📐' },
    (ctx) => {
        const [a, b, c] = nums(ctx, 3, '.quadratic 1 -3 2');
        if (a === 0) usage('❌ "a" zero nahi ho sakta.');
        const d = b * b - 4 * a * c;
        if (d < 0) return `📐 Discriminant = ${fmt(d)}\n❌ Haqeeqi jawab nahi hain (complex roots).`;
        const x1 = (-b + Math.sqrt(d)) / (2 * a), x2 = (-b - Math.sqrt(d)) / (2 * a);
        return box('📐 QUADRATIC', [`Discriminant: ${fmt(d)}`, `x₁ = *${fmt(x1, 6)}*`, `x₂ = *${fmt(x2, 6)}*`]);
    });
def('circlecalc', { alias: ['circlearea', 'dairah'], desc: 'Dairay ka raqba aur gherav: .circlecalc 7 (radius)', category: 'tools', use: '.circlecalc <radius>', react: '⭕' },
    (ctx) => { const r = one(ctx, '.circlecalc 7'); if (r <= 0) usage('❌ Radius positive likhein.'); return box('⭕ DAIRAH', [`📏 Radius: ${fmt(r)}`, `🟦 Raqba: *${fmt(Math.PI * r * r, 4)}*`, `🔄 Gherav: *${fmt(2 * Math.PI * r, 4)}*`, `↔️ Qutar: *${fmt(2 * r)}*`]); });
def('triarea', { alias: ['trianglearea', 'tikon'], desc: "Tikon ka raqba (teeno side se): .triarea 3 4 5", category: 'tools', use: '.triarea <a> <b> <c>', react: '🔺' },
    (ctx) => {
        const [a, b, c] = nums(ctx, 3, '.triarea 3 4 5');
        if (a <= 0 || b <= 0 || c <= 0 || a + b <= c || a + c <= b || b + c <= a) usage('❌ In teen side se tikon nahi ban sakta.');
        const s = (a + b + c) / 2;
        return box('🔺 TIKON', [`🟦 Raqba: *${fmt(Math.sqrt(s * (s - a) * (s - b) * (s - c)), 4)}*`, `🔄 Gherav: *${fmt(a + b + c)}*`]);
    });
def('rectcalc', { alias: ['rectarea', 'mustatil'], desc: 'Mustatil: .rectcalc 10 5 (lambai, chorai)', category: 'tools', use: '.rectcalc <lambai> <chorai>', react: '▭' },
    (ctx) => { const [l, w] = nums(ctx, 2, '.rectcalc 10 5'); return box('▭ MUSTATIL', [`🟦 Raqba: *${fmt(l * w)}*`, `🔄 Gherav: *${fmt(2 * (l + w))}*`, `↗️ Wattar: *${fmt(Math.hypot(l, w), 4)}*`]); });
def('randnum', { alias: ['randomnum', 'rnum'], desc: 'Random number: .randnum 1 100', category: 'tools', use: '.randnum [min] [max]', react: '🎲' },
    (ctx) => { let [a, b] = ctx.args.map(num).filter(n => !Number.isNaN(n)); if (a === undefined) { a = 1; b = 100; } else if (b === undefined) { b = a; a = 1; } if (a > b) [a, b] = [b, a]; return `🎲 Random number (${fmt(a, 0)}-${fmt(b, 0)}): *${Math.floor(Math.random() * (b - a + 1)) + Math.ceil(a)}*`; });
def('lengthconv', { alias: ['unitlen', 'lambaiconv'], desc: 'Lambai badlo: .lengthconv 5 km m', category: 'convert', use: '.lengthconv <number> <from> <to>  (mm cm m km in ft yd mi)', react: '📏' },
    (ctx) => {
        const T = { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 };
        const x = num(ctx.args[0]), f = (ctx.args[1] || '').toLowerCase(), t = (ctx.args[2] || '').toLowerCase();
        if (Number.isNaN(x) || !T[f] || !T[t]) usage('❌ Format: .lengthconv <number> <from> <to>\nUnits: mm cm m km in ft yd mi\nExample: .lengthconv 5 km mi');
        return `📏 *${fmt(x)} ${f}* = *${fmt(x * T[f] / T[t], 6)} ${t}*`;
    });
def('weightconv', { alias: ['unitweight', 'wazanconv'], desc: 'Wazan badlo: .weightconv 2 kg lb', category: 'convert', use: '.weightconv <number> <from> <to>  (mg g kg oz lb ton)', react: '⚖️' },
    (ctx) => {
        const T = { mg: 0.000001, g: 0.001, kg: 1, oz: 0.0283495, lb: 0.453592, ton: 1000 };
        const x = num(ctx.args[0]), f = (ctx.args[1] || '').toLowerCase(), t = (ctx.args[2] || '').toLowerCase();
        if (Number.isNaN(x) || !T[f] || !T[t]) usage('❌ Format: .weightconv <number> <from> <to>\nUnits: mg g kg oz lb ton\nExample: .weightconv 2 kg lb');
        return `⚖️ *${fmt(x)} ${f}* = *${fmt(x * T[f] / T[t], 6)} ${t}*`;
    });
