const { EmbedBuilder } = require("discord.js");
const { reply, errorEmbed } = require("../../utils/commandHelper");
const { resolveTargetMember, isModerator } = require("../../utils/moderationHelper");
const { getWarnings } = require("../../utils/warnings");
const { t } = require("../../utils/i18n");

module.exports = {
    data: {
        name: "warnings",
        description: "Lihat daftar peringatan seorang user",
        featureFlag: "moderation_enabled",
        options: [
            { name: "user", description: "User yang mau dicek", type: 6, required: true }
        ]
    },
    async run(source, args, type, lang) {
        const guild = source.guild;
        const invokerMember = source.member;

        if (!(await isModerator(invokerMember, guild))) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "common.noPermissionInvoker"))] });
        }

        const { userId, error } = await resolveTargetMember(source, args, type, lang);
        if (!userId) return reply(source, type, { embeds: [errorEmbed(source.client, error)] });

        const warnings = await getWarnings(guild.id, userId);
        if (warnings.length === 0) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "moderation.warnings.none"))] });
        }

        const description = warnings
            .map((w, i) => `**${i + 1}.** ${w.reason} - <@${w.moderatorId}> (<t:${Math.floor(w.timestamp / 1000)}:R>)`)
            .join("\n");

        const embed = new EmbedBuilder()
            .setColor("#f39c12")
            .setTitle(t(lang, "moderation.warnings.title", { count: warnings.length }))
            .setDescription(description);

        return reply(source, type, { embeds: [embed] });
    }
};
