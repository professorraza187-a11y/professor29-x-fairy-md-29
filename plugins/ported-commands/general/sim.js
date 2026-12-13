/**
 * .siminfo <number>  — number kis company (network) ka hai, sirf prefix se.
 * Kisi ki zaati maloomat (naam, CNIC, address) NAHI nikalta.
 *
 * Note: MNP (Mobile Number Portability) ki wajah se agar kisi ne apna
 * number doosri company par port karwa liya ho, to asal network alag ho
 * sakta hai. Prefix sirf original company batata hai.
 */
const NETWORKS = [
  { re: /^030\d|^032\d/, name: 'Jazz (Mobilink / Warid)', emoji: '🔴' },
  { re: /^031\d|^0370|^0371/, name: 'Zong (CMPak)', emoji: '🟢' },
  { re: /^033\d/, name: 'Ufone (Onic bhi isi range mein)', emoji: '🟠' },
  { re: /^034\d/, name: 'Telenor', emoji: '🔵' },
  { re: /^0355/, name: 'SCO (AJK / Gilgit-Baltistan)', emoji: '🟣' },
];

function normalize(raw) {
  const d = String(raw || '').replace(/\D/g, '');
  if (d.length === 11 && d.startsWith('03')) return d;
  if (d.length === 10 && d.startsWith('3')) return '0' + d;
  if (d.length === 12 && d.startsWith('923')) return '0' + d.slice(2);
  if (d.length === 14 && d.startsWith('00923')) return '0' + d.slice(4);
  return null;
}

module.exports = {
  name: 'siminfo',
  aliases: ['sim', 'simdatabase', 'simdata', 'simnetwork', 'numbernetwork', 'whichnetwork'],
  category: 'general',
  description: '📶 Pakistani number kis company (Jazz/Zong/Telenor/Ufone) ka hai',
  usage: '.siminfo <pakistani mobile number>',

  async execute(sock, msg, args, extra) {
    const input = (args || []).join(' ').trim();
    if (!input) {
      return extra.reply('📶 *SIM NETWORK CHECK*\n\nUsage: .siminfo 03001234567\n(923001234567 ya 3001234567 bhi chalega)');
    }
    const num = normalize(input);
    if (!num) {
      await extra.react('❌');
      return extra.reply('❌ Ye sahi Pakistani mobile number nahi lagta.\n\n✅ Sahi formats: 03001234567, 3001234567, 923001234567');
    }
    const net = NETWORKS.find(n => n.re.test(num));
    await extra.react(net ? '✅' : '❓');
    return extra.reply(
      `📶 *SIM NETWORK CHECK*\n━━━━━━━━━━━━━━━━━━\n` +
      `📞 *Number:* ${num}\n` +
      `🌍 *International:* +92${num.slice(1)}\n` +
      `🔢 *Prefix:* ${num.slice(0, 4)}\n` +
      `${net ? net.emoji : '❓'} *Company:* ${net ? net.name : 'Pata nahi chala (ye prefix kisi mobile company ka nahi)'}\n` +
      `━━━━━━━━━━━━━━━━━━\n` +
      `ℹ️ _Agar number doosri company par port (MNP) hua ho to asal network alag ho sakta hai._`
    );
  },
};
