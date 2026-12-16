const { EmbedBuilder } = require("discord.js");
const { t } = require("./i18n");

/** Ambil ID voice channel tempat si pemanggil command berada, atau null. */
function getCallerVoiceChannelId(source, type) {
    const member = type === "interaction" ? source.member : source.member;
    return member?.voice?.channelId ?? null;
}

function getCallerUser(source, type) {
    return type === "interaction" ? source.user : source.author;
}

function getTextChannelId(source) {
    return source.channelId;
}

function getArg(source, args, type, name, index = 0) {
    if (type === "interaction") {
        return source.options?.getString?.(name) ?? source.options?.getInteger?.(name) ?? null;
    }
    return args[index] ?? null;
}

/**
 * Balasan seragam baik untuk prefix message maupun slash interaction.
 * SENGAJA selalu resolve ke object Message penuh (bukan cuma InteractionResponse
 * kosong buat interaction) - beberapa minigame interaktif (mis. Rock-Paper-
 * Scissors) butuh Message asli buat masang message component collector
 * setelah pesan terkirim.
 */
async function reply(source, type, content) {
    const payload = typeof content === "string" ? { content } : content;
    try {
        if (type === "interaction") {
            if (source.deferred || source.replied) {
                return await source.editReply(payload);
            }
            return await source.reply({ ...payload, fetchReply: true });
        }
        return await source.reply(payload);
    } catch (error) {
        console.log("[MUSIC] Gagal membalas command:", error.message);
    }
}

function errorEmbed(client, description) {
    return new EmbedBuilder().setColor("#e4b400").setDescription(`⚠️ ${description}`);
}

function successEmbed(client, description) {
    return new EmbedBuilder().setColor(client.color || "#e4b400").setDescription(description);
}

/**
 * Pastikan bot sudah/berhasil join voice channel si pemanggil sebelum
 * command yang butuh player dijalankan (play, join). Kalau player sudah ada
 * tapi si pemanggil ada di channel berbeda, tolak - supaya tidak ada 2 orang
 * di channel berbeda saling rebut kontrol player yang sama.
 */
async function ensurePlayer(client, source, type, lang) {
    const guildId = source.guildId ?? source.guild?.id;
    const voiceChannelId = getCallerVoiceChannelId(source, type);

    if (!voiceChannelId) {
        return { error: t(lang, "music.voiceChannelRequired") };
    }

    let player = client.lavalink.getPlayer(guildId);

    if (player && player.voiceChannelId !== voiceChannelId) {
        return { error: t(lang, "music.differentVoiceChannel") };
    }

    if (!player) {
        player = client.lavalink.createPlayer({
            guildId,
            voiceChannelId,
            textChannelId: getTextChannelId(source),
            selfDeaf: true,
            selfMute: false,
            volume: 100
        });
        await player.connect();
    }

    return { player };
}

module.exports = {
    getCallerVoiceChannelId,
    getCallerUser,
    getTextChannelId,
    getArg,
    reply,
    errorEmbed,
    successEmbed,
    ensurePlayer
};
