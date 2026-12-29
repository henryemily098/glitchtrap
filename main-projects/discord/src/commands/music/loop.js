const { getArg, reply, errorEmbed, successEmbed } = require("../../utils/commandHelper");
const { executeMusicAction, checkMusicAccess } = require("../../utils/musicActions");
const { t } = require("../../utils/i18n");

module.exports = {
    data: {
        name: "loop",
        description: "Atur mode pengulangan lagu",
        featureFlag: "music_enabled",
        options: [
            {
                name: "mode",
                description: "off / track / queue",
                type: 3,
                required: true,
                choices: [
                    { name: "off", value: "off" },
                    { name: "track", value: "track" },
                    { name: "queue", value: "queue" }
                ]
            }
        ]
    },
    async run(source, args, type, lang) {
        // Dibatasi ke segelintir orang - isModerator() ATAU DJ aktif (lihat
        // isMusicController di musicActions.js), khusus berlaku di Music Entity.
        const denied = await checkMusicAccess(source.client, source.member, source.guild);
        if (denied) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, denied))] });
        }

        const mode = (getArg(source, args, type, "mode", 0) || "off").toLowerCase();
        if (!["off", "track", "queue"].includes(mode)) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "music.loop.invalidMode"))] });
        }

        const guildId = source.guildId ?? source.guild?.id;
        const result = await executeMusicAction(source.client, guildId, "LOOP", { mode });

        if (!result.ok) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "music.noActivePlayer"))] });
        }
        return reply(source, type, { embeds: [successEmbed(source.client, t(lang, "music.loop.set", { mode }))] });
    }
};
