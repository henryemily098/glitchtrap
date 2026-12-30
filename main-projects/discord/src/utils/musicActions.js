const { PermissionFlagsBits } = require("discord.js");
const { broadcastState, getPlaybackRate, getEffectivePosition, setMediaClock } = require("./musicState");
const { isModerator } = require("./moderationHelper");
const { searchTracks } = require("./musicSearch");
const { listListeners } = require("./voiceUtils");

const MAX_VOLUME = 100;
const MIN_VOLUME = 0;

const AUDIO_FILTERS = [
    "normal",
    "bassboost",
    "nightcore",
    "vaporwave",
    "8d",
    "karaoke",
    "pop",
    "rock",
    "electronic",
    "soft"
];

const EQ_PRESETS = {
    bassboost: [
        { band: 0, gain: 0.35 },
        { band: 1, gain: 0.3 },
        { band: 2, gain: 0.2 },
        { band: 3, gain: 0.1 },
        { band: 4, gain: 0.05 },
        { band: 5, gain: -0.05 }
    ],
    pop: [
        { band: 0, gain: -0.02 },
        { band: 1, gain: 0.1 },
        { band: 2, gain: 0.2 },
        { band: 3, gain: 0.22 },
        { band: 4, gain: 0.1 },
        { band: 5, gain: -0.05 },
        { band: 6, gain: -0.05 },
        { band: 7, gain: 0.12 },
        { band: 8, gain: 0.18 },
        { band: 9, gain: 0.2 }
    ],
    rock: [
        { band: 0, gain: 0.25 },
        { band: 1, gain: 0.18 },
        { band: 2, gain: 0.1 },
        { band: 3, gain: -0.05 },
        { band: 4, gain: -0.1 },
        { band: 5, gain: 0.05 },
        { band: 6, gain: 0.15 },
        { band: 7, gain: 0.22 },
        { band: 8, gain: 0.25 },
        { band: 9, gain: 0.2 }
    ],
    electronic: [
        { band: 0, gain: 0.3 },
        { band: 1, gain: 0.25 },
        { band: 2, gain: 0.05 },
        { band: 3, gain: -0.05 },
        { band: 4, gain: 0.0 },
        { band: 5, gain: 0.15 },
        { band: 6, gain: 0.22 },
        { band: 7, gain: 0.2 },
        { band: 8, gain: 0.25 },
        { band: 9, gain: 0.28 }
    ],
    soft: [
        { band: 0, gain: 0.0 },
        { band: 1, gain: 0.0 },
        { band: 2, gain: -0.05 },
        { band: 3, gain: -0.05 },
        { band: 4, gain: -0.08 },
        { band: 5, gain: -0.1 },
        { band: 6, gain: -0.15 },
        { band: 7, gain: -0.18 },
        { band: 8, gain: -0.2 },
        { band: 9, gain: -0.22 }
    ]
};

