const { PermissionFlagsBits } = require("discord.js");
const { getArg, reply, errorEmbed } = require("../../utils/commandHelper");
const { sendModLog, moderationEmbed, hasModPermission } = require("../../utils/moderationHelper");
const { cancelTempBan } = require("../../utils/tempBans");
const { t } = require("../../utils/i18n");

module.exports = {
    data: {
        name: "unban",
        description: "Cabut ban dari user (pakai user ID)",
        featureFlag: "moderation_enabled",
        options: [
            { name: "user_id", description: "ID user yang mau di-unban", type: 3, required: true },
            { name: "reason", description: "Alasan", type: 3, required: false }
        ]
    },
    async run(source, args, type, lang) {
        const guild = source.guild;
        const invokerMember = source.member;

        if (!(await hasModPermission(invokerMember, guild, PermissionFlagsBits.BanMembers))) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "common.noPermissionInvoker"))] });
        }
        const botMember = await guild.members.fetchMe();
        if (!botMember.permissions.has(PermissionFlagsBits.BanMembers)) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "common.noPermissionBot"))] });
        }

        const userId = (getArg(source, args, type, "user_id", 0) || "").replace(/[<@!>]/g, "");
        if (!/^\d{15,25}$/.test(userId)) return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "moderation.unban.needUserId"))] });

        const reason = type === "interaction"
            ? (source.options.getString("reason") || t(lang, "common.noReasonGiven"))
            : (args.slice(1).join(" ").trim() || t(lang, "common.noReasonGiven"));

        try {
            await guild.bans.remove(userId, reason);
        } catch (err) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "moderation.unban.failed"))] });
        }

        await cancelTempBan(guild.id, userId);

        const logEmbed = moderationEmbed("#2ecc71", t(lang, "moderation.unban.logTitle"), [
            { name: t(lang, "moderation.field.target"), value: `<@${userId}> (${userId})` },
            { name: t(lang, "moderation.field.moderator"), value: `<@${invokerMember.id}>` },
            { name: t(lang, "moderation.field.reason"), value: reason }
        ]);
        sendModLog(source.client, guild.id, logEmbed);

        return reply(source, type, { embeds: [logEmbed] });
    }
};
