const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const { minigameList } = require("../data/minigames");
const { getDiscordGameHandler } = require("../games");
const { getMinigameSettings } = require("./guildConfig");
const { t } = require("./i18n");

const DASHBOARD_URL = process.env.DASHBOARD_URL || "http://localhost:3000";

const TYPE_EMOJI = {
    web: "🌐",
    discord: "🎮"
};

/** Ambil id game yang di-disable KHUSUS untuk 1 guild (diatur admin lewat dashboard). */
async function getDisabledGameIds(guildId) {
    if (!guildId) return [];
    const settings = await getMinigameSettings(guildId);
    return Array.isArray(settings?.disabled_games) ? settings.disabled_games : [];
}

/**
 * Game yang beneran bisa dimainkan di guild ini = hardcode `enabled: true`
 * (sudah dirilis) DAN tidak ada di daftar disabled_games guild tersebut.
 * `guildId` opsional - kalau kosong, cuma filter berdasarkan status global
 * (dipakai kalau memang belum ada konteks guild sama sekali).
 */
async function getEnabledMinigames(guildId) {
    const globallyEnabled = minigameList.filter((game) => game.enabled);
    if (!guildId) return globallyEnabled;

    const disabledIds = await getDisabledGameIds(guildId);
    return globallyEnabled.filter((game) => !disabledIds.includes(game.id));
}

/** Cari minigame by id ATAU nama (case-insensitive), TANPA peduli status enabled - buat command info & pesan error yang lebih jelas. */
function findMinigame(query) {
    if (!query) return null;
    const normalized = String(query).trim().toLowerCase();
    return minigameList.find((game) => game.id.toLowerCase() === normalized || game.name.toLowerCase() === normalized) ?? null;
}

/**
 * Resolusi 1 minigame buat guild tertentu, sekaligus nentuin statusnya:
 * - "not_found"       -> id/nama nggak ada di katalog SAMA SEKALI, atau
 *                        memang belum dirilis secara global (hardcode enabled:false)
 * - "disabled_guild"  -> ada & sudah dirilis, tapi admin server INI matiin
 * - "ok"              -> boleh dimainkan
 */
async function resolveMinigameForGuild(query, guildId) {
    const game = findMinigame(query);
    if (!game || !game.enabled) return { game: null, status: "not_found" };

    const disabledIds = await getDisabledGameIds(guildId);
    if (disabledIds.includes(game.id)) return { game, status: "disabled_guild" };

    return { game, status: "ok" };
}

function buildWebPlayUrl(guildId, gameId) {
    return `${DASHBOARD_URL}/minigames/${guildId}/${gameId}`;
}

/**
 * Titik gerbang tunggal buat "mainkan minigame X" - dipakai oleh /minigame-play
 * (user pilih sendiri) maupun /minigame-random (bot yang milihin). Disatukan
 * di sini supaya nambah tipe minigame baru ke depan cukup ubah 1 tempat.
 * `game` yang dioper ke sini WAJIB sudah lolos cek "ok" dari resolveMinigameForGuild.
 *
 * Return: { payload, onSent }. `payload` WAJIB dikirim caller lewat
 * reply(source, type, payload). `onSent` OPSIONAL (undefined kalau game-nya
 * nggak butuh interaksi lanjutan) - kalau ada, caller WAJIB panggil
 * onSent(sentMessage) SETELAH pesan awal terkirim, buat game yang butuh
 * masang collector tombol (mis. Rock-Paper-Scissors nunggu pemain klik
 * pilihannya, baru edit pesan yang sama dengan hasilnya).
 */
async function buildPlayReply(game, source, lang) {
    if (game.type === "web") {
        const url = buildWebPlayUrl(source.guildId, game.id);
        const embed = new EmbedBuilder()
            .setColor(source.client.color || "#e4b400")
            .setTitle(`${TYPE_EMOJI.web} ${game.name}`)
            .setDescription(game.description)
            .setFooter({ text: t(lang, "minigames.play.webFooter") });
        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setLabel(t(lang, "minigames.play.webButton")).setStyle(ButtonStyle.Link).setURL(url)
        );
        return { payload: { embeds: [embed], components: [row] } };
    }

    // type === "discord"
    const handler = getDiscordGameHandler(game.id);
    if (!handler) {
        // Belum ada implementasi in-Discord buat game ini - gagal secara
        // aman (bukan crash) supaya bisa didaftarkan bertahap tanpa harus
        // langsung selesai semua handler-nya sekaligus.
        return { payload: { embeds: [new EmbedBuilder().setColor("#e4b400").setDescription(`⚠️ ${t(lang, "minigames.play.discordNotImplemented", { name: game.name })}`)] } };
    }

    // Handler yang nentuin sendiri bentuk balasannya (embed + button game,
    // dan opsional onSent buat masang collector) - fungsi ini cuma jembatan.
    return handler.start({ source, lang, game });
}

/**
 * Suggestion buat option autocomplete (dipakai /minigame-info & /minigame-play).
 * SENGAJA pakai autocomplete (bukan `choices` statis) karena daftar game yang
 * "boleh dipilih" itu beda-beda per guild (tergantung disabled_games server
 * itu) - `choices` di slash command didaftarkan sekali secara global ke
 * Discord dan nggak bisa berubah per-server, jadi nggak cocok buat kasus ini.
 */
async function buildAutocompleteSuggestions(guildId, focusedValue) {
    const games = await getEnabledMinigames(guildId);
    const query = String(focusedValue ?? "").toLowerCase();
    return games
        .filter((game) => game.name.toLowerCase().includes(query) || game.id.toLowerCase().includes(query))
        .slice(0, 25) // batas keras Discord: maksimal 25 suggestion
        .map((game) => ({ name: game.name, value: game.id }));
}

module.exports = {
    getEnabledMinigames,
    getDisabledGameIds,
    findMinigame,
    resolveMinigameForGuild,
    buildWebPlayUrl,
    buildPlayReply,
    buildAutocompleteSuggestions,
    TYPE_EMOJI
};
