const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const { reply, errorEmbed } = require("../../utils/commandHelper");
const { getEnabledMinigames, TYPE_EMOJI } = require("../../utils/minigames");
const { t } = require("../../utils/i18n");

const DASHBOARD_URL = process.env.DASHBOARD_URL || "http://localhost:3000";

module.exports = {
    data: {
        name: "minigames",
        description: "View the list of playable minigames",
        featureFlag: "minigames_enabled"
    },
    async run(source, args, type, lang) {
        const isId = lang === "id";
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

        const components = [];
        if (source.guildId) {
            const menuUrl = `${DASHBOARD_URL.replace(/\/+$/, "")}/minigames/${source.guildId}`;
            components.push(
                new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setLabel(isId ? "Buka Menu Minigames" : "Open Minigames Menu")
                        .setStyle(ButtonStyle.Link)
                        .setURL(menuUrl)
                )
            );
        }

        return reply(source, type, { embeds: [embed], components });
    }
};
