const { EmbedBuilder } = require("discord.js");
const { reply, errorEmbed } = require("../../utils/commandHelper");
const { internalRequest } = require("../../utils/backendClient");
const { t } = require("../../utils/i18n");

const DASHBOARD_URL = process.env.DASHBOARD_URL || "http://localhost:3000";

module.exports = {
    data: {
        name: "leaderboard",
        description: "View the top 10 leveling leaderboard in this server",
        featureFlag: "leveling_enabled"
    },
    async run(source, args, type, lang) {
        let bundle;
        try {
            // Endpoint internal dipakai (bukan public) supaya bot tidak perlu
            // keluar-masuk lewat public API buat data yang sudah dia punya
            // akses penuhnya - tapi hasilnya tetap sama datanya dengan yang
            // publik lihat di /leaderboard/:id.
            bundle = await internalRequest(`/api/v1/public/leveling/${source.guildId}?page=0&size=10`);
        } catch (error) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "leveling.backendError"))] });
        }

        if (!bundle || !bundle.leaderboard || bundle.leaderboard.length === 0) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "leveling.leaderboard.empty"))] });
        }

        const description = bundle.leaderboard
            .map((row, i) => `**#${i + 1}** <@${row.userId}> - Level **${row.level}** (${row.xp.toLocaleString()} XP)`)
            .join("\n");

        const embed = new EmbedBuilder()
            .setColor(source.client.color || "#e4b400")
            .setTitle(t(lang, "leveling.leaderboard.title", { guildName: bundle.guildName, count: bundle.leaderboard.length }))
            .setDescription(description)
            .setFooter({ text: t(lang, "leveling.leaderboard.viewFull") + `: ${DASHBOARD_URL}/leaderboard/${source.guildId}` });

        if (bundle.guildIcon) embed.setThumbnail(bundle.guildIcon);

        return reply(source, type, { embeds: [embed] });
    }
};
