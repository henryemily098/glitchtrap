const { EmbedBuilder, AttachmentBuilder, PermissionFlagsBits } = require("discord.js");
const { publisher } = require("./redisClient");
const { isFeatureEnabled, getStarboardSettings } = require("./guildConfig");

const POSTED_KEY_PREFIX = "starboard:posted:"; // starboard:posted:{guildId}:{messageId} -> JSON { starboardMessageId }
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10MB

/** Cari attachment terkecil yang <= 10MB. Kalau semuanya > 10MB, return null (skip semua, jangan attach apapun). */
function pickSmallestEligibleAttachment(message) {
    const attachments = [...message.attachments.values()];
    if (attachments.length === 0) return null;

    const eligible = attachments.filter((att) => att.size <= MAX_ATTACHMENT_BYTES);
    if (eligible.length === 0) return null;

    // Array.sort JS itu stable (dijamin sejak ES2019) - kalau ukurannya
    // sama, urutan aslinya (posisi attach pertama di pesan) tetap
    // dipertahankan, jadi "ambil yang pertama kalau seri" otomatis kepenuhi.
    return [...eligible].sort((a, b) => a.size - b.size)[0];
}

/**
 * Download bytes attachment ASLI dari pesan sumber, lalu bungkus jadi
 * AttachmentBuilder buat di-attach ULANG ke pesan starboard - BUKAN sekadar
 * link/embed.setImage ke URL CDN attachment aslinya. Ini SENGAJA, karena URL
 * CDN attachment Discord SEKARANG punya parameter expiry (?ex=...&is=...&hm=...)
 * yang bikin link-nya berhenti kerja setelah beberapa waktu - kalau cuma
 * di-link, gambar starboard bakal jadi broken image di kemudian hari. Dengan
 * di-upload ulang sebagai attachment MILIK PESAN STARBOARD SENDIRI, dia
 * dapet siklus hidup baru (nggak akan expired mengikuti pesan aslinya) dan
 * SEKALIAN mendukung tipe file APA PUN (bukan cuma image - mp3/mp4/dll juga
 * ikut ke-preview otomatis sama Discord kalau di-attach langsung ke pesan).
 *
 * Return null (graceful degradation) kalau gagal download - starboard tetap
 * lanjut diposting TANPA attachment, bukan gagal total cuma gara-gara ini.
 */
