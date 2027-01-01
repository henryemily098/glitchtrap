const { reply, errorEmbed, successEmbed } = require("../../utils/commandHelper");
const { executeMusicAction, checkMusicAccess } = require("../../utils/musicActions");
const { t } = require("../../utils/i18n");

module.exports = {
    data: { name: "shuffle", description: "Shuffle the music queue", featureFlag: "music_enabled" },
    async run(source, args, type, lang) {
        const denied = await checkMusicAccess(source.client, source.member, source.guild);
        if (denied) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, denied))] });
        }

        const guildId = source.guildId ?? source.guild?.id;
        const result = await executeMusicAction(source.client, guildId, "SHUFFLE", {});

        if (!result.ok) {
            const msg = result.reason === "QUEUE_TOO_SHORT" ? t(lang, "music.shuffle.tooShort") : t(lang, "music.noActivePlayer");
            return reply(source, type, { embeds: [errorEmbed(source.client, msg)] });
        }
        return reply(source, type, { embeds: [successEmbed(source.client, t(lang, "music.shuffle.done"))] });
    }
};
