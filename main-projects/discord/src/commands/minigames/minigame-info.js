const { EmbedBuilder } = require("discord.js");
const { reply, errorEmbed, getArg } = require("../../utils/commandHelper");
const { resolveMinigameForGuild, buildAutocompleteSuggestions, TYPE_EMOJI } = require("../../utils/minigames");
const { t } = require("../../utils/i18n");

module.exports = {
    data: {
        name: "minigame-info",
        description: "Lihat detail satu minigame",
        featureFlag: "minigames_enabled",
        options: [
            {
                name: "nama",
                description: "Minigame yang mau dilihat detailnya",
                type: 3, // STRING
                required: true,
                // Autocomplete, BUKAN `choices` statis - daftar yang muncul
                // harus beda-beda tergantung game mana yang di-disable admin
                // guild ini (lihat utils/minigames.js).
                autocomplete: true
            }
        ]
    },
    async autocomplete(interaction) {
        const focused = interaction.options.getFocused();
        const suggestions = await buildAutocompleteSuggestions(interaction.guildId, focused);
        await interaction.respond(suggestions).catch(() => {});
    },
    async run(source, args, type, lang) {
        const query = type === "interaction" ? getArg(source, args, type, "nama") : args.join(" ").trim() || null;
        const { game, status } = await resolveMinigameForGuild(query, source.guildId);

        if (status === "not_found") {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "minigames.notFound", { query: query ?? "" }))] });
        }

        const isDisabledHere = status === "disabled_guild";

        const embed = new EmbedBuilder()
            .setColor(source.client.color || "#e4b400")
            .setTitle(`${TYPE_EMOJI[game.type] ?? "🕹️"} ${game.name}`)
            .setDescription(game.description)
            .addFields(
                { name: t(lang, "minigames.info.type"), value: game.type === "web" ? t(lang, "minigames.info.typeWeb") : t(lang, "minigames.info.typeDiscord"), inline: true },
                { name: t(lang, "minigames.info.status"), value: isDisabledHere ? t(lang, "minigames.info.statusDisabled") : t(lang, "minigames.info.statusEnabled"), inline: true }
            )
            .setFooter({ text: t(lang, "minigames.info.playHint", { command: "/minigame-play" }) });

        return reply(source, type, { embeds: [embed] });
    }
};
