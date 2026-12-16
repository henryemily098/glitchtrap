const { EmbedBuilder } = require("discord.js");
const { reply, errorEmbed } = require("../../utils/commandHelper");
const { getEnabledMinigames, TYPE_EMOJI } = require("../../utils/minigames");
const { t } = require("../../utils/i18n");

module.exports = {
    data: {
        name: "minigames",
        description: "Lihat daftar minigame yang bisa dimainkan",
        featureFlag: "minigames_enabled"
    },
    async run(source, args, type, lang) {
        // Diperhitungkan per-guild: game yang di-disable admin server ini
        // TIDAK akan muncul di daftar.
        const games = await getEnabledMinigames(source.guildId);

        if (games.length === 0) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "minigames.list.empty"))] });
        }

        const description = games
            .map((game) => `${TYPE_EMOJI[game.type] ?? "🕹️"} **${game.name}** \`(${game.id})\`\n${game.description}`)
            .join("\n\n");

        const embed = new EmbedBuilder()
            .setColor(source.client.color || "#e4b400")
            .setTitle(t(lang, "minigames.list.title"))
            .setDescription(description)
            .setFooter({ text: t(lang, "minigames.list.footer") });

        return reply(source, type, { embeds: [embed] });
    }
};
