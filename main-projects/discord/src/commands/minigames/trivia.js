const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    EmbedBuilder,
    ComponentType
} = require("discord.js");
const { reply, errorEmbed, getArg } = require("../../utils/commandHelper");
const { internalRequest } = require("../../utils/backendClient");

const CATEGORY_CHOICES = [
    { name: "All FNaF", value: "all" },
    { name: "FNaF 1", value: "fnaf1" },
    { name: "FNaF 2", value: "fnaf2" },
    { name: "FNaF 3", value: "fnaf3" },
    { name: "FNaF 4", value: "fnaf4" },
    { name: "Sister Location", value: "sl" },
    { name: "FFPS / Pizzeria Simulator", value: "ffps" },
    { name: "Ultimate Custom Night", value: "ucn" },
    { name: "Help Wanted", value: "hw" },
    { name: "Security Breach", value: "sb" },
    { name: "Voice Lines & Quotes", value: "quote" },
    { name: "Books & Novels", value: "books" },
    { name: "FNaF Movie", value: "movie" },
    { name: "General Lore", value: "general" }
];

const DIFFICULTY_CHOICES = [
    { name: "All", value: "all" },
    { name: "Easy (+10)", value: "easy" },
    { name: "Medium (+20)", value: "medium" },
    { name: "Hard (+35)", value: "hard" }
];

const LABELS = ["A", "B", "C", "D"];

function formatLives(lives, maxLives = 3) {
    return "🔋".repeat(Math.max(0, lives)) + "🪫".repeat(Math.max(0, maxLives - lives));
}

function buildQuestionEmbed(q, idx, total, lives, score, streak, lang, timePerQuestion = 20, selected = null, correct = null, extraNote = null) {
    const isId = lang === "id";
    const diffLabel = q.difficulty ? q.difficulty.toUpperCase() : "MEDIUM";
    const catLabel = (q.category || "general").toUpperCase();

    let color = 0x9333ea; // purple
    if (correct === true) color = 0x22c55e;
    if (correct === false) color = 0xef4444;

    const optionsText = (q.options || [])
        .map((opt, i) => {
            let prefix = `**${LABELS[i]}.**`;
            if (selected !== null) {
                if (i === q.answerIndex) prefix = `✅ **${LABELS[i]}.**`;
                else if (i === selected && !correct) prefix = `❌ **${LABELS[i]}.**`;
            }
            return `${prefix} ${opt}`;
        })
        .join("\n");

    const embed = new EmbedBuilder()
        .setColor(color)
        .setTitle(`🐰 FNaF Trivia — ${idx + 1}/${total}`)
        .setDescription(
            `**${q.question}**\n\n${optionsText}` +
            (extraNote ? `\n\n${extraNote}` : "") +
            (selected !== null && q.explanation ? `\n\n💡 *${q.explanation}*` : "")
        )
        .addFields(
            { name: isId ? "Kategori" : "Category", value: `\`${catLabel}\``, inline: true },
            { name: isId ? "Tingkat" : "Difficulty", value: `\`${diffLabel}\``, inline: true },
            { name: isId ? "Baterai" : "Battery", value: formatLives(lives), inline: true },
            { name: isId ? "Skor Sesi" : "Session Pts", value: `**${score}**`, inline: true },
            { name: "Streak", value: `🔥 **${streak}**`, inline: true },
            { name: isId ? "Diajukan oleh" : "Submitted by", value: q.submittedByName || "Glitchtrap Core", inline: true }
        )
        .setFooter({
            text: selected === null
                ? (timePerQuestion === 0
                    ? (isId ? "Waktu menjawab: Tanpa Batas • Gunakan /trivia-submit untuk kirim soal!" : "Time limit: Unlimited • Use /trivia-submit to contribute questions!")
                    : (isId ? `Waktu menjawab: ${timePerQuestion} detik • Gunakan /trivia-submit untuk kirim soal!` : `Time limit: ${timePerQuestion}s • Use /trivia-submit to contribute questions!`))
                : (isId ? "Menyiapkan ronde berikutnya..." : "Preparing next round...")
        });

    return embed;
}

function buildButtons(options, disabled = false, selected = null, answerIndex = null) {
    const row = new ActionRowBuilder();
    for (let i = 0; i < Math.min(4, options.length); i++) {
        let style = ButtonStyle.Secondary;
        if (disabled && answerIndex !== null) {
            if (i === answerIndex) style = ButtonStyle.Success;
            else if (i === selected && selected !== answerIndex) style = ButtonStyle.Danger;
        }
        row.addComponents(
            new ButtonBuilder()
                .setCustomId(`fnaf_trivia_${i}`)
                .setLabel(LABELS[i])
                .setStyle(style)
                .setDisabled(disabled)
        );
    }
    return row;
}

