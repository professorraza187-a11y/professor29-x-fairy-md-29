// ============================================
// 🎮 GAMES / FUN (naye)
//   .ttt @dost    — Tic Tac Toe dost ke saath (bina mention = bot ke saath)
//                   chal: 1 se 9 tak number bhejo · .ttt end = khatam
//   .hangman      — lafz bujho (ek ek harf bhejo) · .hangman end
//   .who <sawal>  — group me se kisi ko chun leta hai 😂
// ============================================
const { cmd } = require('../arslan');

const bare = (j) => String(j || '').split('@')[0].split(':')[0];
function isSame(ctxSender, ctxSenderNumber, player) {
    const p = bare(player);
    return p && (bare(ctxSender) === p || String(ctxSenderNumber || '') === p);
}

// ───────────────── TIC TAC TOE ─────────────────
const tttGames = new Map(); // chat -> game
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const NUM = ['1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣','9️⃣'];
const winner = (b) => { for (const [a, c, d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a]; return b.every(Boolean) ? 'draw' : null; };
const draw = (b) => [0, 3, 6].map(r => [0, 1, 2].map(c => b[r + c] === 'X' ? '❌' : b[r + c] === 'O' ? '⭕' : NUM[r + c]).join('')).join('\n');

function botMove(b) {
    const free = b.map((v, i) => v ? null : i).filter(i => i !== null);
    for (const mark of ['O', 'X']) {            // pehle jeeto, phir rokho
        for (const i of free) { const t = [...b]; t[i] = mark; if (winner(t) === mark) return i; }
    }
    if (!b[4]) return 4;
    const corners = [0, 2, 6, 8].filter(i => !b[i]);
    if (corners.length) return corners[Math.floor(Math.random() * corners.length)];
    return free[Math.floor(Math.random() * free.length)];
}

function tttStatus(g) {
    const turnId = g.turn === 'X' ? g.x : g.o;
    return `🎮 *TIC TAC TOE*\n❌ @${bare(g.x)}  vs  ⭕ ${g.o === 'BOT' ? '🤖 Bot' : '@' + bare(g.o)}\n\n${draw(g.board)}\n\n` +
        `👉 Bari: ${g.turn === 'X' ? '❌' : '⭕'} ${turnId === 'BOT' ? '🤖' : '@' + bare(turnId)}\n_1-9 number bhejo · .ttt end_`;
}
const tttMentions = (g) => [g.x, g.o].filter(j => j && j !== 'BOT');

cmd({
    pattern: 'ttt',
    alias: ['tictactoe', 'xo', 'zerokata'],
    desc: 'Tic Tac Toe: .ttt @dost (ya bot ke saath)',
    category: 'games',
    react: '🎮',
    filename: __filename
}, async (conn, mek, m, { from, args, sender, mentionedJid, quoted, reply }) => {
    if (String(args[0] || '').toLowerCase() === 'end') {
        if (!tttGames.has(from)) return reply('❌ Koi game nahi chal rahi.');
        tttGames.delete(from);
        return reply('🛑 Tic Tac Toe khatam.');
    }
    if (tttGames.has(from)) {
        const g = tttGames.get(from);
        return conn.sendMessage(from, { text: '⚠️ Game pehle se chal rahi hai!\n\n' + tttStatus(g), mentions: tttMentions(g) }, { quoted: mek });
    }
    const opponent = (mentionedJid && mentionedJid[0]) || (quoted && quoted.sender) || 'BOT';
    if (opponent !== 'BOT' && bare(opponent) === bare(sender)) return reply('😂 Apne aap se nahi khel sakte! Kisi dost ko mention karo.');
    const g = { x: sender, o: opponent, board: Array(9).fill(null), turn: 'X', at: Date.now() };
    tttGames.set(from, g);
    conn.sendMessage(from, { text: tttStatus(g), mentions: tttMentions(g) }, { quoted: mek });
});

cmd({ pattern: 'ttt_move_hook', on: 'body', dontAddCommandList: true, filename: __filename },
async (conn, mek, m, { from, body, sender, senderNumber, isCmd }) => {
    const g = tttGames.get(from);
    if (!g || isCmd) return;
    const t = String(body || '').trim();
    if (!/^[1-9]$/.test(t)) return;
    if (Date.now() - g.at > 10 * 60 * 1000) { tttGames.delete(from); return; } // 10 min koi chal nahi = khatam
    const turnId = g.turn === 'X' ? g.x : g.o;
    if (turnId === 'BOT' || !isSame(sender, senderNumber, turnId)) return;
    const i = Number(t) - 1;
    if (g.board[i]) return conn.sendMessage(from, { text: '❌ Ye khana bhara hua hai, koi aur number chuno.' }, { quoted: mek });
    g.board[i] = g.turn; g.at = Date.now();

    const finish = async (w) => {
        tttGames.delete(from);
        const who = w === 'draw' ? '🤝 *Draw!* Koi nahi jeeta.' :
            `🏆 *${w === 'X' ? '@' + bare(g.x) : (g.o === 'BOT' ? '🤖 Bot' : '@' + bare(g.o))} jeet gaya!* 🎉`;
        await conn.sendMessage(from, { text: `🎮 *TIC TAC TOE*\n\n${draw(g.board)}\n\n${who}`, mentions: tttMentions(g) }, { quoted: mek });
    };
    let w = winner(g.board);
    if (w) return finish(w);
    g.turn = g.turn === 'X' ? 'O' : 'X';
    if (g.o === 'BOT' && g.turn === 'O') {
        g.board[botMove(g.board)] = 'O';
        g.turn = 'X';
        w = winner(g.board);
        if (w) return finish(w);
    }
    conn.sendMessage(from, { text: tttStatus(g), mentions: tttMentions(g) }, { quoted: mek });
});

// ───────────────── HANGMAN ─────────────────
const WORDS = [
    ['BIRYANI', 'Khana 🍛'], ['CRICKET', 'Khel 🏏'], ['LAHORE', 'Shehar 🏙️'], ['KARACHI', 'Shehar 🌊'], ['MULTAN', 'Shehar 🕌'],
    ['SAMOSA', 'Khana 🥟'], ['MANGO', 'Phal 🥭'], ['WHATSAPP', 'App 📱'], ['PAKISTAN', 'Mulk 🇵🇰'], ['MOBILE', 'Cheez 📱'],
    ['CHAI', 'Peene ki cheez ☕'], ['ELEPHANT', 'Janwar 🐘'], ['TIGER', 'Janwar 🐯'], ['RAINBOW', 'Qudrat 🌈'], ['COMPUTER', 'Cheez 💻'],
    ['ISLAMABAD', 'Shehar 🏔️'], ['FOOTBALL', 'Khel ⚽'], ['GUITAR', 'Saaz 🎸'], ['DOCTOR', 'Pesha 🩺'], ['TEACHER', 'Pesha 👨‍🏫'],
    ['NIHARI', 'Khana 🍲'], ['JALEBI', 'Mithai 🍥'], ['MOTORCYCLE', 'Sawari 🏍️'], ['AEROPLANE', 'Sawari ✈️'], ['UMBRELLA', 'Cheez ☂️'],
];
const hmGames = new Map();
const STAGES = ['😀', '🙂', '😐', '😟', '😨', '😱', '💀'];
const hmView = (g) => `🔤 *HANGMAN*\n💡 Ishara: ${g.hint}\n\n\`${g.word.split('').map(c => g.found.has(c) ? c : '_').join(' ')}\`\n\n` +
    `${STAGES[g.wrong]}  Ghalat: ${g.wrong}/6 ${g.misses.length ? `(${g.misses.join(', ')})` : ''}\n_Ek harf bhejo (A-Z) · .hangman end_`;

cmd({
    pattern: 'hangman',
    alias: ['hm', 'lafzbujho', 'guessword'],
    desc: 'Lafz bujho game: .hangman',
    category: 'games',
    react: '🔤',
    filename: __filename
}, async (conn, mek, m, { from, args, reply }) => {
    if (String(args[0] || '').toLowerCase() === 'end') {
        const g = hmGames.get(from);
        if (!g) return reply('❌ Koi game nahi chal rahi.');
        hmGames.delete(from);
        return reply(`🛑 Game khatam. Lafz tha: *${g.word}*`);
    }
    if (hmGames.has(from)) return reply('⚠️ Game pehle se chal rahi hai!\n\n' + hmView(hmGames.get(from)));
    const [word, hint] = WORDS[Math.floor(Math.random() * WORDS.length)];
    const g = { word, hint, found: new Set(), misses: [], wrong: 0, at: Date.now() };
    hmGames.set(from, g);
    reply(hmView(g));
});

cmd({ pattern: 'hangman_hook', on: 'body', dontAddCommandList: true, filename: __filename },
async (conn, mek, m, { from, body, isCmd, sender, senderNumber }) => {
    const g = hmGames.get(from);
    if (!g || isCmd) return;
    const t = String(body || '').trim().toUpperCase();
    if (Date.now() - g.at > 15 * 60 * 1000) { hmGames.delete(from); return; }
    // poora lafz bhi bol sakte ho
    if (t.length > 1 && t === g.word) {
        hmGames.delete(from);
        return conn.sendMessage(from, { text: `🎉 *Shabash @${bare(sender)}!* Lafz tha *${g.word}* 🏆`, mentions: [sender] }, { quoted: mek });
    }
    if (!/^[A-Z]$/.test(t)) return;
    g.at = Date.now();
    if (g.found.has(t) || g.misses.includes(t)) return conn.sendMessage(from, { text: `⚠️ *${t}* pehle hi try ho chuka hai.` }, { quoted: mek });
    if (g.word.includes(t)) g.found.add(t);
    else { g.misses.push(t); g.wrong++; }

    if (g.word.split('').every(c => g.found.has(c))) {
        hmGames.delete(from);
        return conn.sendMessage(from, { text: `🎉 *Jeet gaye!* Lafz tha *${g.word}*\nAakhri harf: @${bare(sender)} 🏆`, mentions: [sender] }, { quoted: mek });
    }
    if (g.wrong >= 6) {
        hmGames.delete(from);
        return conn.sendMessage(from, { text: `💀 *Haar gaye!* Lafz tha: *${g.word}*\nDobara: .hangman` }, { quoted: mek });
    }
    conn.sendMessage(from, { text: hmView(g) }, { quoted: mek });
});

// ───────────────── WHO ─────────────────
const WHO_Q = [
    'Group ka sab se bara kanjoos kaun hai? 💸', 'Sab se zyada sone wala kaun? 😴', 'Group ka asli hero kaun? 🦸',
    'Sab se zyada drama kaun karta hai? 🎭', 'Chupke chupke sab messages kaun parhta hai? 👀', 'Sab se pehle shaadi kaun karega? 💍',
    'Group ka sab se pyara insaan kaun? 💖', 'Sab se zyada khana kaun khata hai? 🍔', 'Sab se late reply kaun karta hai? 🐢',
    'Group ka chhupa rustam kaun? 🕵️', 'Sab se zyada selfies kaun leta hai? 🤳', 'Exam me sab se zyada nakal kaun karta tha? 📝',
];
cmd({
    pattern: 'who',
    alias: ['kaun', 'kon', 'whois2'],
    desc: 'Group me se kisi ko chunta hai: .who sab se smart kaun?',
    category: 'fun',
    react: '🤔',
    filename: __filename
}, async (conn, mek, m, { from, q, isGroup, participants, reply }) => {
    if (!isGroup) return reply('❌ Ye command group me chalti hai.');
    const botIds = new Set([bare(conn.user && conn.user.id), bare(conn.user && conn.user.lid)].filter(Boolean));
    const people = (participants || []).filter(p => !botIds.has(bare(p.id)) && !botIds.has(bare(p.phoneNumber)));
    if (!people.length) return reply('❌ Group me koi member nahi mila.');
    const p = people[Math.floor(Math.random() * people.length)];
    const question = String(q || '').trim() || WHO_Q[Math.floor(Math.random() * WHO_Q.length)];
    conn.sendMessage(from, { text: `🤔 *${question}*\n\n🎯 Jawab hai: @${bare(p.id)} 😂`, mentions: [p.id] }, { quoted: mek });
});
