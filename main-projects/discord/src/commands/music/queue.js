const { ActionRowBuilder, AttachmentBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require("discord.js");
const { reply, errorEmbed } = require("../../utils/commandHelper");
const { t } = require("../../utils/i18n");
const { generateQueueCard } = require("../../utils/queueCard");

const DASHBOARD_URL = (process.env.DASHBOARD_URL || "http://localhost:3000").replace(/\/+$/, "");

function buildPlayerRow(guildId, lang) {
    const url = `${DASHBOARD_URL}/player/${guildId}`;
    const label = lang === "id" ? "Lihat Player & Antrean Lengkap" : "View Full Player & Queue";
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setStyle(ButtonStyle.Link)
            .setLabel(label)
            .setURL(url)
    );
}

module.exports = {
    data: { name: "queue", description: "View the current music queue", aliases: ["q"], featureFlag: "music_enabled" },
    async run(source, args, type, lang) {
        const guildId = source.guildId ?? source.guild?.id;
        const player = source.client.lavalink.getPlayer(guildId);

        if (!player || (!player.queue.current && player.queue.tracks.length === 0)) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "music.queue.empty"))] });
        }

        const current = player.queue.current;
        const queueTracks = player.queue.tracks ?? [];

        try {
            const buffer = await generateQueueCard({
                currentTrack: current
                    ? {
                        title: current.info?.title ?? "Unknown",
                        artist: current.info?.author ?? "Unknown",
                        artworkUrl: current.info?.artworkUrl ?? null,
                        duration: current.info?.duration ?? 0,
                        position: player.position ?? 0,
                        requestedBy: current.requester?.username ?? current.requester?.tag ?? "Unknown"
                    }
                    : null,
                tracks: queueTracks.map((tr) => ({
                    title: tr.info?.title ?? "Unknown",
                    artist: tr.info?.author ?? "Unknown",
                    artworkUrl: tr.info?.artworkUrl ?? null,
                    duration: tr.info?.duration ?? 0,
                    requestedBy: tr.requester?.username ?? tr.requester?.tag ?? "Unknown"
                })),
                loopMode: player.repeatMode ?? "off",
                totalCount: queueTracks.length,
                lang
            });

            const attachment = new AttachmentBuilder(buffer, { name: "queue.png" });
            return reply(source, type, { files: [attachment], components: [buildPlayerRow(guildId, lang)] });
        } catch (err) {
            console.log("[QUEUE] Gagal render kartu gambar, fallback ke embed:", err?.message ?? err);
            const lines = queueTracks
                .slice(0, 10)
                .map((t2, i) => `**${i + 1}.** ${t2.info.title} - \`${t2.requester?.username ?? "Unknown"}\``)
                .join("\n") || t(lang, "music.queue.noMoreTracks");

            const embed = new EmbedBuilder()
                .setColor(source.client.color)
                .setTitle(t(lang, "music.queue.title"))
                .setDescription(
                    `**${t(lang, "music.queue.nowPlaying")}:** ${current ? current.info.title : "-"}\n\n${lines}` +
                    (queueTracks.length > 10 ? `\n\n${t(lang, "music.queue.moreTracks", { count: queueTracks.length - 10 })}` : "")
                );

            return reply(source, type, { embeds: [embed], components: [buildPlayerRow(guildId, lang)] });
        }
    }
};
