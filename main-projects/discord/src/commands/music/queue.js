const { EmbedBuilder } = require("discord.js");
const { reply, errorEmbed } = require("../../utils/commandHelper");
const { t } = require("../../utils/i18n");

module.exports = {
    data: { name: "queue", description: "Lihat antrean lagu saat ini", aliases: ["q"], featureFlag: "music_enabled" },
    async run(source, args, type, lang) {
        const guildId = source.guildId ?? source.guild?.id;
        const player = source.client.lavalink.getPlayer(guildId);

        if (!player || (!player.queue.current && player.queue.tracks.length === 0)) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "music.queue.empty"))] });
        }

        const lines = player.queue.tracks
            .slice(0, 10)
            .map((t2, i) => `**${i + 1}.** ${t2.info.title} - \`${t2.requester?.username ?? "Unknown"}\``)
            .join("\n") || t(lang, "music.queue.noMoreTracks");

        const embed = new EmbedBuilder()
            .setColor(source.client.color)
            .setTitle(t(lang, "music.queue.title"))
            .setDescription(
                `**${t(lang, "music.queue.nowPlaying")}:** ${player.queue.current ? player.queue.current.info.title : "-"}\n\n${lines}` +
                (player.queue.tracks.length > 10 ? `\n\n${t(lang, "music.queue.moreTracks", { count: player.queue.tracks.length - 10 })}` : "")
            );

        return reply(source, type, { embeds: [embed] });
    }
};
