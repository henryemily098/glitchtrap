const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    MessageFlags
} = require("discord.js");
const { internalRequest } = require("./backendClient");
const { isModerator } = require("./moderationHelper");

const CONFIG_CACHE_TTL_MS = 60_000;
const MAX_BUFFER_MESSAGES = 8;
const USER_ALERT_COOLDOWN_MS = 90_000;
const WATCH_WINDOW_MS = 2 * 60 * 60 * 1000; // 2 jam pantau lanjutan setelah DISMISSED
const CHECK_DEBOUNCE_MS = 4_000;

const configCache = new Map(); // guildId -> { fetchedAt, data }
const channelBuffers = new Map(); // channelId -> Array<{ userId, username, content, ts }>
const userCooldowns = new Map(); // `${guildId}:${userId}` -> timestamp
const watchWindows = new Map(); // `${guildId}:${userId}` -> expiresAt
const pendingChannelTimers = new Map(); // channelId -> Timeout

async function getAiConfig(guildId) {
    const cached = configCache.get(guildId);
    if (cached && Date.now() - cached.fetchedAt < CONFIG_CACHE_TTL_MS) {
        return cached.data;
    }
    try {
        const data = await internalRequest(`/api/v1/internal/ai-moderation/${guildId}/config`);
        configCache.set(guildId, { fetchedAt: Date.now(), data });
        return data;
    } catch {
        return null;
    }
}

function isInWatchWindow(guildId, userId) {
    const key = `${guildId}:${userId}`;
    const expiresAt = watchWindows.get(key);
    if (!expiresAt) return false;
    if (Date.now() > expiresAt) {
        watchWindows.delete(key);
        return false;
    }
    return true;
}

function markWatchWindow(guildId, userId) {
    if (!guildId || !userId) return;
    watchWindows.set(`${guildId}:${userId}`, Date.now() + WATCH_WINDOW_MS);
}

function pushToBuffer(channelId, message) {
    const text = (message.content || "").trim();
    if (!text) return;
    let buf = channelBuffers.get(channelId);
    if (!buf) {
        buf = [];
        channelBuffers.set(channelId, buf);
    }
    buf.push({
        userId: message.author.id,
        username: message.author.username || message.member?.displayName || "User",
        content: text.slice(0, 500),
        ts: Date.now()
    });
    if (buf.length > MAX_BUFFER_MESSAGES) {
        buf.splice(0, buf.length - MAX_BUFFER_MESSAGES);
    }
}

function buildAlertComponents(alertId, targetUserId, status) {
    const row = new ActionRowBuilder();
    if (status === "DISMISSED") {
        row.addComponents(
            new ButtonBuilder()
                .setCustomId(`ai_mod:reopen:${alertId}:${targetUserId}`)
                .setLabel("Buka Kembali")
                .setStyle(ButtonStyle.Primary)
        );
    } else {
        row.addComponents(
            new ButtonBuilder()
                .setCustomId(`ai_mod:dismiss:${alertId}:${targetUserId}`)
                .setLabel("Tandai Aman")
                .setStyle(ButtonStyle.Secondary)
        );
    }
    row.addComponents(
        new ButtonBuilder()
            .setCustomId(`ai_mod:timeout:${alertId}:${targetUserId}`)
            .setLabel("Timeout 1j")
            .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
            .setCustomId(`ai_mod:ban:${alertId}:${targetUserId}`)
            .setLabel("Ban")
            .setStyle(ButtonStyle.Danger)
    );
    return [row];
}

