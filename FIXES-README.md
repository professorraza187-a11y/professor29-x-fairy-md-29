# PROFESSOR²⁹ MD — Fixes (Nov 2026)

## Naya
- **Har command ke end me** `> *Powered by PROFESSOR²⁹ MD*` (config: `FOOTER_TEXT`)
- **Nayi DP**: `media/bot-dp.jpg` + `plugins/utils/bot_image.jpg`
- **Menu**: 🌸/👑 hata diye, kacha channel link hata diya → neeche **"View channel"** button
- **.chreact** — channel auto-react (default ON)
  - `.chreact on` / `.chreact off` / `.chreact status`
  - `.chreact key <API_KEY>` (ya Config Var `CHREACT_API_KEY`)
  - `.chreact <post link> ❤️` — manual react via ammar-chreact-api
- **.autoreact** on / off / set ❤️,🌹 / reset — har message par pyara react

## Fix
- **kick / tagall / promote / demote / "only admins"** — Baileys v7 LID groups ka masla (admin check har ID form se)
- **kick** — mention / reply / number; bot aur owner kabhi kick nahi hote (kickall / end bhi)
- **Anti-delete** — ab "You" chat (Message yourself) me, media ke saath
- **Channel react** — galat server-id fix; boot par latest 3 posts par react
- **Song** — saare servers ek saath try (pehle ek-ek kar ke minutes lagte the)
- **Fancy** — offline (40 styles), API error khatam

## v3
- **Channel auto-react hamesha ON** (default) — pyare dil/happy emojis: ❤️🩷💖💗💕💞🥰😍😘🤗😊🫶🌹🌸✨🦋…  Band karna ho to `.chreact off`
- Connect par channel JID 4 dafa tak try (pehle ek dafa fail ho kar ruk jata tha)
- **.autostatus** naya (pehle wala kisi setting ko nahi badalta tha): on / off / view on|off / like on|off / emoji
- `.autostatusview` alias add (help text me yahi likha tha lekin command nahi thi)
- **quiz / numgame / giveaway** — jawab ab check hote hain (un ka hook kabhi call nahi hota tha)
- **.yt** — ab song wala mazboot multi-server downloader use karta hai
- **.ping** — live edit me bhi footer
- antibot / antifake / kickoffline / botadmin / removeadmins — LID groups me bot-admin check fix
  (removeadmins pehle khud bot ko bhi nikalne ki koshish karta tha)

## v5 (Nov 27, 2026)
- **Fancy** — lambi replies (40 styles) ab text message me jati hain; pehle image caption ki limit se cut / fail ho jati thin
- **Auto-react** — `.autoreact inbox | group | all | off` (default: inbox ON), turant asar
- **Status like/view** — naye numbers ke liye default ON; Baileys v7 (LID) ke liye status react fix; "black popkid" wala purana status reply text hata diya
- **Song** — apni API lagane ka option: Config Var `SONG_API` / `VIDEO_API` (jaise `https://site.com/ytmp3?url={url}`)
- **14 nayi commands**: .afk .remind .note .notes .delnote .couple .hug .slap .pat .highfive .poke .salute .riddle .flagquiz
- Kul commands: **380**
- Pack 3: 22 aur commands (.horoscope .babyname .emojiquiz .scramble .mathquiz .thisorthat .neverhaveiever .tonguetwister .nickname .hash .lorem .color .weekday .leapyear .discount .zakat .sortwords .shuffle .timestamp .ramadan .eid .islamicmonths) — kul **402**

## v6 (Nov 29, 2026)
- **Antidelete** — delete hua message ab poora dikhta hai (text, caption, poll, contact, location); photo / video / voice / sticker wapis "You" chat me aate hain
- **.drama** — ab seedha VIDEO bhejta hai (sahi episode number dhoondta hai, promo/teaser skip). 95MB se bari episode mp4 document ban kar aati hai. Links ke liye: `.drama list <naam>`
- **Commands ki ginti** — menu / alive / list / botstats sab ek hi sahi live ginti dikhate hain (lib/cmdcount.js)
- **Auto-react** — owner ke apne messages par bhi react (bot ke apne replies par nahi), commands par double react nahi
- **.tts** (nayi) — text ko larki ki awaz me voice note: `.tts professor` · aliases: .say .bolo .voice .awaz · `.tts --en Hello`
- **Anime** (.neko .waifu .konachan .random) — 3-4 backup servers, ek band ho to doosra
- **.fancy** — kisi message ko reply kar ke sirf `.fancy` bhi chalta hai
- **.github** — ab aapka repo (Config Var REPO) dikhata hai, crash fix

## v7 (Nov 30, 2026) — Apna bot apni marzi se
- `.setbotname <naam>` — bot ka naam (menu, footer "Powered by ...", sab jagah)
- `.setbotdesc <text>` — menu / alive me description (group ke liye `.setdesc` alag hai)
- `.setbotdp` — photo ko reply kar ke: menu / replies ki photo
- `.setownername <naam>` — menu / alive me owner ka naam
- `.botsettings` — sab settings dekho · `.resetbot name|desc|dp|owner|all`
- Har connected number ki apni settings (MongoDB me save)

## v8
- Menu ke neeche ab: 2 stylish lines (hatters ki baji ka crush… + pray for palestine/kashmir/KHR) (Railway Variable MENU_TAGLINE se badal sakte hain)

## v9 — 18 nayi commands
- 🕌 Islamic: `.namaz <shehar>` `.sehri <shehar>` `.qibla <shehar>` `.ayat [2:255]` `.surah <no/naam>` `.hadith [no]`
- 👥 Group: `.welcomecard on/off/test` (photo welcome/goodbye card) `.setgpp` `.revoke` `.disappear 24h/7d/90d/off` `.inactive`
- 📥 Download: `.twitter <link>` `.threads <link>` `.spotify <link/naam>` `.tiktokmp3 <link>`
- 🎮 Games: `.ttt @dost` (ya bot ke saath) `.hangman` `.who <sawal>`
- Nayi dependency: opentype.js (welcome card) — fonts: media/fonts/

## v10
- Welcome card: group ka naam hata diya, card par ab BOT ki DP (.setbotdp wali, warna default). Card sirf .welcomecard on karne par.

## v11 — 500 commands
- Menu song: media/menu-song.mp3 (aapka gaana)
- 💞 39 reaction GIF commands (.kiss .cuddle .handhold .peck .blush .wink .glomp .dance .cry ...)
- 💍 Love: .propose .marry .divorce .crush .date .lovenote .missyou .sorry
- 📊 13 rate commands (.cuterate .hotrate .smartrate .sigmarate ...)
- ✨ .smallcaps .bubble .square .strike .underline · 🧰 .urlencode .urldecode .tohex .fromhex .yesno
- 🕌 .durood .istighfar .ayatulkursi
