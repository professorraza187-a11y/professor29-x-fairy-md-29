/**
 * .mynumber [jazz|zong|telenor|ufone]  — apne phone mein apna number check
 * karne ke USSD codes. Bot khud number nahi dekh sakta, ye codes aap ne
 * apne phone se dial karne hain.
 */
const CODES = {
  jazz:    { name: 'Jazz',    emoji: '🔴', code: '*99#',     extra: '' },
  zong:    { name: 'Zong',    emoji: '🟢', code: '*2#',      extra: 'Na chale to *8# try karein' },
  telenor: { name: 'Telenor', emoji: '🔵', code: '*8888#',   extra: 'Ya khali SMS 7421 par bhejein' },
  ufone:   { name: 'Ufone',   emoji: '🟠', code: '*780*3#',  extra: 'Na chale to *1# try karein' },
};

module.exports = {
  name: 'mynumber',
  aliases: ['simcodes', 'checknumber', 'numbercheck', 'apnanumber', 'ussd'],
  category: 'general',
  description: '📱 Apne phone mein apna SIM number check karne ke codes',
  usage: '.mynumber [jazz/zong/telenor/ufone]',

  async execute(sock, msg, args, extra) {
    const pick = String((args || [])[0] || '').toLowerCase();
    const list = CODES[pick] ? [CODES[pick]] : Object.values(CODES);
    let text = '📱 *APNA NUMBER CHECK KAREIN*\n━━━━━━━━━━━━━━━━━━\n';
    for (const c of list) {
      text += `${c.emoji} *${c.name}:* dial karein \`\`\`${c.code}\`\`\`\n`;
      if (c.extra) text += `     _${c.extra}_\n`;
    }
    text += '━━━━━━━━━━━━━━━━━━\n' +
      '📞 Ye code apne phone ke dialer mein us SIM se dial karein jis ka number dekhna hai. Number screen par ya SMS mein aa jayega (free).\n' +
      'ℹ️ _Kabhi kabhi companies code badal deti hain. Na chale to company ki helpline se poochein._';
    await extra.react('📱');
    return extra.reply(text);
  },
};
