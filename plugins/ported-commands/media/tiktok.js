const { sendSocialVideo } = require('../../utils/social');

module.exports = {
  name: 'tiktok',
  category: 'media',
  description: 'TikTok video bina watermark download karein.',
  usage: 'tiktok <TikTok Video URL>',
  aliases: ['tt', 'ttdl', 'tiktokdl'],

  async execute(sock, msg, args) {
    await sendSocialVideo(sock, msg, 'tiktok', args.join(' '));
  }
};
