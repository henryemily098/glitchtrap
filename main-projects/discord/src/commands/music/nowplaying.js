const { EmbedBuilder } = require("discord.js");
const { reply, errorEmbed } = require("../../utils/commandHelper");
const { t } = require("../../utils/i18n");

function formatMs(ms) {
    if (!ms) return "0:00";
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
}

module.exports = {
    data: { name: "nowplaying", description: "Lihat lagu yang sedang diputar", aliases: ["np"], featureFlag: "music_enabled" },
    async run(source, args, type, lang) {
        const guildId = source.guildId ?? source.guild?.id;
        const player = source.client.lavalink.getPlayer(guildId);
        const track = player?.queue?.current;

        if (!player || !track) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "music.noActivePlayer"))] });
        }

        const embed = new EmbedBuilder()
            .setColor(source.client.color)
            .setAuthor({ name: t(lang, "music.nowplaying.title") })
            .setDescription(`[${track.info.title}](${track.info.uri})`)
            .setThumbnail(track.info.artworkUrl ?? null)
            .addFields(
                { name: t(lang, "music.nowplaying.duration"), value: `${formatMs(player.position)} / ${formatMs(track.info.duration)}`, inline: true },
                { name: t(lang, "music.nowplaying.volume"), value: `${player.volume}%`, inline: true },
                { name: t(lang, "music.nowplaying.requester"), value: `${track.requester?.username ?? "Unknown"}`, inline: true }
            );

        return reply(source, type, { embeds: [embed] });
    }
};
