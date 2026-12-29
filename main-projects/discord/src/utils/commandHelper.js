const { EmbedBuilder, MessageFlags, PermissionFlagsBits } = require("discord.js");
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
        // .get() mengembalikan opsi apa pun tipenya. getString() melempar error
        // untuk opsi integer (/purge, /volume, /unwarn, /remove, /skip-to).
        return source.options?.get?.(name)?.value ?? null;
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
            if (source.pendingDefer) await source.pendingDefer;
            if (source.deferred || source.replied) {
                return await source.editReply(payload);
            }
            const response = await source.reply({ ...payload, withResponse: true });
            return response?.resource?.message;
        }
        return await source.reply(payload);
    } catch (error) {
        console.log("[COMMAND] Gagal membalas command:", error.message);
    }
}

/** deferReply yang aman dipanggil berkali-kali (command manual + auto-defer). */
async function defer(source, type, { ephemeral = false } = {}) {
    if (type !== "interaction") return;
    if (source.pendingDefer) return source.pendingDefer;
    if (source.deferred || source.replied) return;
    source.pendingDefer = source
        .deferReply(ephemeral ? { flags: MessageFlags.Ephemeral } : {})
        .catch((error) => console.log("[COMMAND] Gagal defer:", error.message));
    return source.pendingDefer;
}

/**
 * Discord menghanguskan interaction yang tidak dijawab dalam 3 detik. Kalau
 * command masih berjalan setelah 2 detik (backend/Redis lambat), defer otomatis.
 */
function scheduleAutoDefer(interaction, delayMs = 2000) {
    const timer = setTimeout(() => defer(interaction, "interaction"), delayMs);
    return () => clearTimeout(timer);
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
        const channel = source.guild.channels.cache.get(voiceChannelId);
        const me = source.guild.members.me;
        const needed = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak];
        if (channel && me && !channel.permissionsFor(me)?.has(needed)) {
            return { error: t(lang, "music.missingVoicePermission") };
        }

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
    defer,
    scheduleAutoDefer,
    errorEmbed,
    successEmbed,
    ensurePlayer
};
