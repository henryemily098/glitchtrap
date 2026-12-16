const { EmbedBuilder } = require("discord.js");
const { reply, errorEmbed } = require("../../utils/commandHelper");
const { listRewards } = require("../../utils/leveling");
const { t } = require("../../utils/i18n");

module.exports = {
    data: {
        name: "level-rewards-list",
        description: "Lihat semua role reward level yang dikonfigurasi",
        featureFlag: "leveling_enabled"
    },
    async run(source, args, type, lang) {
        let rewards;
        try {
            rewards = await listRewards(source.guildId);
        } catch (error) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "leveling.backendError"))] });
        }

        if (!rewards || rewards.length === 0) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "leveling.rewards.listEmpty"))] });
        }

        const description = rewards
            .map((r) => t(lang, "leveling.rewards.listEntry", { level: r.level, roleId: r.roleId }))
            .join("\n");

        const embed = new EmbedBuilder()
            .setColor(source.client.color || "#e4b400")
            .setTitle(t(lang, "leveling.rewards.listTitle"))
            .setDescription(description);

        return reply(source, type, { embeds: [embed] });
    }
};