async function applyAudioFilter(player, preset) {
    const fm = player.filterManager;
    if (!fm) {
        throw new Error("FILTER_MANAGER_UNAVAILABLE");
    }

    // 1. Bersihkan EQ secara eksplisit (bug di lavalink-client v2.11.2:
    //    resetFilters() TIDAK mengosongkan fm.equalizerBands sehingga EQ lama
    //    tetap menempel saat ganti ke normal / nightcore / vaporwave / 8d / karaoke!)
    fm.equalizerBands = Array.from({ length: 15 }, (_v, i) => ({ band: i, gain: 0 }));

    // 2. Reset semua flag filter internal tanpa menembak 2 PATCH berturut-turut
    if (fm.filters) {
        fm.filters.nightcore = false;
        fm.filters.vaporwave = false;
        fm.filters.rotation = false;
        fm.filters.karaoke = false;
        fm.filters.lowPass = false;
        fm.filters.tremolo = false;
        fm.filters.vibrato = false;
        fm.filters.volume = false;
        fm.filters.audioOutput = "stereo";
    }

    const filters = {
        equalizer: fm.equalizerBands
    };

    if (preset === "normal") {
        // Semua band 0 & filter nonaktif
    } else if (preset === "bassboost") {
        const bands = fm.constructor?.EQList?.BassboostHigh ?? EQ_PRESETS.bassboost;
        for (const { band, gain } of bands) {
            if (band >= 0 && band < 15) fm.equalizerBands[band] = { band, gain };
        }
        filters.equalizer = fm.equalizerBands;
    } else if (preset === "pop") {
        const bands = fm.constructor?.EQList?.Pop ?? EQ_PRESETS.pop;
        for (const { band, gain } of bands) {
            if (band >= 0 && band < 15) fm.equalizerBands[band] = { band, gain };
        }
        filters.equalizer = fm.equalizerBands;
    } else if (preset === "rock") {
        const bands = fm.constructor?.EQList?.Rock ?? EQ_PRESETS.rock;
        for (const { band, gain } of bands) {
            if (band >= 0 && band < 15) fm.equalizerBands[band] = { band, gain };
        }
        filters.equalizer = fm.equalizerBands;
    } else if (preset === "electronic") {
        const bands = fm.constructor?.EQList?.Electronic ?? EQ_PRESETS.electronic;
        for (const { band, gain } of bands) {
            if (band >= 0 && band < 15) fm.equalizerBands[band] = { band, gain };
        }
        filters.equalizer = fm.equalizerBands;
    } else if (preset === "soft") {
        for (const { band, gain } of EQ_PRESETS.soft) {
            if (band >= 0 && band < 15) fm.equalizerBands[band] = { band, gain };
        }
        filters.equalizer = fm.equalizerBands;
    } else if (preset === "nightcore") {
        if (fm.filters) fm.filters.nightcore = true;
        filters.timescale = { speed: 1.2, pitch: 1.2, rate: 1.0 };
    } else if (preset === "vaporwave") {
        if (fm.filters) fm.filters.vaporwave = true;
        filters.timescale = { speed: 0.85, pitch: 0.85, rate: 1.0 };
    } else if (preset === "8d") {
        if (fm.filters) fm.filters.rotation = true;
        filters.rotation = { rotationHz: 0.2 };
    } else if (preset === "karaoke") {
        if (fm.filters) fm.filters.karaoke = true;
        filters.karaoke = { level: 1.0, monoLevel: 1.0, filterBand: 220.0, filterWidth: 100.0 };
    }

    // Ambil posisi akurat memakai playbackRate LAMA sebelum mengganti filter
    const previousFilter = typeof player.getData === "function" ? player.getData("audioFilter") : "normal";
    const seekPos = Math.round(getEffectivePosition(player, getPlaybackRate(previousFilter)));

    if (typeof player.setData === "function") {
        player.setData("audioFilter", preset);
    }

    // Kirim SATU request PATCH bersih ke Lavalink agar tidak race/saling menimpa
    await player.node.updatePlayer({
        guildId: player.guildId,
        playerOptions: { filters }
    });

    // Seek singkat ke posisi saat ini agar efek langsung terdengar tanpa menunggu
    // frameBufferDurationMs (5 detik) terkuras
    if (player.playing && player.queue?.current && typeof player.seek === "function") {
        await player.seek(seekPos).catch(() => {});
    }

    setMediaClock(player, seekPos, { rate: getPlaybackRate(preset), paused: Boolean(player.paused) });
}

/**
 * Cek apakah member ini DJ AKTIF di guild - orang yang terakhir kali
 * /play di guild ini (lihat client.djGuilds, di-set di play.js, dihapus di
 * endHandle bot.js pas player destroy). "DJ" itu konsep SESI, bukan role
 * permanen - begitu ada yang /play baru, DJ langsung pindah tangan.
 */
function isDJ(client, member, guild) {
    const dj = client.djGuilds?.get(guild.id);
    return !!dj && dj.id === member.id;
}

