

const axios = require('axios');

module.exports = {

  name: 'joke',

  aliases: ['jokes', 'dadjoke'],

  category: 'fun',

  description: 'Get a random joke to brighten your day',

  usage: '.joke',

  async execute(sock, msg, args, extra) {

    try {

      // If user adds extra arguments, kindly ignore or show usage

      if (args.length > 0) {

        return extra.reply('❌ This command doesn\'t need any arguments. Just type `.joke`');

      }

      // React to show we're fetching

      await extra.react('😄');

      // Call the API

      let setup, punchline;
      try {
        const r = await axios.get('https://v2.jokeapi.dev/joke/Any', {
          params: { type: 'twopart', 'safe-mode': '' },
          timeout: 10000
        });
        if (r.data && !r.data.error && r.data.setup) {
          setup = r.data.setup;
          punchline = r.data.delivery;
        }
      } catch (e) { /* try fallback below */ }

      if (!setup) {
        const r2 = await axios.get('https://official-joke-api.appspot.com/random_joke', { timeout: 10000 });
        setup = r2.data && r2.data.setup;
        punchline = r2.data && r2.data.punchline;
      }
      if (!setup) {
        return extra.reply('❌ Failed to fetch a joke. Please try again.');
      }

      // Format the joke nicely

      const jokeText = `😂 *Random Joke*\n\n❓ *${setup}*\n\n💥 *${punchline}*`;

      await extra.reply(jokeText);

      await extra.react('😂');

    } catch (error) {

      console.error('Joke command error:', error.message);

      // Handle specific errors

      if (error.code === 'ECONNABORTED') {

        await extra.reply('❌ Request timed out. Please try again later.');

      } else if (error.response) {

        await extra.reply(`❌ API error: ${error.response.status} - ${error.response.statusText}`);

      } else if (error.request) {

        await extra.reply('❌ No response from joke service.');

      } else {

        await extra.reply('❌ Failed to fetch a joke. Please try again.');

      }

      await extra.react('❌').catch(() => {});

    }

  }

};