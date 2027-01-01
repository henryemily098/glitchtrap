const { reply, errorEmbed, getArg } = require("../../utils/commandHelper");
const { resolveMinigameForGuild, buildAutocompleteSuggestions, buildPlayReply } = require("../../utils/minigames");
const { t } = require("../../utils/i18n");

module.exports = {
    data: {
        name: "minigame-play",
        description: "Play a minigame",
        featureFlag: "minigames_enabled",
        options: [
            {
                name: "nama",
                description: "Minigame to play",
                type: 3, // STRING
                required: true,
                autocomplete: true // lihat catatan di minigame-info.js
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
        if (status === "disabled_guild") {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "minigames.disabled", { name: game.name }))] });
        }

        const { payload, onSent } = await buildPlayReply(game, source, lang);
        if (!payload) return null;
        const sentMessage = await reply(source, type, payload);
        if (onSent && sentMessage) await onSent(sentMessage);
        return sentMessage;
    }
};
