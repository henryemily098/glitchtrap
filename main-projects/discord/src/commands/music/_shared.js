/**
 * Bukan file command (tidak punya `data`), jadi aman - loader di bot.js
 * hanya mendaftarkan file yang punya `command.data`.
 */
const { reply, errorEmbed, successEmbed } = require("../../utils/commandHelper");
const { executeMusicAction, checkMusicAccess } = require("../../utils/musicActions");
const { t } = require("../../utils/i18n");

/**
 * @param {object} [options]
 * @param {boolean} [options.requireModerator] - kalau true, command dibatasi
 *   pakai isMusicController (isModerator() ATAU DJ aktif - lihat
 *   musicActions.js). Dipakai buat pause/resume/stop (yang dibatasi) -
 *   SENGAJA default false/tidak dipasang buat /skip biasa (yang TETAP
 *   kebuka buat siapa aja di voice channel).
 */
function buildToggleRunner(action, alreadyKey, successKey, options = {}) {
    return async function run(source, args, type, lang) {
        const denied = await checkMusicAccess(source.client, source.member, source.guild, { needController: !!options.requireModerator });
        if (denied) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, denied))] });
        }

        const guildId = source.guildId ?? source.guild?.id;
        const result = await executeMusicAction(source.client, guildId, action, {});

        if (!result.ok) {
            const msg = result.reason === "NO_ACTIVE_PLAYER" ? t(lang, "music.noActivePlayer") : t(lang, alreadyKey);
            return reply(source, type, { embeds: [errorEmbed(source.client, msg)] });
        }
        return reply(source, type, { embeds: [successEmbed(source.client, t(lang, successKey))] });
    };
}

module.exports = { buildToggleRunner };
