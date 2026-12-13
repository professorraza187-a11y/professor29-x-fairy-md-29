/**
 * GitHub Command - Show bot GitHub repository and stats
 */

const axios = require('axios');
const config = require('../../../config');

module.exports = {
    name: 'github',
    aliases: ['repo', 'git', 'source', 'sc', 'script'],
    category: 'general',
    description: 'Show bot GitHub repository and statistics',
    usage: '.github',
    ownerOnly: false,

    async execute(sock, msg, args, extra) {
        try {
            const chatId = extra.from;
            
            // GitHub repository URL
            // Repo: Config Var REPO (jaise https://github.com/username/repo)
            const repoMatch = String(config.REPO || '').match(/github\.com\/([^/\s]+)\/([^/\s#?]+)/i);
            if (!repoMatch || /YOUR-GITHUB-USERNAME/i.test(config.REPO)) {
                return extra.reply(`🤖 *${config.BOT_NAME}*\n👑 Owner: ${config.OWNER_NAME}\n\n⚠️ Repo link set nahi hai.\nRailway me Variable *REPO* = https://github.com/<username>/<repo> add karein.`);
            }
            const repoUrl = `https://github.com/${repoMatch[1]}/${repoMatch[2].replace(/\.git$/, '')}`;
            const apiUrl = `https://api.github.com/repos/${repoMatch[1]}/${repoMatch[2].replace(/\.git$/, '')}`;
            
            try {
                // Fetch repository data from GitHub API
                const response = await axios.get(apiUrl, {
                    headers: {
                        'User-Agent': 'PROFESSOR29-MD'
                    },
                    timeout: 15000
                });
                
                const repo = response.data;
                
                // Format the response with proper styling
                let message = `╭━━『 *GitHub Repository* 』━━╮\n\n`;
                message += `🤖 *Bot Name:* ${config.BOT_NAME}\n`;
                message += `🔗 *Repository:* ${repo.name}\n`;
                message += `👨‍💻 *Owner:* ${repo.owner.login}\n`;
                message += `📄 *Description:* ${repo.description || 'No description provided'}\n`;
                message += `🌐 *URL:* ${repo.html_url}\n\n`;
                
                message += `📊 *Repository Statistics*\n`;
                message += `⭐ *Stars:* ${repo.stargazers_count.toLocaleString()}\n`;
                message += `🍴 *Forks:* ${repo.forks_count.toLocaleString()}\n`;
                message += `👁️ *Watchers:* ${repo.watchers_count.toLocaleString()}\n`;
                message += `📦 *Size:* ${(repo.size / 1024).toFixed(2)} MB\n\n`;
                
                message += `🔗 *Quick Links*\n`;
                message += `⭐ Star: ${repo.html_url}/stargazers\n`;
                message += `🍴 Fork: ${repo.html_url}/fork\n`;
                message += `📥 Clone: git clone ${repo.clone_url}\n\n`;
                
                message += `╰━━━━━━━━━━━━━━━╯\n\n`;
                message += `> *ᴘᴏᴡᴇʀᴇᴅ ʙʏ ${config.BOT_NAME}*`;
                
                // Edit the loading message with the actual data
                await extra.reply(message);
                
            } catch (apiError) {
                // Fallback message if API fails
                console.error('GitHub API Error:', apiError.message);
                
                let fallbackMessage = `╭━━『 *GitHub Repository* 』━━╮\n\n`;
                fallbackMessage += `🤖 *Bot Name:* ${config.BOT_NAME}\n`;
                fallbackMessage += `🔗 *Repository:* ${config.BOT_NAME}\n`;
                fallbackMessage += `👨‍💻 *Owner:* ${config.OWNER_NAME}\n`;
                fallbackMessage += `🌐 *URL:* ${repoUrl}\n\n`;
                fallbackMessage += `⚠️ *Note:* Unable to fetch real-time statistics.\n`;
                fallbackMessage += `Please visit the repository directly for latest stats.\n\n`;
                fallbackMessage += `╰━━━━━━━━━━━━━━━╯\n\n`;
                fallbackMessage += `> *ᴘᴏᴡᴇʀᴇᴅ ʙʏ ${config.BOT_NAME}*`;
                
                await extra.reply(fallbackMessage);
            }
            
        } catch (error) {
            console.error('GitHub command error:', error.message);
            await extra.reply(`❌ Error: ${error.message}`);
        }
    }
};
