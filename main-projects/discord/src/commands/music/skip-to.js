const { getArg, reply, errorEmbed, successEmbed } = require("../../utils/commandHelper");
const { executeMusicAction, isMusicController } = require("../../utils/musicActions");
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
        description: "Lompat langsung ke lagu ke-sekian di antrean",
        aliases: ["skipto", "jump"],
        featureFlag: "music_enabled",
        options: [
            { name: "position", description: "Nomor urut lagu di antrean (mulai dari 1)", type: 4, required: true }
        ]
    },
    async run(source, args, type, lang) {
        const guildId = source.guildId ?? source.guild?.id;

        if (!(await isMusicController(source.client, source.member, source.guild))) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "common.noPermissionInvoker"))] });
        }

        const player = source.client.lavalink.getPlayer(guildId);
        if (!player) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "music.noActivePlayer"))] });
        }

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
