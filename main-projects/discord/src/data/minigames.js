/**
 * Daftar minigame HARDCODE - bukan dari database.
 *
 * PENTING: array ini sengaja "dicopy" manual dari `client/data/minigames.ts`
 * (bukan di-fetch dari backend), karena minigame memang didesain hardcode di
 * kedua sisi. Kalau nambah/ubah/hapus minigame, WAJIB update dua tempat:
 *   1. client/data/minigames.ts   (buat ditampilkan & dimainkan di web)
 *   2. discord/src/data/minigames.js (file ini, buat command Discord)
 *
 * Field:
 * - id          : slug unik, HARUS sama persis dengan `id` di client/data/minigames.ts
 *                 (dipakai buat nyusun URL /minigames/[id]/[gameId] di sisi web)
 * - name        : nama tampilan
 * - type        : "web"     -> dimainkan di browser, command cuma ngasih link
 *                 "discord" -> dimainkan langsung di Discord, butuh handler
 *                              terdaftar di `discord/src/games/index.js`
 * - description : deskripsi singkat (ditampilkan di /minigames & /minigame-info)
 * - enabled     : on/off global buat minigame ini (bukan per-server - kalau
 *                 mau on/off per-server, itu diatur lewat featureFlag
 *                 "minigames_enabled" di level kategori, bukan di sini)
 */
const minigameList = [
    {
        id: "circus-baby-arcade",
        name: "FNaF SL: Circus Baby Minigame",
        type: "web",
        description: "Guide Circus Baby to distribute cupcakes to the children and collect the ice cream before the shift matrix collapse.",
        enabled: true
    },
    {
        id: "rock-paper-scissors",
        name: "Rock-Scissors-Paper",
        type: "discord",
        description: "Play rock-paper-scissors with your friends on Discord.",
        enabled: true
    },
    {
        id: "fnaf-trivia",
        name: "FNaF Trivia",
        type: "discord",
        description: "Multi-platform Five Nights at Freddy's trivia on Discord & Web with global leaderboard and community submissions.",
        enabled: true
    }

    // Contoh kalau nanti nambah minigame tipe "discord":
    // {
    //     id: "guess-the-animatronic",
    //     name: "Guess the Animatronic",
    //     type: "discord",
    //     description: "Tebak animatronic dari siluetnya lewat tombol pilihan ganda.",
    //     enabled: true
    // }
    // -> lalu daftarkan handler-nya di discord/src/games/index.js dengan
    //    key "guess-the-animatronic".
];

module.exports = { minigameList };
