const { reply, errorEmbed } = require("../../utils/commandHelper");
const { getEnabledMinigames, buildPlayReply } = require("../../utils/minigames");
const { t } = require("../../utils/i18n");

module.exports = {
    data: {
        name: "minigame-random",
        description: "Play a random minigame",
        featureFlag: "minigames_enabled"
    },
    async run(source, args, type, lang) {
        // Sudah otomatis nge-skip game yang di-disable admin server ini.
        const games = await getEnabledMinigames(source.guildId);
        if (games.length === 0) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "minigames.list.empty"))] });
        }

        const game = games[Math.floor(Math.random() * games.length)];
        const { payload, onSent } = await buildPlayReply(game, source, lang);
        const sentMessage = await reply(source, type, payload);
        if (onSent && sentMessage) await onSent(sentMessage);
        return sentMessage;
    }
};
