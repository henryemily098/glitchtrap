const { EmbedBuilder, AttachmentBuilder } = require("discord.js");
const { isFeatureEnabled, getWelcomeSettings } = require("./guildConfig");
const { resolveMediaUrl } = require("./mediaUrl");
const { generateCardImage } = require("./welcomeCard");

const DEFAULT_COLOR = "#9333ea";

function replaceVariables(str, member) {
    if (!str) return "";
    // Jaga-jaga: kalau value dari settings ternyata bukan string murni
    // (mis. kesimpen sebagai number/boolean gara-gara sesuatu di upstream),
    // String() coercion di sini jauh lebih aman daripada langsung manggil
    // .replaceAll() ke value yang bukan string (yang bakal throw
    // "str.replaceAll is not a function" dan bikin generateCardImage gagal
    // total tanpa pesan yang jelas kenapanya).
    return String(str)
        .replaceAll("{user.username}", member.user.username)
        .replaceAll("{user.mention}", `<@${member.id}>`)
        .replaceAll("{count}", member.guild.memberCount.toLocaleString());
}

/** Bangun embed buat mode "embed" doang - mode "card" ditangani terpisah lewat buildCardAttachment() (attachment gambar, BUKAN embed - lihat welcomeCard.js). */
function buildEmbed(client, settings, prefix, member) {
    const embed = new EmbedBuilder().setColor(settings[`${prefix}EmbedColor`] || client.color || DEFAULT_COLOR);

    const authorName = replaceVariables(settings[`${prefix}EmbedAuthorName`], member);
    const authorIcon = resolveMediaUrl(settings[`${prefix}EmbedAuthorIcon`]);
    if (authorName || authorIcon) {
        embed.setAuthor({
            name: authorName || "\u200b",
            url: settings[`${prefix}EmbedAuthorUrl`] || undefined,
            iconURL: authorIcon || undefined
        });
    }

    const title = replaceVariables(settings[`${prefix}EmbedTitle`], member);
    if (title) embed.setTitle(title);

    const desc = replaceVariables(settings[`${prefix}EmbedDesc`], member);
    if (desc) embed.setDescription(desc);

    const thumbnail = resolveMediaUrl(settings[`${prefix}EmbedThumbnail`]);
    if (thumbnail) embed.setThumbnail(thumbnail);

    const image = resolveMediaUrl(settings[`${prefix}EmbedImage`]);
    if (image) embed.setImage(image);

    const footerText = replaceVariables(settings[`${prefix}EmbedFooterText`], member);
    const footerIcon = resolveMediaUrl(settings[`${prefix}EmbedFooterIcon`]);
    if (footerText || footerIcon) {
        embed.setFooter({ text: footerText || "\u200b", iconURL: footerIcon || undefined });
    }

    const fields = Array.isArray(settings[`${prefix}EmbedFields`]) ? settings[`${prefix}EmbedFields`] : [];
    const validFields = fields
        .filter((f) => f && f.name && f.value)
        .slice(0, 25)
        .map((f) => ({ name: replaceVariables(f.name, member), value: replaceVariables(f.value, member), inline: !!f.inline }));
    if (validFields.length > 0) embed.addFields(validFields);

    return embed;
}

/**
 * Bangun attachment gambar buat mode "card" - render lewat Canvas
 * (welcomeCard.js), PERSIS niat "Attachment Image Card" (nama fiturnya aja
 * udah "Attach", bukan "Embed" - dua hal yang beda di Discord). Kalau
 * generate gambarnya gagal karena alasan apa pun (mis. background URL rusak
 * total), return null - caller tetap kirim `content`-nya, cuma tanpa card
 * (fail-safe, jangan sampai member baru nggak dapet welcome message sama
 * sekali gara-gara rendering gambar doang yang error).
 */
