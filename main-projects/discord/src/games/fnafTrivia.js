const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const DASHBOARD_URL = process.env.DASHBOARD_URL || "http://localhost:3000";

/**
 * Handler untuk `/minigame-play fnaf-trivia` dan `/minigame-random`:
 * Menampilkan panduan cara main di Discord (selaras dengan guide di web)
 * plus tombol direct link untuk bermain lewat Web Hub.
 */
module.exports = {
    async start({ source, lang, game }) {
        const isId = lang === "id";
        const webUrl = `${DASHBOARD_URL}/minigames/${source.guildId || ""}/${game?.id || "fnaf-trivia"}`;

        const steps = isId
            ? [
                "1️⃣ Gunakan **`/trivia`** untuk main solo langsung di Discord — bisa pilih `category`, `difficulty`, `amount`, dan `time_per_question` (`10–60 detik` atau **`Unlimited`**).",
                "2️⃣ Jawab dengan menekan tombol **A, B, C, atau D**. Kamu punya **3 baterai nyawa** per sesi solo.",
                "3️⃣ Gunakan **`/trivia-room create`** (`Private` / `Public Local` / `Public Global`, maks 10 pemain) atau **`/trivia-room random`** untuk multiplayer. **1 user maks 1 room host aktif secara global.**",
                "4️⃣ Gunakan **`/trivia-submit`** untuk mengajukan soal FNaF baru ke antrian review admin."
            ]
            : [
                "1️⃣ Use **`/trivia`** to play solo directly inside Discord — optionally pick `category`, `difficulty`, `amount`, and `time_per_question` (`10–60s` or **`Unlimited`**).",
                "2️⃣ Answer by clicking buttons **A, B, C, or D**. You have **3 battery lives** per solo session.",
                "3️⃣ Use **`/trivia-room create`** (`Private` / `Public Local` / `Public Global`, max 10 players) or **`/trivia-room random`** to play multiplayer. **Each user can only host 1 active room globally.**",
                "4️⃣ Use **`/trivia-submit`** to contribute new FNaF questions to the admin review queue."
            ];

        const embed = new EmbedBuilder()
            .setColor(0x9333ea)
            .setTitle(isId ? "🐰 FNaF Trivia — Panduan Bermain" : "🐰 FNaF Trivia — How to Play")
            .setDescription(
                (isId
                    ? "FNaF Trivia bisa dimainkan langsung lewat **Discord** maupun **Web Arcade**! Pilih salah satu perintah di bawah untuk mulai:"
                    : "FNaF Trivia is playable on both **Discord** and the **Web Arcade**! Use any of the commands below to start:") +
                "\n\n" +
                steps.join("\n")
            )
            .addFields({
                name: isId ? "Perintah Tersedia" : "Available Commands",
                value: "`/trivia` • `/trivia-room create` • `/trivia-room join` • `/trivia-room random` • `/trivia-submit`"
            })
            .setFooter({
                text: isId
                    ? "Ingin bermain dengan musik kotak Marionette & mode multiplayer visual? Klik tombol di bawah!"
                    : "Want the Marionette music box soundtrack & visual multiplayer lobby? Click the button below!"
            });

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setLabel(isId ? "Main di Web Arcade" : "Play on Web Arcade")
                .setStyle(ButtonStyle.Link)
                .setURL(webUrl)
        );

        return {
            payload: {
                embeds: [embed],
                components: [row]
            }
        };
    }
};
