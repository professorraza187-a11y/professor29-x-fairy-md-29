const { cmd } = require('../arslan');
const { sendSocialVideo } = require('./utils/social');

cmd({
  pattern: "snapchat",
  react: "👻",
  alias: ["snap", "snapdl"],
  desc: "Snapchat video download: .snapchat <link>",
  category: "download",
  filename: __filename
}, async (conn, mek, m, { q }) => sendSocialVideo(conn, mek, 'snapchat', q));
