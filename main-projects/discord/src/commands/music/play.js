const { EmbedBuilder } = require("discord.js");
const { getArg, getCallerUser, reply, errorEmbed, ensurePlayer } = require("../../utils/commandHelper");
const { broadcastState } = require("../../utils/musicState");
const { t } = require("../../utils/i18n");

module.exports = {
    data: {
        name: "play",
        description: "Putar lagu dari YouTube/Soundcloud/link langsung",
        featureFlag: "music_enabled",
        options: [
            {
                name: "query",
                description: "Judul lagu atau URL",
                type: 3,
                required: true
            }
        ]
    },
    async run(source, args, type, lang) {
        const query = getArg(source, args, type, "query", 0) ?? args.join(" ");
        if (!query) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "music.play.needQuery"))] });
        }

        if (type === "interaction") await source.deferReply();

        const guard = await ensurePlayer(source.client, source, type, lang);
        if (guard.error) {
            return reply(source, type, { embeds: [errorEmbed(source.client, guard.error)] });
        }
        const player = guard.player;
        const requester = getCallerUser(source, type);

        const isUrl = /^https?:\/\//i.test(query);
        const result = await player.search({ query, source: isUrl ? undefined : "ytsearch" }, requester);

        if (!result || result.loadType === "empty" || result.loadType === "error" || !result.tracks?.length) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "music.play.notFound"))] });
        }

        const tracksToAdd = result.loadType === "playlist" ? result.tracks : [result.tracks[0]];
        await player.queue.add(tracksToAdd);

        source.client.djGuilds.set(player.guildId, {
            id: requester.id,
            username: requester.username ?? requester.tag,
            avatarURL: typeof requester.displayAvatarURL === "function" ? requester.displayAvatarURL() : null
        });

        if (!player.playing && !player.paused) await player.play();
        await broadcastState(source.client, player.guildId, player);

        const embed = new EmbedBuilder()
            .setColor(source.client.color)
            .setDescription(
                result.loadType === "playlist"
                    ? t(lang, "music.play.addedPlaylist", { name: result.playlist.name, count: tracksToAdd.length })
                    : t(lang, "music.play.addedTrack", { title: tracksToAdd[0].info.title })
            );
        return reply(source, type, { embeds: [embed] });
    }
};