function buildAlertEmbed(result, message, includeSnippet) {
    const isHigh = result.riskLevel === "HIGH_RISK";
    const color = isHigh ? 0xef4444 : 0xf59e0b;
    const titlePrefix = result.escalatedFromDismissed
        ? "🚨 [RE-OPENED / ESCALATED]"
        : isHigh
        ? "🚨 HIGH RISK ALERT"
        : "⚠️ EARLY WARNING";

    const fields = [
        { name: "Kategori", value: `\`${result.category || "general"}\``, inline: true },
        { name: "Confidence", value: `**${result.confidence ?? 0}%**`, inline: true },
        { name: "Status", value: `\`${result.status || "OPEN"}\``, inline: true },
        {
            name: "Pihak Terindikasi",
            value: `<@${result.targetUserId}> (\`${result.targetUserId}\`)`,
            inline: true
        },
        { name: "Channel", value: `<#${message.channelId}>`, inline: true }
    ];

    if (result.otherUserId) {
        fields.push({
            name: "Lawan Bicara",
            value: `<@${result.otherUserId}> (\`${result.otherUserId}\`)`,
            inline: true
        });
    }

    if (result.escalatedFromDismissed && result.previousDismissedBy) {
        fields.push({
            name: "Riwayat Sebelumnya",
            value: `Sempat ditandai aman oleh **${result.previousDismissedBy}** (Alert #${result.previousAlertId}). Kini terdeteksi peningkatan risiko.`,
            inline: false
        });
    }

    if (includeSnippet && message.content) {
        const snippet = message.content.length > 220
            ? `${message.content.slice(0, 220)}...`
            : message.content;
        fields.push({
            name: "Cuplikan Pesan Pemicu",
            value: `||${snippet.replace(/\|/g, "¦")}||`,
            inline: false
        });
    }

    fields.push({
        name: "Tautan",
        value: `[Lompat ke Pesan](${message.url})`,
        inline: false
    });

    return new EmbedBuilder()
        .setColor(color)
        .setTitle(`${titlePrefix} — AI Moderation`)
        .setDescription(result.summary || "Terdeteksi percakapan yang mengarah ke topik sensitif.")
        .addFields(fields)
        .setFooter({ text: `Alert #${result.alertId} • Glitchtrap AI Early Warning` })
        .setTimestamp();
}

async function runCheckForMessage(client, message, config) {
    const guildId = message.guildId;
    const channelId = message.channelId;
    const buf = channelBuffers.get(channelId);
    if (!buf || buf.length === 0) return;

    const cooldownKey = `${guildId}:${message.author.id}`;
    const lastAlert = userCooldowns.get(cooldownKey);
    const inWatch = isInWatchWindow(guildId, message.author.id);
    // Saat di watch window, cooldown diperpendek supaya eskalasi segera tertangkap
    const minCooldown = inWatch ? 20_000 : USER_ALERT_COOLDOWN_MS;
    if (lastAlert && Date.now() - lastAlert < minCooldown) return;

    let result;
    try {
        result = await internalRequest(`/api/v1/internal/ai-moderation/${guildId}/check`, {
            method: "POST",
            body: {
                channelId,
                messageId: message.id,
                messageUrl: message.url,
                inWatchWindow: inWatch,
                messages: buf.slice(-MAX_BUFFER_MESSAGES).map(({ userId, username, content }) => ({
                    userId,
                    username,
                    content
                }))
            }
        });
    } catch {
        return;
    }

    if (!result || !result.flagged) return;

    userCooldowns.set(cooldownKey, Date.now());

    // Aksi default (hanya jika admin memilih delete atau timeout)
    const defaultAction = result.defaultAction || "alert_only";
    if (defaultAction === "delete" || (defaultAction === "timeout" && result.riskLevel === "HIGH_RISK")) {
        await message.delete().catch(() => {});
    }
    if (defaultAction === "timeout" && result.riskLevel === "HIGH_RISK") {
        await message.member?.timeout(10 * 60 * 1000, `AI Moderation: ${result.category}`).catch(() => {});
    }

    const alertChannelId = result.alertChannelId || config.alertChannelId;
    if (!alertChannelId) return;

    const alertChannel =
        message.guild.channels.cache.get(alertChannelId) ||
        (await message.guild.channels.fetch(alertChannelId).catch(() => null));
    if (!alertChannel || !alertChannel.isTextBased()) return;

    const pingContent =
        result.riskLevel === "HIGH_RISK" && result.alertRoleId
            ? `<@&${result.alertRoleId}>`
            : undefined;

    const sent = await alertChannel
        .send({
            content: pingContent,
            embeds: [buildAlertEmbed(result, message, Boolean(result.includeSnippet))],
            components: buildAlertComponents(result.alertId, result.targetUserId, result.status)
        })
        .catch(() => null);

    if (sent) {
        internalRequest(`/api/v1/internal/ai-moderation/${guildId}/alerts/${result.alertId}/message`, {
            method: "PATCH",
            body: { alertMessageId: sent.id }
        }).catch(() => {});
    }
}

