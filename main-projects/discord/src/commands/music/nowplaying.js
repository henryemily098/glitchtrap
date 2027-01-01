const { ActionRowBuilder, AttachmentBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require("discord.js");
const { reply, errorEmbed } = require("../../utils/commandHelper");
const { t } = require("../../utils/i18n");
const { generateNowPlayingCard } = require("../../utils/nowPlayingCard");

const DASHBOARD_URL = (process.env.DASHBOARD_URL || "http://localhost:3000").replace(/\/+$/, "");

function buildPlayerRow(guildId, lang) {
    const url = `${DASHBOARD_URL}/player/${guildId}`;
    const label = lang === "id" ? "Buka Player & Antrean" : "Open Player & Queue";
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setStyle(ButtonStyle.Link)
            .setLabel(label)
            .setURL(url)
    );
}

function formatMs(ms) {
    if (!ms) return "0:00";
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
}

module.exports = {
    data: { name: "nowplaying", description: "Show the currently playing track", aliases: ["np"], featureFlag: "music_enabled" },
    async run(source, args, type, lang) {
        const guildId = source.guildId ?? source.guild?.id;
        const player = source.client.lavalink.getPlayer(guildId);
        const track = player?.queue?.current;

        if (!player || !track) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "music.noActivePlayer"))] });
        }

        const queueTracks = player.queue?.tracks ?? [];
        const nextRaw = queueTracks[0] ?? null;

        try {
            const buffer = await generateNowPlayingCard({
                title: track.info?.title ?? "Unknown",
                artist: track.info?.author ?? "Unknown",
                artworkUrl: track.info?.artworkUrl ?? null,
                position: player.position ?? 0,
                duration: track.info?.duration ?? 0,
                volume: player.volume ?? 100,
                loopMode: player.repeatMode ?? "off",
                paused: Boolean(player.paused),
                requestedBy: track.requester?.username ?? track.requester?.tag ?? "Unknown",
                nextTrack: nextRaw
                    ? { title: nextRaw.info?.title ?? "Unknown", artist: nextRaw.info?.author ?? "" }
                    : null,
                queueCount: queueTracks.length,
                lang
            });

            const attachment = new AttachmentBuilder(buffer, { name: "nowplaying.png" });
            return reply(source, type, { files: [attachment], components: [buildPlayerRow(guildId, lang)] });
        } catch (err) {
            console.log("[NOWPLAYING] Gagal render kartu gambar, fallback ke embed:", err?.message ?? err);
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

            return reply(source, type, { embeds: [embed], components: [buildPlayerRow(guildId, lang)] });
        }
    }
};