async function buildAttachmentFile(attachment) {
    if (!attachment) return null;
    try {
        const response = await fetch(attachment.url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const buffer = Buffer.from(await response.arrayBuffer());
        const isImage = (attachment.contentType || "").startsWith("image/");
        return {
            file: new AttachmentBuilder(buffer, { name: attachment.name }),
            filename: attachment.name,
            isImage
        };
    } catch (error) {
        console.log(`[STARBOARD] Gagal download attachment "${attachment.name}" buat di-upload ulang, lanjut tanpa attachment:`, error.message);
        return null;
    }
}

async function getPostedRecord(guildId, messageId) {
    try {
        const raw = await publisher.get(POSTED_KEY_PREFIX + guildId + ":" + messageId);
        return raw ? JSON.parse(raw) : null;
    } catch (error) {
        console.log("[STARBOARD] Gagal baca status posted:", error.message);
        return null;
    }
}

async function markPosted(guildId, messageId, record) {
    try {
        await publisher.set(POSTED_KEY_PREFIX + guildId + ":" + messageId, JSON.stringify(record));
    } catch (error) {
        console.log("[STARBOARD] Gagal simpan status posted:", error.message);
    }
}

/** Dipanggil kalau bintang sudah turun di bawah threshold lagi - pesan starboard dihapus & status posted-nya di-reset (supaya kalau bintangnya naik lagi nanti, diposting ulang sebagai pesan baru, bukan dianggap "masih ada"). */
async function clearPosted(guildId, messageId) {
    try {
        await publisher.del(POSTED_KEY_PREFIX + guildId + ":" + messageId);
    } catch (error) {
        console.log("[STARBOARD] Gagal hapus status posted:", error.message);
    }
}

function buildStarboardEmbed(client, message, starCount, emoji, attachmentResult) {
    const embed = new EmbedBuilder()
        .setColor(client.color || "#e4b400")
        .setAuthor({ name: message.author?.username ?? "Unknown", iconURL: message.author?.displayAvatarURL?.() })
        .setDescription(message.content || null)
        .addFields({ name: "Source", value: `[Jump to message](${message.url})` })
        .setFooter({ text: `${emoji} ${starCount} | #${message.channel.name}` })
        .setTimestamp(message.createdAt);

    if (attachmentResult) {
        if (attachmentResult.isImage) {
            // "attachment://<filename>" - cara Discord referensiin file yang
            // di-ATTACH ke PESAN YANG SAMA dari dalam embed (bukan link CDN
            // eksternal yang punya expiry - lihat buildAttachmentFile di atas).
            embed.setImage(`attachment://${attachmentResult.filename}`);
        } else {
            // Bukan gambar (mp3/mp4/dll) - embed.setImage nggak bisa render
            // tipe ini, tapi filenya TETAP ke-attach langsung ke pesan (lihat
            // pemanggil), jadi Discord otomatis nampilin player/preview
            // native-nya sendiri di bawah embed. Field ini cuma penanda nama filenya.
            embed.addFields({ name: "📎 Attachment", value: attachmentResult.filename });
        }
    }

    return embed;
}

/** Hitung ulang jumlah reaksi yang ELIGIBLE (bukan cuma reaction.count Discord mentah) - lihat aturan self-star & bot-reactor di bawah. */
// Picker dashboard dan Discord bisa beda soal "variation selector" (U+FE0F).
const normalizeEmoji = (value) => String(value ?? "").replace(/\uFE0F/g, "");

// users.fetch() maksimal 100 per panggilan.
async function fetchReactionUsers(reaction) {
    const users = [];
    let after;
    for (let page = 0; page < 10; page++) {
        const batch = await reaction.users.fetch({ limit: 100, after });
        users.push(...batch.values());
        if (batch.size < 100) break;
        after = batch.lastKey();
    }
    return users;
}

// Jangan menyalin isi channel NSFW/private ke channel yang lebih terbuka.
function wouldLeak(source, target) {
    if (source.nsfw && !target.nsfw) return true;
    const everyone = source.guild.roles.everyone;
    const canView = (channel) => channel.permissionsFor(everyone)?.has(PermissionFlagsBits.ViewChannel);
    return !canView(source) && !!canView(target);
}

// Dua reaksi yang datang bersamaan tidak boleh membuat dua post.
const locks = new Map();
function withLock(key, task) {
    const next = (locks.get(key) || Promise.resolve()).catch(() => {}).then(task);
    locks.set(key, next);
    return next.finally(() => { if (locks.get(key) === next) locks.delete(key); });
}

async function countEligibleStars(reaction, message, settings) {
    const reactedUsers = await fetchReactionUsers(reaction);
    let count = 0;
    for (const reactUser of reactedUsers) {
        if (settings.ignoreBotChannels && reactUser.bot) continue; // "ignoreBotChannels" = jangan hitung reaksi dari akun bot
        if (!settings.allowSelfStar && reactUser.id === message.author.id) continue;
        count++;
    }
    return count;
}

/**
 * Dipanggil bot.js untuk SETIAP event MessageReactionAdd MAUPUN
 * MessageReactionRemove (dua-duanya, listener yang sama - lihat bot.js) -
 * jumlah bintang selalu dihitung ULANG dari nol tiap kali reaksi berubah
 * (nggak pernah nyimpen counter terpisah yang bisa nggak sinkron), jadi
 * logic-nya SAMA PERSIS berlaku dua arah tanpa perlu cabang add/remove
 * terpisah:
 * - Belum pernah diposting & sekarang >= threshold -> posting baru.
 * - Sudah diposting & masih >= threshold -> update angka doang.
 * - Sudah diposting TAPI sekarang < threshold (ini yang PALING SERING
 *   kejadian dari reaction REMOVE) -> pesan starboard-nya DIHAPUS & status
 *   posted-nya direset.
 * - Belum diposting & masih < threshold -> nggak ngapa-ngapain.
 */
async function handleStarboardReaction(reaction, user) {
    return withLock(reaction.message.id, () => processReaction(reaction, user));
}

async function processReaction(reaction, user) {
    try {
        if (reaction.partial) await reaction.fetch();
        if (reaction.message.partial) await reaction.message.fetch();
    } catch (error) {
        console.log("[STARBOARD] Gagal fetch partial reaction/message:", error.message);
        return;
    }

    const message = reaction.message;
    if (!message.guild || user.bot) return;

    const guildId = message.guildId;
    const enabled = await isFeatureEnabled(guildId, "starboard_enabled");
    if (!enabled) return;

    const settings = await getStarboardSettings(guildId);
    if (!settings.channelId) return; // belum dikonfigurasi

    if (normalizeEmoji(reaction.emoji.name) !== normalizeEmoji(settings.emoji)) return;

    const blacklistedChannels = Array.isArray(settings.blacklistedChannels) ? settings.blacklistedChannels : [];
    if (blacklistedChannels.includes(message.channelId)) return;

    const blacklistedRoles = Array.isArray(settings.blacklistedRoles) ? settings.blacklistedRoles : [];
    if (blacklistedRoles.length > 0 && message.member) {
        const authorHasBlacklistedRole = message.member.roles.cache.some((role) => blacklistedRoles.includes(role.id));
        if (authorHasBlacklistedRole) return;
    }

    if (!message.author || message.author.bot === undefined) return; // pesan nggak valid/nggak lengkap

    const starCount = await countEligibleStars(reaction, message, settings);
    const existing = await getPostedRecord(guildId, message.id);
    const threshold = Number(settings.threshold || 3);

    const starboardChannel = message.guild.channels.cache.get(settings.channelId);
    if (!starboardChannel) return;
    if (message.channelId !== starboardChannel.id && wouldLeak(message.channel, starboardChannel)) return;

    if (existing) {
        if (starCount < threshold) {
            // Bintang sudah turun di bawah syarat (biasanya gara-gara reaksi
            // dicabut) - pesan starboard-nya dihapus, bukan cuma dibiarin
            // nunjukin angka yang udah nggak valid lagi.
            try {
                const starboardMessage = await starboardChannel.messages.fetch(existing.starboardMessageId);
                await starboardMessage.delete();
            } catch (error) {
                console.log("[STARBOARD] Gagal hapus pesan starboard (mungkin udah kehapus manual):", error.message);
            }
            await clearPosted(guildId, message.id);
            return;
        }

        // Masih >= threshold - tinggal update angka bintangnya di pesan yang sama.
        try {
            const starboardMessage = await starboardChannel.messages.fetch(existing.starboardMessageId);
            const embed = EmbedBuilder.from(starboardMessage.embeds[0])
                .setFooter({ text: `${settings.emoji} ${starCount} | #${message.channel.name}` });
            await starboardMessage.edit({ embeds: [embed] });
        } catch (error) {
            console.log("[STARBOARD] Gagal update pesan starboard:", error.message);
        }
        return;
    }

    if (starCount < threshold) return;

    const attachmentResult = await buildAttachmentFile(pickSmallestEligibleAttachment(message));
    const embed = buildStarboardEmbed(reaction.client, message, starCount, settings.emoji, attachmentResult);

    try {
        const sent = await starboardChannel.send({
            embeds: [embed],
            files: attachmentResult ? [attachmentResult.file] : []
        });
        await markPosted(guildId, message.id, { starboardMessageId: sent.id });
    } catch (error) {
        console.log("[STARBOARD] Gagal kirim pesan starboard:", error.message);
    }
}

module.exports = { handleStarboardReaction };
