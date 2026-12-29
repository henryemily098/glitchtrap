const { getArg, reply, errorEmbed, successEmbed } = require("../../utils/commandHelper");
const { broadcastState } = require("../../utils/musicState");
const { isMusicController, checkMusicAccess } = require("../../utils/musicActions");
const { t } = require("../../utils/i18n");

module.exports = {
    data: {
        name: "remove",
        description: "Hapus lagu dari antrean berdasarkan nomor urut",
        featureFlag: "music_enabled",
        options: [
            { name: "position", description: "Nomor urut lagu di antrean (mulai dari 1)", type: 4, required: true }
        ]
    },
    async run(source, args, type, lang) {
        const guildId = source.guildId ?? source.guild?.id;
        const denied = await checkMusicAccess(source.client, source.member, source.guild, { needController: false });
        if (denied) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, denied))] });
        }
        const player = source.client.lavalink.getPlayer(guildId);

        const positionRaw = getArg(source, args, type, "position", 0);
        const position = Number(positionRaw);
        const index = position - 1;

        if (!Number.isInteger(position) || index < 0 || index >= player.queue.tracks.length) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "music.remove.invalidNumber", { count: player.queue.tracks.length }))] });
        }

        const removed = player.queue.tracks[index];

        // PENGECUALIAN (beda dari command music lain yang dibatasi): selain
        // isMusicController (isModerator ATAU DJ aktif), orang yang REQUEST
        // lagu itu sendiri juga boleh hapus lagunya sendiri dari antrean -
        // di luar itu semua, ditolak.
        const isOwnTrack = removed.requester?.id === source.member.id;
        if (!isOwnTrack && !(await isMusicController(source.client, source.member, source.guild))) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "common.noPermissionInvoker"))] });
        }

        await player.queue.remove(index);
        await broadcastState(source.client, guildId, player);

        return reply(source, type, { embeds: [successEmbed(source.client, t(lang, "music.remove.done", { title: removed.info.title }))] });
    }
};
