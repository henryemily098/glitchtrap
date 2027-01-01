/**
 * Registry handler buat minigame yang type-nya "discord" (dimainkan langsung
 * di dalam chat, bukan diarahkan ke web). Sengaja dipisah dari
 * `data/minigames.js` (yang cuma data) supaya logic permainan nggak numpuk
 * jadi satu file raksasa begitu jumlah game-nya nambah.
 *
 * Kontrak tiap handler: { start({ source, lang, game }) => Promise<ReplyPayload> }
 * `ReplyPayload` = object yang valid dilempar ke `reply(source, type, payload)`
 * dari commandHelper.js (embeds/components/content, dst).
 *
 * Cara nambah minigame discord baru:
 *   1. Tambah entry di data/minigames.js dengan type: "discord"
 *   2. Bikin file baru di folder ini, misal games/guessTheAnimatronic.js,
 *      export { start(ctx) { ... } }
 *   3. Daftarkan di map HANDLERS di bawah dengan key = id minigame-nya
 *
 * Belum ada satupun game tipe "discord" yang diimplementasi saat ini -
 * map ini sengaja dikosongkan dulu. `buildPlayReply` di utils/minigames.js
 * sudah nangani kasus "id ada tapi handler belum terdaftar" secara aman.
 */
const HANDLERS = {
    "rock-paper-scissors": require("./rockPaperScissors"),
    "fnaf-trivia": require("./fnafTrivia"),
};

function getDiscordGameHandler(gameId) {
    return HANDLERS[gameId] ?? null;
}

module.exports = { getDiscordGameHandler };
