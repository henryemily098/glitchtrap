const { getArg, reply, errorEmbed, successEmbed } = require("../../utils/commandHelper");
const { executeMusicAction, checkMusicAccess } = require("../../utils/musicActions");
const { t } = require("../../utils/i18n");

/**
 * Command Discord buat SKIP_TO - pakai executeMusicAction() yang SAMA
 * dipakai jalur Redis dari dashboard (lihat musicActions.js), bukan
 * reimplementasi logic player.skip() terpisah - biar 2 jalur (dashboard klik
 * "skip to" & command /skip-to) selalu konsisten hasilnya.
 *
 * Dibatasi ke segelintir orang - isModerator() ATAU DJ aktif (lihat
 * isMusicController di musicActions.js), khusus berlaku di Music Entity.
 */
module.exports = {
    data: {
        name: "skip-to",
        description: "Jump directly to a specific track in the queue",
        aliases: ["skipto", "jump"],
        featureFlag: "music_enabled",
        options: [
            { name: "position", description: "Track position in the queue (starts at 1)", type: 4, required: true }
        ]
    },
    async run(source, args, type, lang) {
        const guildId = source.guildId ?? source.guild?.id;

        const denied = await checkMusicAccess(source.client, source.member, source.guild);
        if (denied) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, denied))] });
        }
        const player = source.client.lavalink.getPlayer(guildId);

        const positionRaw = getArg(source, args, type, "position", 0);
        const position = Number(positionRaw);
        const index = position - 1; // UI/command 1-based -> SKIP_TO action 0-based

        if (!Number.isInteger(position) || index < 0 || index >= player.queue.tracks.length) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "music.skipTo.invalidNumber", { count: player.queue.tracks.length }))] });
        }

        const target = player.queue.tracks[index];
        const result = await executeMusicAction(source.client, guildId, "SKIP_TO", { index });

        if (!result.ok) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "music.noActivePlayer"))] });
        }
        return reply(source, type, { embeds: [successEmbed(source.client, t(lang, "music.skipTo.done", { title: target.info.title }))] });
    }
};
