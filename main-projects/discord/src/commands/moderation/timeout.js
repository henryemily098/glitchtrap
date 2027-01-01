const { PermissionFlagsBits } = require("discord.js");
const { reply, errorEmbed } = require("../../utils/commandHelper");
const { resolveTargetMember, canModerate, notifyTarget, sendModLog, moderationEmbed } = require("../../utils/moderationHelper");
const { t } = require("../../utils/i18n");

const MAX_TIMEOUT_MS = 28 * 24 * 60 * 60 * 1000; // batas maksimum Discord: 28 hari

/** Parse "10m", "1h", "2d", "30s" -> milidetik. Return null kalau format salah. */
function parseDuration(input) {
    const match = /^(\d+)\s*(s|m|h|d)$/i.exec((input || "").trim());
    if (!match) return null;
    const value = Number(match[1]);
    const unitMs = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }[match[2].toLowerCase()];
    return value * unitMs;
}

module.exports = {
    data: {
        name: "timeout",
        description: "Temporarily mute a user (timeout)",
        featureFlag: "moderation_enabled",
        aliases: ["mute"],
        options: [
            { name: "user", description: "User to timeout", type: 6, required: true },
            { name: "duration", description: "Duration, e.g. 10m / 1h / 2d (max 28d)", type: 3, required: true },
            { name: "reason", description: "Reason for the timeout", type: 3, required: false }
        ]
    },
    async run(source, args, type, lang) {
        const guild = source.guild;
        const { member: targetMember, userId, error } = await resolveTargetMember(source, args, type, lang);
        if (!userId) return reply(source, type, { embeds: [errorEmbed(source.client, error)] });
        if (!targetMember) return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "common.userNotInGuild"))] });

        const durationRaw = type === "interaction" ? source.options.getString("duration") : args[1];
        const durationMs = parseDuration(durationRaw);
        if (!durationMs || durationMs > MAX_TIMEOUT_MS) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "moderation.timeout.invalidDuration"))] });
        }

        const reason = type === "interaction"
            ? (source.options.getString("reason") || t(lang, "common.noReasonGiven"))
            : (args.slice(2).join(" ").trim() || t(lang, "common.noReasonGiven"));

        const invokerMember = source.member;
        const botMember = await guild.members.fetchMe();

        const check = await canModerate({
            guild, invokerMember, targetMember, botMember,
            requiredPermission: PermissionFlagsBits.ModerateMembers, lang
        });
        if (!check.ok) return reply(source, type, { embeds: [errorEmbed(source.client, check.reason)] });

        try {
            await targetMember.timeout(durationMs, reason);
        } catch (err) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "moderation.timeout.failed"))] });
        }

        await notifyTarget(targetMember.user, moderationEmbed("#f1c40f", t(lang, "moderation.timeout.dmTitle"), [
            { name: t(lang, "moderation.field.server"), value: guild.name },
            { name: t(lang, "moderation.field.duration"), value: durationRaw },
            { name: t(lang, "moderation.field.reason"), value: reason }
        ]));

        const logEmbed = moderationEmbed("#f1c40f", t(lang, "moderation.timeout.logTitle"), [
            { name: t(lang, "moderation.field.target"), value: `<@${userId}> (${userId})` },
            { name: t(lang, "moderation.field.moderator"), value: `<@${invokerMember.id}>` },
            { name: t(lang, "moderation.field.duration"), value: durationRaw },
            { name: t(lang, "moderation.field.reason"), value: reason }
        ]);
        sendModLog(source.client, guild.id, logEmbed);

        return reply(source, type, { embeds: [logEmbed] });
    }
};