/**
 * Kriteria akses buat command Music yang "sensitif" (loop/pause/remove/
 * resume/shuffle/skip-to/stop/volume) - SENGAJA TERPISAH dari isModerator()
 * murni di moderationHelper.js, KHUSUS berlaku di Music Entity aja (bukan
 * Moderation/Leveling - itu tetap isModerator() polos). Lolos kalau salah
 * satu (OR):
 * 1. isModerator() (kriteria seragam: owner/Administrator/ManageGuild/
 *    permission moderator asli/role moderator dashboard), ATAU
 * 2. DJ aktif sekarang (lihat isDJ di atas) - orang yang lagi mutar sesi
 *    musik ini dikasih keleluasaan ngatur command-nya sendiri, meskipun dia
 *    bukan moderator sama sekali.
 */
async function isMusicController(client, member, guild) {
    if (isDJ(client, member, guild)) return true;
    return isModerator(member, guild);
}

/**
 * Syarat mengontrol musik: ada player, pemanggil di voice channel yang sama
 * dengan bot (moderator boleh dari mana saja), dan kalau `needController`,
 * dia DJ atau moderator. Mengembalikan key i18n kalau ditolak, null kalau boleh.
 */
async function checkMusicAccess(client, member, guild, { needController = true } = {}) {
    const player = client.lavalink.getPlayer(guild.id);
    if (!player) return "music.noActivePlayer";
    const moderator = await isModerator(member, guild);
    if (!moderator && member.voice?.channelId !== player.voiceChannelId) return "music.sameVoiceRequired";
    if (needController && !moderator && !isDJ(client, member, guild)) return "common.noPermissionInvoker";
    return null;
}

function clampVolume(value) {
    // Number(null) dan Number("") itu 0 - tanpa cek ini `!volume` membisukan bot.
    if (value === null || value === undefined || String(value).trim() === "") return null;
    const n = Number(value);
    if (Number.isNaN(n)) return null;
    return Math.max(MIN_VOLUME, Math.min(MAX_VOLUME, Math.round(n)));
}

function getPlayer(client, guildId) {
    return client.lavalink.getPlayer(guildId);
}

async function sync(client, guildId, player) {
    await broadcastState(client, guildId, player);
}

/**
 * Logic "skip Spotify-like" terpusat - dipakai SKIP & SKIP_TO (poin 8 & 9):
 *
 * 1. (Poin 9) Kalau repeatMode lagi "track" (loop 1 lagu doang), skip
 *    otomatis ganti mode-nya jadi "queue" - referensi Spotify: nge-skip pas
 *    lagi "repeat one" bikin pindah ke "repeat all", soalnya kalau tetap di
 *    mode "track" abis di-skip, user bakal nyangka udah pindah lagu padahal
 *    ujung-ujungnya keputer itu-itu lagi (lagu BARU yang malah keulang
 *    terus, bukan yang lama).
 * 2. (Poin 8) Kalau repeatMode SEKARANG (setelah kemungkinan konversi poin 1
 *    di atas) adalah "queue", track upcoming yang DILOMPATIN oleh skip-to
 *    (bukan track yang lagi playing - itu udah otomatis di-requeue ke
 *    ujung antrean sama queueTrackEnd bawaan lavalink-client tiap kali ada
 *    track yang "berakhir" & repeatMode "queue", TIDAK perlu ditangani
 *    manual di sini) dimasukin lagi ke UJUNG antrean, supaya nggak hilang
 *    percuma walau masih looping - berapa kali pun di-skip-to, track-nya
 *    tetap ada di antrean selama masih loop.
 *
 * @param upcomingSkipCount jumlah track UPCOMING (player.queue.tracks) yang
 *   dilompatin sebelum sampai target - 0 buat /skip biasa (cuma lanjut 1
 *   lagu seperti biasa, nggak ada upcoming track yang dilompatin sama sekali).
 */
async function applySpotifyLikeSkip(player, upcomingSkipCount) {
    if (player.repeatMode === "track") {
        await player.setRepeatMode("queue");
    }

    if (upcomingSkipCount > 0) {
        const spliced = await player.queue.splice(0, upcomingSkipCount);
        if (player.repeatMode === "queue") {
            const toRequeue = Array.isArray(spliced) ? spliced : [spliced];
            await player.queue.splice(player.queue.tracks.length, 0, toRequeue);
        }
    }

    // skipTo=1 -> cuma lanjut 1 lagu seperti /skip biasa (tracks yang mau
    // dilompatin udah kita tangani manual di atas, JANGAN kasih skipTo>1 ke
    // sini lagi - player.skip() bakal nge-splice ulang & buang track yang
    // BARU aja kita requeue kalau skipTo>1 dikasih ke sini).
    await player.skip(1, false);
}

