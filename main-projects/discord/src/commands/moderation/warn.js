const { PermissionFlagsBits } = require("discord.js");
const { reply, errorEmbed } = require("../../utils/commandHelper");
const { resolveTargetMember, resolveReason, canModerate, notifyTarget, sendModLog, moderationEmbed } = require("../../utils/moderationHelper");
const { addWarning } = require("../../utils/warnings");
const { getPunishmentRules } = require("../../utils/guildConfig");
const { t } = require("../../utils/i18n");
const { scheduleTempBan, cancelTempBan } = require("../../utils/tempBans");

const ACTION_PERMISSION = {
    TIMEOUT: PermissionFlagsBits.ModerateMembers,
    KICK: PermissionFlagsBits.KickMembers,
    BAN: PermissionFlagsBits.BanMembers
};

/**
 * Setelah warning baru ditambahkan, cek apakah jumlah warning user sekarang
 * pas match sama salah satu aturan eskalasi yang di-set admin di dashboard
 * (tabel guild_punishments, di-cache backend ke Redis). Kalau match, aksi
 * (timeout/kick/ban) dijalankan OTOMATIS - ini yang bikin sistem warning di
 * dashboard beneran "hidup", bukan cuma angka doang.
 */
// Durasi dari dashboard disimpan dalam DETIK.
const MAX_TIMEOUT_SECONDS = 28 * 24 * 60 * 60;

async function applyEscalationIfAny(guild, targetMember, botMember, warningCount) {
    const rules = await getPunishmentRules(guild.id);
    const rule = rules.find((r) => r.warningCount === warningCount);
    if (!rule || !targetMember) return null;

    const permission = ACTION_PERMISSION[rule.action];
    if (!permission || !botMember.permissions.has(permission)) return null;
    if (targetMember.roles.highest.position >= botMember.roles.highest.position) return null;

    const seconds = Number(rule.duration) || 0;
    const reason = `Auto-eskalasi: ${warningCount} warning`;

    try {
        if (rule.action === "TIMEOUT") {
            if (seconds <= 0) return null;
            // discord.js minta milidetik.
            await targetMember.timeout(Math.min(seconds, MAX_TIMEOUT_SECONDS) * 1000, reason);
        } else if (rule.action === "KICK") {
            await targetMember.kick(reason);
        } else if (rule.action === "BAN") {
            await guild.members.ban(targetMember.id, { reason });
            if (seconds > 0) await scheduleTempBan(guild.id, targetMember.id, seconds);
            else await cancelTempBan(guild.id, targetMember.id);
        }
        return rule;
    } catch (error) {
        console.log(`[MODERATION] Gagal jalanin auto-eskalasi guild ${guild.id}:`, error.message);
        return null;
    }
}

module.exports = {
    data: {
        name: "warn",
        description: "Beri peringatan ke user",
        featureFlag: "moderation_enabled",
        options: [
            { name: "user", description: "User yang mau diberi peringatan", type: 6, required: true },
            { name: "reason", description: "Alasan peringatan", type: 3, required: true }
        ]
    },
    async run(source, args, type, lang) {
        const guild = source.guild;
        const { member: targetMember, userId, error } = await resolveTargetMember(source, args, type, lang);
        if (!userId) return reply(source, type, { embeds: [errorEmbed(source.client, error)] });
        if (!targetMember) return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "common.userNotInGuild"))] });

        const reason = resolveReason(source, args, type, 1, lang);
        const invokerMember = source.member;
        const botMember = await guild.members.fetchMe();

        const check = await canModerate({
            guild, invokerMember, targetMember, botMember,
            requiredPermission: PermissionFlagsBits.ModerateMembers, lang
        });
        if (!check.ok) return reply(source, type, { embeds: [errorEmbed(source.client, check.reason)] });

        const warningList = await addWarning(guild.id, userId, invokerMember.id, reason);
        const warningCount = warningList.length;

        await notifyTarget(targetMember.user, moderationEmbed("#f39c12", t(lang, "moderation.warn.dmTitle"), [
            { name: t(lang, "moderation.field.server"), value: guild.name },
            { name: t(lang, "moderation.field.reason"), value: reason },
            { name: t(lang, "moderation.field.totalWarnings"), value: `${warningCount}` }
        ]));

        const escalated = await applyEscalationIfAny(guild, targetMember, botMember, warningCount);

        const fields = [
            { name: t(lang, "moderation.field.target"), value: `<@${userId}> (${userId})` },
            { name: t(lang, "moderation.field.moderator"), value: `<@${invokerMember.id}>` },
            { name: t(lang, "moderation.field.reason"), value: reason },
            { name: t(lang, "moderation.field.totalWarnings"), value: `${warningCount}` }
        ];
        if (escalated) {
            fields.push({ name: t(lang, "moderation.field.autoEscalation"), value: t(lang, "moderation.autoEscalationValue", { action: escalated.action }) });
        }

        const logEmbed = moderationEmbed("#f39c12", t(lang, "moderation.warn.logTitle"), fields);
        sendModLog(source.client, guild.id, logEmbed);

        return reply(source, type, { embeds: [logEmbed] });
    }
};
