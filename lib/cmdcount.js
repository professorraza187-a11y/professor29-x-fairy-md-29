// ============================================
// Kul commands ki SAHI ginti — har menu / alive / stats yahi use kare.
// Sirf asal commands (aliases, hidden hooks aur duplicate naam nahi gine jate).
// Ginti live hoti hai: nayi command add ho to khud barh jati hai.
// ============================================
function listCommands() {
    const { commands } = require('../arslan');
    const seen = new Map();
    for (const c of commands) {
        if (!c || typeof c.pattern !== 'string' || !c.pattern.trim()) continue;
        if (!c.category) continue;                       // menu mein sirf category wali commands dikhti hain
        if (c.on === 'body' || c.dontAddCommandList) continue;
        const name = c.pattern.trim().toLowerCase();
        if (!seen.has(name)) seen.set(name, c);
    }
    return seen;
}

function countCommands() {
    return listCommands().size;
}

module.exports = { listCommands, countCommands };
