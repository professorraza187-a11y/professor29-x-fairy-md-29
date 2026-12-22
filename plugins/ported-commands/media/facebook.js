const { sendSocialVideo } = require('../../utils/social');

module.exports = {
  name: 'facebook',
  aliases: ['fb', 'fbdl'],
  category: 'media',
  description: '📘 Download Facebook videos',
  usage: '.facebook <url>',

  async execute(sock, msg, args) {
    await sendSocialVideo(sock, msg, 'facebook', args.join(' '));
  }
};