const actions = {
    async PAUSE(client, guildId) {
        const player = getPlayer(client, guildId);
        if (!player || !player.playing) return { ok: false, reason: "NO_ACTIVE_PLAYER" };
        const activeFilter = typeof player.getData === "function" ? player.getData("audioFilter") : "normal";
        const pos = getEffectivePosition(player, getPlaybackRate(activeFilter));
        await player.pause();
        setMediaClock(player, pos, { rate: getPlaybackRate(activeFilter), paused: true });
        await sync(client, guildId, player);
        return { ok: true };
    },

    async RESUME(client, guildId) {
        const player = getPlayer(client, guildId);
        if (!player || !player.paused) return { ok: false, reason: "NO_ACTIVE_PLAYER" };
        const activeFilter = typeof player.getData === "function" ? player.getData("audioFilter") : "normal";
        const pos = getEffectivePosition(player, getPlaybackRate(activeFilter));
        await player.resume();
        setMediaClock(player, pos, { rate: getPlaybackRate(activeFilter), paused: false });
        await sync(client, guildId, player);
        return { ok: true };
    },

    async SKIP(client, guildId) {
        const player = getPlayer(client, guildId);
        if (!player || !player.queue.current) return { ok: false, reason: "NO_ACTIVE_PLAYER" };
        await applySpotifyLikeSkip(player, 0);
        // trackEnd/trackStart listener yang akan broadcast state selanjutnya
        return { ok: true };
    },

    async STOP(client, guildId) {
        const player = getPlayer(client, guildId);
        if (!player) return { ok: false, reason: "NO_ACTIVE_PLAYER" };
        await player.destroy();
        // playerDestroy listener yang akan broadcast state kosong
        return { ok: true };
    },

    async LEAVE(client, guildId) {
        return actions.STOP(client, guildId);
    },

    async SET_VOLUME(client, guildId, payload) {
        const player = getPlayer(client, guildId);
        if (!player) return { ok: false, reason: "NO_ACTIVE_PLAYER" };
        const vol = clampVolume(payload?.volume);
        if (vol === null) return { ok: false, reason: "INVALID_VOLUME" };
        await player.setVolume(vol);
        await sync(client, guildId, player);
        return { ok: true };
    },

    async SHUFFLE(client, guildId) {
        const player = getPlayer(client, guildId);
        if (!player || player.queue.tracks.length < 2) return { ok: false, reason: "QUEUE_TOO_SHORT" };
        await player.queue.shuffle();
        await sync(client, guildId, player);
        return { ok: true };
    },

    async LOOP(client, guildId, payload) {
        const player = getPlayer(client, guildId);
        if (!player) return { ok: false, reason: "NO_ACTIVE_PLAYER" };
        const mode = ["off", "track", "queue"].includes(payload?.mode) ? payload.mode : "off";
        await player.setRepeatMode(mode);
        await sync(client, guildId, player);
        return { ok: true };
    },

    async REMOVE_TRACK(client, guildId, payload) {
        const player = getPlayer(client, guildId);
        if (!player) return { ok: false, reason: "NO_ACTIVE_PLAYER" };
        const trackId = payload?.trackId;
        if (!trackId) return { ok: false, reason: "INVALID_TRACK_ID" };

        const index = player.queue.tracks.findIndex((t) => t.encoded === trackId);
        if (index === -1) return { ok: false, reason: "TRACK_NOT_FOUND" };

        await player.queue.remove(index);
        await sync(client, guildId, player);
        return { ok: true };
    },

    async ADD_TRACK(client, guildId, payload) {
        const requester = {
            id: payload?.requestedBy?.id ?? "dashboard",
            username: payload?.requestedBy?.username ?? "Dashboard"
        };

        let player = getPlayer(client, guildId);
        if (!player) {
            const voiceChannelId = payload?.voiceChannelId;
            if (!voiceChannelId || !/^\d{5,30}$/.test(String(voiceChannelId))) {
                return { ok: false, reason: "VOICE_CHANNEL_REQUIRED" };
            }

            const guild = client.guilds.cache.get(guildId);
            if (!guild) return { ok: false, reason: "GUILD_NOT_FOUND" };

            const channel = guild.channels.cache.get(String(voiceChannelId));
            if (!channel || !channel.isVoiceBased()) {
                return { ok: false, reason: "INVALID_VOICE_CHANNEL" };
            }

            const me = guild.members.me;
            const perms = me ? channel.permissionsFor(me) : null;
            if (
                !perms ||
                !perms.has([
                    PermissionFlagsBits.ViewChannel,
                    PermissionFlagsBits.Connect,
                    PermissionFlagsBits.Speak
                ])
            ) {
                return { ok: false, reason: "MISSING_VOICE_PERMISSIONS" };
            }

            let resolvedTextChannelId = undefined;
            const textChannelId = payload?.textChannelId;
            if (textChannelId && /^\d{5,30}$/.test(String(textChannelId))) {
                const textChannel = guild.channels.cache.get(String(textChannelId));
                if (!textChannel || !textChannel.isTextBased() || textChannel.isVoiceBased()) {
                    return { ok: false, reason: "INVALID_TEXT_CHANNEL" };
                }
                const textPerms = me ? textChannel.permissionsFor(me) : null;
                if (
                    !textPerms ||
                    !textPerms.has([
                        PermissionFlagsBits.ViewChannel,
                        PermissionFlagsBits.SendMessages,
                        PermissionFlagsBits.EmbedLinks
                    ])
                ) {
                    return { ok: false, reason: "MISSING_TEXT_PERMISSIONS" };
                }
                resolvedTextChannelId = textChannel.id;
            }

            player = client.lavalink.createPlayer({
                guildId,
                voiceChannelId: channel.id,
                textChannelId: resolvedTextChannelId,
                selfDeaf: true,
                volume: 100
            });
            if (!player.connected) await player.connect();

            if (!client.djGuilds) client.djGuilds = new Map();
            const listeners = listListeners(client, guild, channel.id);
            if (listeners.includes(requester.id)) {
                client.djGuilds.set(guildId, {
                    id: requester.id,
                    username: requester.username,
                    avatarURL: null
                });
            } else if (listeners.length > 0) {
                const fallbackMember = guild.members.cache.get(listeners[0]);
                client.djGuilds.set(guildId, {
                    id: listeners[0],
                    username: fallbackMember?.user?.username ?? fallbackMember?.displayName ?? "Unknown",
                    avatarURL: fallbackMember?.user?.displayAvatarURL?.() ?? null
                });
            } else {
                client.djGuilds.delete(guildId);
            }
        }

        const query = payload?.uri || payload?.query;
        if (!query) return { ok: false, reason: "INVALID_QUERY" };

        const result = await searchTracks(player, query, requester);
        if (!result || result.unsafe) {
            return { ok: false, reason: "TRACK_NOT_RESOLVED" };
        }

        const tracksToAdd = result.loadType === "playlist" ? result.tracks : [result.tracks[0]];
        await player.queue.add(tracksToAdd);

        if (!player.playing && !player.paused) await player.play();
        await sync(client, guildId, player);
        return { ok: true };
    },

    /**
     * Pindahin posisi 1 track di antrean dari fromIndex ke toIndex (dua-duanya
     * 0-based, relatif ke player.queue.tracks - antrean yang BELUM diputar,
     * TIDAK termasuk track yang lagi playing). Dipakai fitur drag-and-drop
     * queue di dashboard (lihat MusicQueue.tsx) - state visualnya sendiri
     * sudah client-only reorder pakai Array.splice dua-kali (splice-out lalu
     * splice-in di posisi baru), jadi di sini SENGAJA disamain persis
     * caranya (splice-out -> splice-in) biar urutan akhir antara dashboard &
     * player Lavalink beneran identik, bukan cuma "mirip".
     */
    async REORDER_TRACK(client, guildId, payload) {
        const player = getPlayer(client, guildId);
        if (!player) return { ok: false, reason: "NO_ACTIVE_PLAYER" };

        const fromIndex = Number(payload?.fromIndex);
        const toIndex = Number(payload?.toIndex);
        const queueLength = player.queue.tracks.length;

        if (!Number.isInteger(fromIndex) || !Number.isInteger(toIndex)) return { ok: false, reason: "INVALID_INDEX" };
        if (fromIndex < 0 || fromIndex >= queueLength || toIndex < 0 || toIndex >= queueLength) {
            return { ok: false, reason: "INDEX_OUT_OF_RANGE" };
        }

        if (fromIndex !== toIndex) {
            // splice(fromIndex, 1) TANPA argumen ke-3 ngembaliin SATU Track
            // (bukan array) karena cuma 1 elemen yang ke-splice - lihat
            // behaviour asli Queue#splice di lavalink-client. Track itu
            // langsung dimasukin lagi persis di posisi toIndex.
            const movedTrack = await player.queue.splice(fromIndex, 1);
            await player.queue.splice(toIndex, 0, movedTrack);
        }

        await sync(client, guildId, player);
        return { ok: true };
    },

    /**
     * Lompat langsung ke track ke-N di antrean (0-based index, relatif ke
     * player.queue.tracks - SAMA PERSIS urutan yang ditampilkan di
     * MusicQueue.tsx dashboard). Dipakai baik dari klik "skip to" di
     * dashboard MAUPUN command /skip-to di Discord (lihat
     * discord/src/commands/music/skip-to.js) - satu implementasi dipakai
     * bersama, konsisten dengan pola action lain di file ini.
     *
     * Player#skip(skipTo) dari lavalink-client itu 1-BASED dan artinya
     * "berapa banyak track yang mau dilewatin" (skipTo=1 = cuma lanjut ke
     * track berikutnya seperti biasa, skipTo=2 = lewatin 1 track abis
     * current, dst) - beda dari index 0-based yang dipakai UI, makanya perlu
     * +1 konversi di sini.
     */
    async SKIP_TO(client, guildId, payload) {
        const player = getPlayer(client, guildId);
        if (!player || !player.queue.current) return { ok: false, reason: "NO_ACTIVE_PLAYER" };

        const index = Number(payload?.index);
        if (!Number.isInteger(index) || index < 0) return { ok: false, reason: "INVALID_INDEX" };
        if (index >= player.queue.tracks.length) return { ok: false, reason: "INDEX_OUT_OF_RANGE" };

        // upcomingSkipCount = index - track di posisi `index` ITU SENDIRI
        // adalah TARGET (jadi current baru, bukan dilompatin) - yang
        // dilompatin cuma index 0..index-1, makanya count-nya = index.
        await applySpotifyLikeSkip(player, index);
        // trackEnd/trackStart listener yang akan broadcast state selanjutnya
        return { ok: true };
    },

    async SET_FILTER(client, guildId, payload) {
        const player = getPlayer(client, guildId);
        if (!player) return { ok: false, reason: "NO_ACTIVE_PLAYER" };

        const preset = String(payload?.filter || "normal").toLowerCase();
        if (!AUDIO_FILTERS.includes(preset)) {
            return { ok: false, reason: "INVALID_FILTER" };
        }

        await applyAudioFilter(player, preset);
        await sync(client, guildId, player);
        return { ok: true };
    }
};

/**
 * Entry point tunggal dipanggil oleh listener command Redis maupun bisa
 * dipanggil langsung dari slash command untuk hindari duplikasi logic.
 */
async function executeMusicAction(client, guildId, action, payload) {
    const handler = actions[action];
    if (!handler) return { ok: false, reason: "UNKNOWN_ACTION" };
    try {
        return await handler(client, guildId, payload);
    } catch (error) {
        console.log(`[MUSIC] Aksi ${action} gagal di guild ${guildId}:`, error.message);
        return { ok: false, reason: "INTERNAL_ERROR" };
    }
}

module.exports = { executeMusicAction, clampVolume, isMusicController, checkMusicAccess, isDJ, AUDIO_FILTERS };
