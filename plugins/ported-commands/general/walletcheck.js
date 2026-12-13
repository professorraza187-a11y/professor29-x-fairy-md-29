/**
 * .easypaisa / .jazzcash / .walletcheck — wallet BALANCE check karne ka
 * tareeqa. Bot aap ka account nahi khol sakta (na hi kholna chahiye),
 * balance aap ne khud apne phone se dekhna hai.
 */
const GUIDE = {
  easypaisa: {
    title: '💚 EASYPAISA BALANCE',
    steps: [
      'Apne Easypaisa wale registered number se *786# dial karein',
      'Menu mein "My Account" / Balance wala option chunein',
      '5-digit PIN apne phone par khud dalein',
      'Balance screen par aa jayega',
    ],
    app: 'Easypaisa app mein login karte hi home screen par balance nazar aata hai (eye icon dabayein).',
  },
  jazzcash: {
    title: '❤️ JAZZCASH BALANCE',
    steps: [
      'Apne JazzCash wale Jazz number se *786# dial karein',
      'Menu mein "My Account" / Balance Inquiry chunein',
      'MPIN apne phone par khud dalein',
      'Balance screen par aa jayega',
    ],
    app: 'JazzCash app mein login karte hi home screen par balance nazar aata hai.',
  },
};

function block(g) {
  return `*${g.title}*\n` + g.steps.map((s, i) => `${i + 1}. ${s}`).join('\n') + `\n📲 *App se:* ${g.app}`;
}

module.exports = {
  name: 'walletcheck',
  aliases: ['easypaisa', 'jazzcash', 'walletbalance', 'checkbalance'],
  category: 'general',
  description: '💰 Easypaisa / JazzCash balance check karne ka tareeqa',
  usage: '.easypaisa  |  .jazzcash  |  .walletcheck',

  async execute(sock, msg, args, extra) {
    const body = String(extra.command || extra.body || '').toLowerCase();
    const arg = String((args || [])[0] || '').toLowerCase();
    let which = null;
    if (/easy/.test(arg) || /^\W?easypaisa/.test(body)) which = 'easypaisa';
    else if (/jazz/.test(arg) || /^\W?jazzcash/.test(body)) which = 'jazzcash';

    const parts = which ? [block(GUIDE[which])] : [block(GUIDE.easypaisa), block(GUIDE.jazzcash)];
    await extra.react('💰');
    return extra.reply(
      parts.join('\n━━━━━━━━━━━━━━━━━━\n') +
      '\n━━━━━━━━━━━━━━━━━━\n' +
      '🔒 *Zaroori:* Apna PIN/MPIN kabhi kisi ko, kisi bot ko ya kisi call/SMS par na batayein. Easypaisa ya JazzCash kabhi PIN nahi maangte.'
    );
  },
};
