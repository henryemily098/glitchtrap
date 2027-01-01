const { EmbedBuilder } = require("discord.js");
const { getArg, getCallerUser, reply, errorEmbed, ensurePlayer, defer } = require("../../utils/commandHelper");
const { broadcastState } = require("../../utils/musicState");
const { searchTracks } = require("../../utils/musicSearch");
const { t } = require("../../utils/i18n");

module.exports = {
    data: {
        name: "play",
        description: "Play a track from YouTube, SoundCloud, or a direct URL",
        featureFlag: "music_enabled",
        options: [
            {
                name: "query",
                description: "Song title or URL",
                type: 3,
                required: true
            }
        ]
    },
    async run(source, args, type, lang) {
        // Prefix command: pakai SEMUA kata (dulu cuma kata pertama).
        const query = (type === "interaction" ? getArg(source, args, type, "query") : args.join(" "))?.trim();
        if (!query) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "music.play.needQuery"))] });
        }

        await defer(source, type);

        const guard = await ensurePlayer(source.client, source, type, lang);
        if (guard.error) {
            return reply(source, type, { embeds: [errorEmbed(source.client, guard.error)] });
        }
        const player = guard.player;
        const requester = getCallerUser(source, type);

        const result = await searchTracks(player, query, requester);

        if (!result || result.unsafe) {
            const key = result?.unsafe ? "music.play.unsafeUrl" : "music.play.notFound";
            // Jangan tinggalkan bot diam di voice channel kalau tidak ada apa pun untuk diputar.
            if (!player.queue.current && !player.queue.tracks.length) await player.destroy().catch(() => {});
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, key))] });
        }

        const tracksToAdd = result.loadType === "playlist" ? result.tracks : [result.tracks[0]];
        await player.queue.add(tracksToAdd);

        // DJ baru hanya kalau belum ada DJ atau DJ lama sudah keluar - menambah
        // lagu tidak boleh merebut hak DJ orang lain.
        const dj = source.client.djGuilds.get(player.guildId);
        const djStillListening = dj && source.guild.voiceStates.cache.get(dj.id)?.channelId === player.voiceChannelId;
        if (!djStillListening) {
            source.client.djGuilds.set(player.guildId, {
                id: requester.id,
                username: requester.username ?? requester.tag,
                avatarURL: typeof requester.displayAvatarURL === "function" ? requester.displayAvatarURL() : null
            });
        }

        if (!player.playing && !player.paused) await player.play();
        await broadcastState(source.client, player.guildId, player);

        const embed = new EmbedBuilder()
            .setColor(source.client.color)
            .setDescription(
                result.loadType === "playlist"
                    ? t(lang, "music.play.addedPlaylist", { name: result.playlist?.name ?? result.playlist?.title ?? "Playlist", count: tracksToAdd.length })
                    : t(lang, "music.play.addedTrack", { title: tracksToAdd[0].info.title })
            );
        return reply(source, type, { embeds: [embed] });
    }
};
