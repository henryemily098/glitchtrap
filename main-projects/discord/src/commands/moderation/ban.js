const { PermissionFlagsBits } = require("discord.js");
const { reply, errorEmbed } = require("../../utils/commandHelper");
const { resolveTargetMember, resolveReason, canModerate, notifyTarget, sendModLog, moderationEmbed } = require("../../utils/moderationHelper");
const { t } = require("../../utils/i18n");
const { cancelTempBan } = require("../../utils/tempBans");

module.exports = {
    data: {
        name: "ban",
        description: "Ban a user from the server",
        featureFlag: "moderation_enabled",
        options: [
            { name: "user", description: "User to ban", type: 6, required: true },
            { name: "reason", description: "Reason for the ban", type: 3, required: false },
            { name: "delete_days", description: "Delete messages from the last X days (0-7)", type: 4, required: false }
        ]
    },
    async run(source, args, type, lang) {
        const guild = source.guild;
        const { member: targetMember, userId, error } = await resolveTargetMember(source, args, type, lang);
        if (!userId) return reply(source, type, { embeds: [errorEmbed(source.client, error)] });

        const reason = resolveReason(source, args, type, 1, lang);
        const deleteDays = type === "interaction"
            ? (source.options.getInteger("delete_days") ?? 0)
            : 0;

        const invokerMember = source.member;
        const botMember = await guild.members.fetchMe();

        const check = await canModerate({
            guild, invokerMember, targetMember, botMember,
            requiredPermission: PermissionFlagsBits.BanMembers, lang
        });
        if (!check.ok) return reply(source, type, { embeds: [errorEmbed(source.client, check.reason)] });

        if (targetMember) {
            await notifyTarget(targetMember.user, moderationEmbed("#e74c3c", t(lang, "moderation.ban.dmTitle"), [
                { name: t(lang, "moderation.field.server"), value: guild.name },
                { name: t(lang, "moderation.field.reason"), value: reason }
            ]));
        }

        try {
            await guild.members.ban(userId, {
                reason,
                deleteMessageSeconds: Math.max(0, Math.min(7, deleteDays)) * 86400
            });
        } catch (err) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "moderation.ban.failed"))] });
        }

        // Ban manual itu permanen: jadwal unban otomatis yang lama dibatalkan.
        await cancelTempBan(guild.id, userId);

        const logEmbed = moderationEmbed("#e74c3c", t(lang, "moderation.ban.logTitle"), [
            { name: t(lang, "moderation.field.target"), value: `<@${userId}> (${userId})` },
            { name: t(lang, "moderation.field.moderator"), value: `<@${invokerMember.id}>` },
            { name: t(lang, "moderation.field.reason"), value: reason }
        ]);
        sendModLog(source.client, guild.id, logEmbed);

        return reply(source, type, { embeds: [logEmbed] });
    }
};
