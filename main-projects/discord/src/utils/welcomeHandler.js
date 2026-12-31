const { EmbedBuilder, AttachmentBuilder } = require("discord.js");
const { isFeatureEnabled, getWelcomeSettings } = require("./guildConfig");
const { resolveMediaUrl, resolveImageSource } = require("./mediaUrl");
const { isAutoAssignableRole } = require("./roleSync");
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
const httpUrl = (value) => (/^https?:\/\/\S+$/i.test(value || "") ? value : undefined);
const hexColor = (value) => (/^#?[0-9a-f]{6}$/i.test(value || "") ? `#${value.replace("#", "")}` : null);
const clip = (value, max) => value.slice(0, max);

function buildEmbed(client, settings, prefix, member) {
    // Nilai dari dashboard disaring dulu: warna/URL/panjang yang tidak valid
    // membuat EmbedBuilder melempar error dan pesan tidak terkirim sama sekali.
    const embed = new EmbedBuilder().setColor(hexColor(settings[`${prefix}EmbedColor`]) || client.color || DEFAULT_COLOR);

    const authorName = clip(replaceVariables(settings[`${prefix}EmbedAuthorName`], member), 256);
    const authorIcon = resolveMediaUrl(settings[`${prefix}EmbedAuthorIcon`]);
    if (authorName || authorIcon) {
        embed.setAuthor({
            name: authorName || "\u200b",
            url: httpUrl(settings[`${prefix}EmbedAuthorUrl`]),
            iconURL: authorIcon || undefined
        });
    }

    const title = clip(replaceVariables(settings[`${prefix}EmbedTitle`], member), 256);
    if (title) embed.setTitle(title);

    const desc = clip(replaceVariables(settings[`${prefix}EmbedDesc`], member), 4096);
    if (desc) embed.setDescription(desc);

    const thumbnail = resolveMediaUrl(settings[`${prefix}EmbedThumbnail`]);
    if (thumbnail) embed.setThumbnail(thumbnail);

    const image = resolveMediaUrl(settings[`${prefix}EmbedImage`]);
    if (image) embed.setImage(image);

    const footerText = clip(replaceVariables(settings[`${prefix}EmbedFooterText`], member), 2048);
    const footerIcon = resolveMediaUrl(settings[`${prefix}EmbedFooterIcon`]);
    if (footerText || footerIcon) {
        embed.setFooter({ text: footerText || "\u200b", iconURL: footerIcon || undefined });
    }

    const fields = Array.isArray(settings[`${prefix}EmbedFields`]) ? settings[`${prefix}EmbedFields`] : [];
    const validFields = fields
        .filter((f) => f && f.name && f.value)
        .slice(0, 25)
        .map((f) => ({
            name: clip(replaceVariables(f.name, member), 256),
            value: clip(replaceVariables(f.value, member), 1024),
            inline: !!f.inline
        }));
    if (validFields.length > 0) embed.addFields(validFields);

    // Discord menolak embed yang cuma berisi warna.
    if (!authorName && !title && !desc && !thumbnail && !image && !footerText && validFields.length === 0) {
        embed.setDescription("\u200b");
    }
    return embed;
}

async function buildCardAttachment(settings, prefix, member, filenamePrefix) {
    try {
        const buffer = await generateCardImage({
            background: resolveImageSource(settings[`${prefix}CardBg`]),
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

    // Hanya member yang bersangkutan dan role yang ditulis admin di template
    // yang boleh ter-ping (bukan @everyone dari nama user, misalnya).
    const template = String(settings[`${prefix}Content`] ?? "");
    const roles = [...template.matchAll(/<@&(\d+)>/g)].map((match) => match[1]);
    const payload = {
        content: content.slice(0, 2000) || undefined,
        allowedMentions: { users: [member.id], roles: [...new Set(roles)].slice(0, 100) }
    };
    if (messageType === "card") {
        const attachment = await buildCardAttachment(settings, prefix, member, prefix);
        if (attachment) payload.files = [attachment];
    } else if (messageType === "embed") {
        payload.embeds = [buildEmbed(member.client, settings, prefix, member)];
    }

    // Mode "none" tanpa teks konten sama sekali akan ditolak Discord (empty message).
    if (!payload.content && !payload.files?.length && !payload.embeds?.length) {
        return;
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
        const botMember = autoRoles.length ? await member.guild.members.fetchMe() : null;
        for (const roleId of autoRoles) {
            if (!isAutoAssignableRole(member.guild.roles.cache.get(roleId), botMember)) {
                console.log(`[WELCOME] Auto-role ${roleId} dilewati (tidak ada, di atas bot, atau role Administrator)`);
                continue;
            }
            await member.roles.add(roleId, "Auto-role").catch((error) =>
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
