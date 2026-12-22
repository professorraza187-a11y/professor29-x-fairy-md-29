const { cmd } = require('../arslan');
const { sendSocialVideo } = require('./utils/social');

cmd({
  pattern: "fb",
  react: "☺️",
  alias: ["facebook", "fbdl"],
  desc: "Facebook video download: .fb <link>",
  category: "download",
  filename: __filename
}, async (conn, mek, m, { q }) => sendSocialVideo(conn, mek, 'facebook', q));
