const { PermissionFlagsBits } = require("discord.js");
const { reply, errorEmbed } = require("../../utils/commandHelper");
const { resolveTargetMember, resolveReason, canModerate, sendModLog, moderationEmbed } = require("../../utils/moderationHelper");
const { t } = require("../../utils/i18n");

module.exports = {
    data: {
        name: "untimeout",
        description: "Hapus timeout dari user",
        featureFlag: "moderation_enabled",
        aliases: ["unmute"],
        options: [
            { name: "user", description: "User yang timeout-nya mau dihapus", type: 6, required: true },
            { name: "reason", description: "Alasan", type: 3, required: false }
        ]
    },
    async run(source, args, type, lang) {
        const guild = source.guild;
        const { member: targetMember, userId, error } = await resolveTargetMember(source, args, type, lang);
        if (!userId) return reply(source, type, { embeds: [errorEmbed(source.client, error)] });
        if (!targetMember) return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "common.userNotInGuild"))] });
        if (!targetMember.isCommunicationDisabled()) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "moderation.untimeout.notTimedOut"))] });
        }

        const reason = resolveReason(source, args, type, 1, lang);
        const invokerMember = source.member;
        const botMember = await guild.members.fetchMe();

        const check = await canModerate({
            guild, invokerMember, targetMember, botMember,
            requiredPermission: PermissionFlagsBits.ModerateMembers, lang
        });
        if (!check.ok) return reply(source, type, { embeds: [errorEmbed(source.client, check.reason)] });

        try {
            await targetMember.timeout(null, reason);
        } catch (err) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "moderation.untimeout.failed"))] });
        }

        const logEmbed = moderationEmbed("#2ecc71", t(lang, "moderation.untimeout.logTitle"), [
            { name: t(lang, "moderation.field.target"), value: `<@${userId}> (${userId})` },
            { name: t(lang, "moderation.field.moderator"), value: `<@${invokerMember.id}>` },
            { name: t(lang, "moderation.field.reason"), value: reason }
        ]);
        sendModLog(source.client, guild.id, logEmbed);

        return reply(source, type, { embeds: [logEmbed] });
    }
};
