// ============================================
// 📁 lib/groupevents.js
// Sends the welcome/goodbye message when someone joins/leaves a group.
//
// Reads settings from the SAME place `.welcome`, `.goodbye`, `.setwelcome`
// and `.setgoodbye` actually save to — this bot's per-number MongoDB
// config (WELCOME / GOODBYE / WELCOME_MESSAGE / GOODBYE_MESSAGE) — not the
// static config.js file, which those commands never touch.
// ============================================

const { getUserConfigFromMongoDB } = require('./database');

const DEFAULT_WELCOME =
`*╭─「 WELCOME TO THE CREW 」─◇*
*│*
*│* *🌟 ɴᴇᴡ ᴍᴇᴍʙᴇʀ ᴀʀʀɪᴠᴇᴅ!*
*│* *👋 ʜᴇʟʟᴏ:* @user
*│* *🏰 ɢʀᴏᴜᴘ:* @group
*│*
*╰────────────────────○*`;

const DEFAULT_GOODBYE =
`*╭─「 FAREWELL LEGEND 」─◇*
*│*
*│* *😔 ᴍᴇᴍʙᴇʀ ʟᴇғᴛ ᴛʜᴇ ᴄʜᴀᴛ...*
*│* *👤 ʙʏᴇ ʙʏᴇ:* @user
*│*
*╰────────────────────○*`;

// .welcomecard on → text ke saath khoobsurat image card
async function sendGreeting(conn, groupId, type, text, userJid, participant, groupName, memberCount, userConfig) {
    if (userConfig.WELCOME_CARD === 'true') {
        try {
            const { makeCard, getBotDp } = require('./welcomecard');
            const avatar = await getBotDp(conn); // card par bot ki DP
            const pn = [participant && participant.phoneNumber, userJid].find(j => j && String(j).endsWith('@s.whatsapp.net')) || userJid;
            const name = (participant && (participant.notify || participant.name)) || ('+' + String(pn).split('@')[0].split(':')[0]);
            const image = await makeCard({ type, name, count: memberCount, avatar });
            await conn.sendMessage(groupId, { image, caption: text, mentions: [userJid] });
            return;
        } catch (e) {
            console.error('[GroupEvents] card failed, sending text:', e.message);
        }
    }
    await conn.sendMessage(groupId, { text, mentions: [userJid] });
}

module.exports = async function GroupEvents(conn, update, botNumber) {
    try {
        const { id, participants, action } = update;
        if (!id || !participants || !botNumber) return;

        // This is the per-BOT setting (not per-group) — same as every other
        // `.command on/off` toggle in this project.
        const userConfig = await getUserConfigFromMongoDB(botNumber);
        const welcomeOn = userConfig.WELCOME === 'true';
        const goodbyeOn = userConfig.GOODBYE === 'true';
        if (!welcomeOn && !goodbyeOn) return;

        let groupName = 'this group';
        let memberCount = 0;
        try {
            const metadata = await conn.groupMetadata(id);
            groupName = metadata.subject || groupName;
            memberCount = (metadata.participants || []).length;
        } catch (e) {
            // group metadata fetch can fail right as the bot itself is
            // removed etc — not fatal, just use the fallback name
        }

        for (const participant of participants) {
            const userJid = participant.id || participant;

            // Never welcome/goodbye the bot's OWN number. If the bot is
            // ever added to a group (auto-join, re-added after being
            // removed, etc.) it shows up in this same `participants` array
            // like any other new member — without this check, the bot
            // would "welcome" or "say goodbye to" itself, and if that ever
            // happens repeatedly (e.g. a flaky add/remove cycle) it looks
            // exactly like the bot spamming the group on its own.
            const userNumber = String(userJid).split('@')[0];
            if (userNumber === String(botNumber).replace(/[^0-9]/g, '')) continue;

            const mention = `@${userNumber}`;

            if (action === 'add' && welcomeOn) {
                const text = (userConfig.WELCOME_MESSAGE || DEFAULT_WELCOME)
                    .replace(/@user/g, mention)
                    .replace(/@group/g, groupName);
                await sendGreeting(conn, id, 'welcome', text, userJid, participant, groupName, memberCount, userConfig);
            } else if (action === 'remove' && goodbyeOn) {
                const text = (userConfig.GOODBYE_MESSAGE || DEFAULT_GOODBYE)
                    .replace(/@user/g, mention)
                    .replace(/@group/g, groupName);
                await sendGreeting(conn, id, 'goodbye', text, userJid, participant, groupName, memberCount, userConfig);
            }
        }
    } catch (error) {
        console.error('[GroupEvents] Error:', error.message);
    }
};
