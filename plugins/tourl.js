const { cmd } = require('../arslan')
const { getContentType, downloadContentFromMessage } = require('@whiskeysockets/baileys')
const { uploadToCatbox } = require('./utils/catbox')

const KINDS = { imageMessage: 'image', videoMessage: 'video', audioMessage: 'audio', stickerMessage: 'sticker', documentMessage: 'document' }
const EXT = { image: 'jpg', video: 'mp4', audio: 'mp3', sticker: 'webp', document: 'bin' }

const unwrap = (m) => m?.viewOnceMessageV2?.message || m?.viewOnceMessage?.message ||
    m?.viewOnceMessageV2Extension?.message || m?.ephemeralMessage?.message || m
const hasMedia = (m) => {
    const t = getContentType(m || {})
    const c = t && m[t]
    return !!(KINDS[t] && c && (c.url || c.directPath))
}

cmd({
    pattern: "tourl",
    alias: ["upload", "url", "img2link"],
    react: "🔗",
    desc: "Upload replied image/video/audio/sticker and get a public link",
    category: "utility",
    filename: __filename
},
async (conn, mek, m, { from, reply }) => {
    try {
        // media either in the replied message or in this message's own caption
        let content = unwrap(m.quoted ? m.quoted.message : mek.message)
        if (!hasMedia(content) && m.quoted) {
            try {
                const orig = await conn.store?.loadMessage(from, m.quoted.id)
                const inner = unwrap(orig?.message)
                if (hasMedia(inner)) content = inner
            } catch (e) {}
        }
        if (!content || !KINDS[getContentType(content)]) {
            return reply("*📎 Kisi image / video / audio ko reply karo aur likho:* `.tourl`")
        }
        if (!hasMedia(content)) {
            return reply("*❌ Is media ka data nahi mila. Dobara bhej kar turant `.tourl` karein.*")
        }

        const type = getContentType(content)
        const kind = KINDS[type]
        const stream = await downloadContentFromMessage(content[type], kind === 'sticker' || kind === 'document' ? (kind === 'sticker' ? 'sticker' : 'document') : kind)
        const chunks = []
        for await (const c of stream) chunks.push(c)
        const buffer = Buffer.concat(chunks)

        if (buffer.length > 100 * 1024 * 1024) return reply("*❌ File 100MB se badi hai.*")

        let ext = EXT[kind]
        const mime = content[type].mimetype || ''
        if (mime.includes('/')) ext = mime.split('/')[1].split(';')[0].replace('jpeg', 'jpg') || ext

        const url = await uploadToCatbox(buffer, `file_${Date.now()}.${ext}`)
        await reply(`✅ *Upload ho gaya!*\n\n🔗 ${url}\n📦 Size: ${(buffer.length / 1024).toFixed(1)} KB`)
    } catch (e) {
        console.error("TOURL ERROR:", e.message)
        reply(`*❌ Upload fail hua:* ${e.message}`)
    }
})
