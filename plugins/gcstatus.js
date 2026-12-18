const { cmd } = require("../arslan");
const config = require("../config");
const baileys = require("@whiskeysockets/baileys");

// .gcstatus <link/text>  -> posts it as a Group Status in EVERY group the bot is in,
// then replies with the list of groups where it was posted (and the bot name).
cmd({
    pattern: "gcstatus",
    alias: ["allgcstatus", "gcsstatus"],
    desc: "Post a link/text as group status in all groups",
    category: "group",
    react: "📡",
    filename: __filename
},
async (conn, mek, m, { reply, q, isOwner, from }) => {
    try {
        if (!isOwner) return reply("❌ Yeh command sirf bot owner ke liye hai.");
        const text = (q || "").trim();
        if (!text) return reply("❌ Link likhein.\n\nExample:\n.gcstatus https://example.com");

        const botName = config.BOT_NAME || "Bot";
        const groups = Object.values(await conn.groupFetchAllParticipating());
        if (!groups.length) return reply("❌ Bot kisi group me nahi hai.");

        await reply(`⏳ ${groups.length} groups me status lag raha hai...`);

        const ok = [], failed = [];
        for (const g of groups) {
            try {
                const inner = { extendedTextMessage: { text, backgroundArgb: 0xFF315575, font: 1 } };
                const msg = baileys.generateWAMessageFromContent(
                    g.id,
                    { groupStatusMessageV2: { message: inner } },
                    { userJid: conn.user.id }
                );
                await conn.relayMessage(g.id, msg.message, { messageId: msg.key.id });
                ok.push(g.subject || g.id);
                // Notify the group itself, with the bot name
                try {
                    const ctx = {
                        forwardingScore: 999,
                        isForwarded: true,
                        forwardedNewsletterMessageInfo: {
                            newsletterJid: config.CHANNEL_JID,
                            newsletterName: botName,
                            serverMessageId: 143,
                        }
                    };
                    if (!config.CHANNEL_JID) delete ctx.forwardedNewsletterMessageInfo;
                    await conn.sendMessage(g.id, {
                        text: `🤖 Bot : ${botName}\n👑 Owner : ${config.OWNER_NAME}\n📢 Channel : ${config.CHANNEL_LINK}`,
                        contextInfo: ctx
                    });
                } catch (_) {}
            } catch (e) {
                failed.push(`${g.subject || g.id} (${e.message})`);
            }
            await new Promise(r => setTimeout(r, 1500)); // avoid rate limits / ban
        }

        let out = `╭━━〔 ${botName} 〕━━⬣\n┃ 📡 GC STATUS REPORT\n┃ 🤖 Bot : ${botName}\n┃ ✅ Posted : ${ok.length}/${groups.length}\n┃\n`;
        ok.forEach((n, i) => { out += `┃ ${i + 1}. ${n}\n`; });
        if (failed.length) {
            out += `┃\n┃ ❌ Failed (${failed.length}):\n`;
            failed.forEach((n, i) => { out += `┃ ${i + 1}. ${n}\n`; });
        }
        out += `╰━━━━━━━━━━━━━━━━⬣`;
        return reply(out);
    } catch (err) {
        console.error("GCSTATUS ERROR:", err.message);
        return reply(`❌ GCSTATUS ERROR\n\n${err.message}`);
    }
});
