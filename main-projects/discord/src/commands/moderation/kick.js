const { PermissionFlagsBits } = require("discord.js");
const { reply, errorEmbed } = require("../../utils/commandHelper");
const { resolveTargetMember, resolveReason, canModerate, notifyTarget, sendModLog, moderationEmbed } = require("../../utils/moderationHelper");
const { t } = require("../../utils/i18n");

module.exports = {
    data: {
        name: "kick",
        description: "Kick a user from the server",
        featureFlag: "moderation_enabled",
        options: [
            { name: "user", description: "User to kick", type: 6, required: true },
            { name: "reason", description: "Reason for the kick", type: 3, required: false }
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
            requiredPermission: PermissionFlagsBits.KickMembers, lang
        });
        if (!check.ok) return reply(source, type, { embeds: [errorEmbed(source.client, check.reason)] });

        await notifyTarget(targetMember.user, moderationEmbed("#e67e22", t(lang, "moderation.kick.dmTitle"), [
            { name: t(lang, "moderation.field.server"), value: guild.name },
            { name: t(lang, "moderation.field.reason"), value: reason }
        ]));

        try {
            await targetMember.kick(reason);
        } catch (err) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "moderation.kick.failed"))] });
        }

        const logEmbed = moderationEmbed("#e67e22", t(lang, "moderation.kick.logTitle"), [
            { name: t(lang, "moderation.field.target"), value: `<@${userId}> (${userId})` },
            { name: t(lang, "moderation.field.moderator"), value: `<@${invokerMember.id}>` },
            { name: t(lang, "moderation.field.reason"), value: reason }
        ]);
        sendModLog(source.client, guild.id, logEmbed);

        return reply(source, type, { embeds: [logEmbed] });
    }
};