module.exports = {
    data: {
        name: "trivia",
        description: "Play FNaF Trivia (multi-platform trivia game)",
        featureFlag: "minigames_enabled",
        options: [
            {
                name: "category",
                description: "Select a FNaF category",
                type: 3,
                required: false,
                choices: CATEGORY_CHOICES
            },
            {
                name: "difficulty",
                description: "Difficulty level",
                type: 3,
                required: false,
                choices: DIFFICULTY_CHOICES
            },
            {
                name: "amount",
                description: "Number of questions (1-15, default 5)",
                type: 4,
                required: false,
                min_value: 1,
                max_value: 15
            },
            {
                name: "time_per_question",
                description: "Time per question (seconds, 0 for unlimited, default 20)",
                type: 4,
                required: false,
                choices: [
                    { name: "Unlimited (No Limit)", value: 0 },
                    { name: "10 seconds", value: 10 },
                    { name: "15 seconds", value: 15 },
                    { name: "20 seconds", value: 20 },
                    { name: "30 seconds", value: 30 },
                    { name: "45 seconds", value: 45 },
                    { name: "60 seconds", value: 60 }
                ]
            }
        ]
    },
    async run(source, args, type, lang) {
        const isId = lang === "id";
        if (source.guildId) {
            const { resolveMinigameForGuild } = require("../../utils/minigames");
            const { status } = await resolveMinigameForGuild("fnaf-trivia", source.guildId);
            if (status === "disabled_guild") {
                return reply(source, type, {
                    embeds: [errorEmbed(source.client, isId
                        ? "Minigame **FNaF Trivia** sedang dinonaktifkan oleh admin di server ini."
                        : "The **FNaF Trivia** minigame is currently disabled by an admin in this server.")]
                });
            }
        }
        const user = type === "interaction" ? source.user : source.author;
        const category = type === "interaction" ? (getArg(source, args, type, "category") || "all") : (args[0] || "all");
        const difficulty = type === "interaction" ? (getArg(source, args, type, "difficulty") || "all") : (args[1] || "all");
        const rawAmount = type === "interaction" ? getArg(source, args, type, "amount") : parseInt(args[2], 10);
        const amount = Math.max(1, Math.min(Number.isFinite(rawAmount) ? rawAmount : 5, 15));
        const rawTime = type === "interaction" ? getArg(source, args, type, "time_per_question") : parseInt(args[3], 10);
        const timePerQuestion = rawTime === 0
            ? 0
            : Math.max(10, Math.min(Number.isFinite(rawTime) ? rawTime : 20, 60));
        const timeLabel = timePerQuestion === 0 ? (isId ? "Tanpa Batas" : "Unlimited") : `${timePerQuestion}s`;

        let data;
        try {
            const params = new URLSearchParams({
                category,
                difficulty,
                amount: String(amount),
                lang: isId ? "id" : "en"
            });
            data = await internalRequest(`/api/v1/internal/trivia/questions?${params.toString()}`);
        } catch (err) {
            console.error("[TRIVIA] Failed to fetch questions:", err?.message || err);
            return reply(source, type, {
                embeds: [errorEmbed(source.client, isId
                    ? "Gagal terhubung ke bank soal FNaF Trivia. Coba beberapa saat lagi."
                    : "Failed to connect to the FNaF Trivia question bank. Please try again later.")]
            });
        }

        const questions = data?.questions || [];
        if (questions.length === 0) {
            return reply(source, type, {
                embeds: [errorEmbed(source.client, isId
                    ? `Belum ada soal yang cocok untuk kategori \`${category}\` & tingkat \`${difficulty}\`.`
                    : `No approved questions found for category \`${category}\` & difficulty \`${difficulty}\`.`)]
            });
        }

        let lives = 3;
        let sessionScore = 0;
        let correctCount = 0;
        let streak = 0;
        let sentMsg = null;

        for (let i = 0; i < questions.length; i++) {
            const q = questions[i];
            const embed = buildQuestionEmbed(q, i, questions.length, lives, sessionScore, streak, lang, timePerQuestion);
            const row = buildButtons(q.options, false);

            if (!sentMsg) {
                sentMsg = await reply(source, type, { embeds: [embed], components: [row] });
            } else {
                await sentMsg.edit({ embeds: [embed], components: [row] }).catch(() => {});
            }

            if (!sentMsg) return;

            let chosenIndex = null;
            let timedOut = false;

            try {
                const interaction = await sentMsg.awaitMessageComponent({
                    componentType: ComponentType.Button,
                    time: timePerQuestion === 0 ? 15 * 60 * 1000 : timePerQuestion * 1000,
                    filter: (btn) => {
                        if (btn.user.id !== user.id) {
                            btn.reply({
                                content: isId ? "Ini sesi trivia milik orang lain! Ketik `/trivia` untuk main sendiri." : "This trivia session belongs to someone else! Run `/trivia` to start your own.",
                                ephemeral: true
                            }).catch(() => {});
                            return false;
                        }
                        return btn.customId.startsWith("fnaf_trivia_");
                    }
                });
                chosenIndex = parseInt(interaction.customId.replace("fnaf_trivia_", ""), 10);
                await interaction.deferUpdate().catch(() => {});
            } catch {
                timedOut = true;
                chosenIndex = -1;
            }

            const isCorrect = !timedOut && chosenIndex === q.answerIndex;
            let earned = 0;
            try {
                await internalRequest("/api/v1/internal/trivia/answer", {
                    method: "POST",
                    body: {
                        questionId: q.id,
                        selectedIndex: chosenIndex,
                        lang: isId ? "id" : "en"
                    }
                });
            } catch {
                // Tetap lanjutkan sesi lokal meski sinkron statistik gagal
            }

            if (isCorrect) {
                streak += 1;
                const base = q.difficulty === "easy" ? 10 : q.difficulty === "hard" ? 35 : 20;
                earned = base + Math.min(Math.max(0, streak - 1) * 5, 25);
                sessionScore += earned;
                correctCount += 1;
            } else {
                streak = 0;
                lives -= 1;
            }

            const note = timedOut
                ? (isId ? "⏰ **Waktu habis!**" : "⏰ **Time's up!**")
                : isCorrect
                    ? (isId ? `✅ **Benar!** +${earned} poin` : `✅ **Correct!** +${earned} pts`)
                    : (isId ? "❌ **Salah!**" : "❌ **Wrong!**");

            const feedbackEmbed = buildQuestionEmbed(q, i, questions.length, lives, sessionScore, streak, lang, timePerQuestion, chosenIndex, isCorrect, note);
            const feedbackRow = buildButtons(q.options, true, chosenIndex, q.answerIndex);
            await sentMsg.edit({ embeds: [feedbackEmbed], components: [feedbackRow] }).catch(() => {});

            if (lives <= 0) {
                await new Promise((r) => setTimeout(r, 1800));
                break;
            }
            if (i < questions.length - 1) {
                await new Promise((r) => setTimeout(r, 2200));
            }
        }

        const powerOut = lives <= 0;
        const isVictory = !powerOut && correctCount >= questions.length / 2;
        const summaryEmbed = new EmbedBuilder()
            .setColor(powerOut ? 0xef4444 : isVictory ? 0xf59e0b : 0x22c55e)
            .setTitle(powerOut
                ? (isId ? "🔌 Power Outage — Game Over!" : "🔌 Power Outage — Game Over!")
                : isVictory
                    ? (isId ? "🎉🎊 HURRAY! FNaF Trivia Selesai! 🎊🎉" : "🎉🎊 HURRAY! FNaF Trivia Complete! 🎊🎉")
                    : (isId ? "🎉 Sesi FNaF Trivia Selesai!" : "🎉 FNaF Trivia Complete!"))
            .setDescription(
                (isVictory
                    ? (isId
                        ? "🥳 **Selamat! Kamu berhasil menjawab setengah atau lebih soal dengan benar!**\n\n"
                        : "🥳 **Awesome job! You nailed at least half of the questions!**\n\n")
                    : "") +
                (isId
                    ? `Hasil sesi singleplayer untuk **${user.username}** (${timeLabel}${timePerQuestion === 0 ? "" : "/soal"}).`
                    : `Singleplayer session results for **${user.username}** (${timeLabel}${timePerQuestion === 0 ? "" : "/Q"}).`)
            )
            .addFields(
                { name: isId ? "Jawaban Benar" : "Correct", value: `**${correctCount}/${questions.length}**`, inline: true },
                { name: isId ? "Total Poin Sesi" : "Session Points", value: `**+${sessionScore}**`, inline: true },
                { name: isId ? "Sisa Baterai" : "Battery Left", value: formatLives(lives), inline: true }
            )
            .setFooter({ text: isId ? "Mau mabar? Gunakan /trivia-room create atau /trivia-room random!" : "Want multiplayer? Use /trivia-room create or /trivia-room random!" });

        await sentMsg.edit({ embeds: [summaryEmbed], components: [] }).catch(() => {});
    }
};