async function handleAiModerationMessage(client, message) {
    if (!message || !message.inGuild() || message.author?.bot) return;
    const text = (message.content || "").trim();
    if (text.length < 4) return;
    if (text.startsWith("/") || text.startsWith("!")) return;

    const config = await getAiConfig(message.guildId);
    if (!config || !config.enabled) return;

    const monitorChannels = Array.isArray(config.monitorChannels) ? config.monitorChannels : [];
    const ignoreChannels = Array.isArray(config.ignoreChannels) ? config.ignoreChannels : [];
    const ignoreRoles = Array.isArray(config.ignoreRoles) ? config.ignoreRoles : [];

    if (ignoreChannels.includes(message.channelId)) return;
    if (monitorChannels.length > 0 && !monitorChannels.includes(message.channelId)) return;
    if (ignoreRoles.length > 0 && message.member?.roles?.cache?.some((r) => ignoreRoles.includes(r.id))) {
        return;
    }

    pushToBuffer(message.channelId, message);

    // Debounce ringan per channel supaya burst chat dicek sebagai 1 konteks percakapan
    const existing = pendingChannelTimers.get(message.channelId);
    if (existing) clearTimeout(existing);
    const timer = setTimeout(() => {
        pendingChannelTimers.delete(message.channelId);
        runCheckForMessage(client, message, config).catch((err) => {
            console.log("[AI_MOD] Check failed:", err.message);
        });
    }, CHECK_DEBOUNCE_MS);
    pendingChannelTimers.set(message.channelId, timer);
}

async function handleAiModerationInteraction(interaction) {
    if (!interaction.isButton()) return false;
    const customId = interaction.customId || "";
    if (!customId.startsWith("ai_mod:")) return false;

    const parts = customId.split(":");
    const action = parts[1];
    const alertId = parts[2];
    const targetUserId = parts[3];

    if (!interaction.inGuild()) return true;
    const allowed = await isModerator(interaction.member, interaction.guild);
    if (!allowed) {
        await interaction.reply({
            content: "Hanya Moderator/Admin yang bisa menindak peringatan AI.",
            flags: MessageFlags.Ephemeral
        }).catch(() => {});
        return true;
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral }).catch(() => {});
    const guildId = interaction.guildId;
    const actorName = interaction.user?.username || "Moderator";
    let nextStatus = "OPEN";
    let replyMsg = "";

    if (action === "dismiss") {
        nextStatus = "DISMISSED";
        markWatchWindow(guildId, targetUserId);
        replyMsg = `✅ Alert #${alertId} ditandai aman. Bot tetap memantau percakapan selanjutnya (watch window 2 jam aktif).`;
    } else if (action === "reopen") {
        nextStatus = "REOPENED";
        replyMsg = `🔄 Alert #${alertId} dibuka kembali.`;
    } else if (action === "timeout") {
        const target = await interaction.guild.members.fetch(targetUserId).catch(() => null);
        if (!target) {
            await interaction.editReply("Member tidak ditemukan di server.").catch(() => {});
            return true;
        }
        await target.timeout(60 * 60 * 1000, `AI Moderation Alert #${alertId} by ${actorName}`).catch((e) => {
            replyMsg = `Gagal timeout member: ${e.message}`;
        });
        if (!replyMsg) {
            nextStatus = "ACTIONED";
            replyMsg = `⏳ <@${targetUserId}> telah di-timeout selama 1 jam.`;
        }
    } else if (action === "ban") {
        await interaction.guild.members.ban(targetUserId, {
            reason: `AI Moderation Alert #${alertId} by ${actorName}`
        }).catch((e) => {
            replyMsg = `Gagal ban member: ${e.message}`;
        });
        if (!replyMsg) {
            nextStatus = "ACTIONED";
            replyMsg = `🔨 <@${targetUserId}> telah di-ban dari server.`;
        }
    }

    if (["DISMISSED", "REOPENED", "ACTIONED"].includes(nextStatus)) {
        await internalRequest(`/api/v1/internal/ai-moderation/${guildId}/alerts/${alertId}/status`, {
            method: "POST",
            body: {
                status: nextStatus,
                actorId: interaction.user.id,
                actorName,
                note: `Actioned via Discord button: ${action}`
            }
        }).catch(() => {});

        await interaction.message
            .edit({
                components: buildAlertComponents(alertId, targetUserId, nextStatus)
            })
            .catch(() => {});
    }

    await interaction.editReply(replyMsg || "Selesai.").catch(() => {});
    return true;
}

module.exports = {
    handleAiModerationMessage,
    handleAiModerationInteraction
};