async function buildCardAttachment(settings, prefix, member, filenamePrefix) {
    try {
        const buffer = await generateCardImage({
            bgUrl: resolveMediaUrl(settings[`${prefix}CardBg`]),
            mainText: replaceVariables(settings[`${prefix}Text`], member),
            subtext: replaceVariables(settings[`${prefix}Subtext`], member),
            textColor: settings[`${prefix}TextColor`],
            subtextColor: settings[`${prefix}SubtextColor`]
        });
        return new AttachmentBuilder(buffer, { name: `${filenamePrefix}-card.png` });
    } catch (error) {
        // PENTING: log error UTUH (bukan cuma .message) - error.message doang
        // sering nyembunyiin info penting kayak error.code (mis.
        // ERR_DLOPEN_FAILED kalau native binding @napi-rs/canvas gagal
        // dimuat buat platform/arch yang salah) atau stack trace yang
        // nunjukin PERSIS baris mana di welcomeCard.js yang gagal.
        console.log(`[WELCOME][CARD] Gagal generate ${filenamePrefix} card, kirim tanpa attachment:`, error);
        return null;
    }
}

async function sendAndMaybeDm(member, settings, prefix, channel) {
    const content = replaceVariables(settings[`${prefix}Content`], member);
    const messageType = settings[`${prefix}MessageType`] || "card";

    const payload = { content: content || undefined };
    if (messageType === "card") {
        const attachment = await buildCardAttachment(settings, prefix, member, prefix);
        if (attachment) payload.files = [attachment];
    } else {
        payload.embeds = [buildEmbed(member.client, settings, prefix, member)];
    }

    if (channel) {
        await channel.send(payload).catch((error) => console.log("[WELCOME] Gagal kirim pesan ke channel:", error.message));
    }

    // enableDM cuma field milik tab Welcome (join), goodbye nggak punya opsi ini
    // (member sudah keluar server, DM balasan goodbye kurang relevan).
    if (prefix === "welcome" && settings.enableDM) {
        await member.send(payload).catch(() => {
            // DM ketutup itu kejadian normal (banyak user matiin DM dari
            // member server), nggak perlu di-log sebagai error.
        });
    }
}

async function handleMemberAdd(member) {
    if (member.user.bot) return;

    const guildId = member.guild.id;
    const enabled = await isFeatureEnabled(guildId, "welcome_enabled");
    if (!enabled) return; // saklar UMUM (Configuration page) - matiin ini, matiin SEMUANYA (welcome+goodbye+role-assign)

    const settings = await getWelcomeSettings(guildId);

    // Saklar LOKAL per-sub-fitur (di tab Role Assign masing-masing) - INDEPEN
    // dari saklar umum & dari saklar welcomeEnabled di bawah. Alasannya: bisa
    // aja user CUMA butuh auto-role-nya doang tanpa mau ada pesan welcome,
    // atau sebaliknya - jadi field belum pernah di-set (undefined/null, guild
    // lama sebelum fitur ini ada) DIANGGAP enabled by default (cuma `false`
    // eksplisit yang mematikan), supaya guild yang sudah pernah konfigurasi
    // sebelum fitur toggle lokal ini ada nggak tiba-tiba "mati" sendiri.
    const roleAssignEnabled = settings.roleAssignEnabled !== false;
    if (roleAssignEnabled) {
        const autoRoles = Array.isArray(settings.autoRoles) ? settings.autoRoles : [];
        for (const roleId of autoRoles) {
            await member.roles.add(roleId).catch((error) =>
                console.log(`[WELCOME] Gagal assign auto-role ${roleId} ke ${member.id}:`, error.message)
            );
        }
    }

    const welcomeEnabled = settings.welcomeEnabled !== false;
    if (!welcomeEnabled) return;

    if (!settings.welcomeChannelId) return;
    const channel = member.guild.channels.cache.get(settings.welcomeChannelId);
    await sendAndMaybeDm(member, settings, "welcome", channel);
}

async function handleMemberRemove(member) {
    if (member.user?.bot) return;

    const guildId = member.guild.id;
    const enabled = await isFeatureEnabled(guildId, "welcome_enabled");
    if (!enabled) return; // saklar UMUM (Configuration page)

    const settings = await getWelcomeSettings(guildId);

    // Saklar LOKAL tab Goodbye - lihat catatan roleAssignEnabled di
    // handleMemberAdd, prinsipnya sama (default enabled kalau belum pernah di-set).
    const goodbyeEnabled = settings.goodbyeEnabled !== false;
    if (!goodbyeEnabled) return;

    if (!settings.goodbyeChannelId) return;
    const channel = member.guild.channels.cache.get(settings.goodbyeChannelId);
    await sendAndMaybeDm(member, settings, "goodbye", channel);
}

module.exports = { handleMemberAdd, handleMemberRemove };
