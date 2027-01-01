const { getArg, reply, errorEmbed, successEmbed } = require("../../utils/commandHelper");
const { executeMusicAction, clampVolume, checkMusicAccess } = require("../../utils/musicActions");
const { t } = require("../../utils/i18n");

module.exports = {
    data: {
        name: "volume",
        description: "Set the playback volume (0-100)",
        featureFlag: "music_enabled",
        options: [
            { name: "level", description: "Volume level (0-100)", type: 4, required: true }
        ]
    },
    async run(source, args, type, lang) {
        const denied = await checkMusicAccess(source.client, source.member, source.guild);
        if (denied) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, denied))] });
        }

        const raw = getArg(source, args, type, "level", 0);
        const level = clampVolume(raw);
        if (level === null) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "music.volume.invalid"))] });
        }

        const guildId = source.guildId ?? source.guild?.id;
        const result = await executeMusicAction(source.client, guildId, "SET_VOLUME", { volume: level });

        if (!result.ok) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "music.noActivePlayer"))] });
        }
        return reply(source, type, { embeds: [successEmbed(source.client, t(lang, "music.volume.set", { level }))] });
    }
};
