const { EmbedBuilder } = require("discord.js");
const { reply, errorEmbed, getArg } = require("../../utils/commandHelper");
const { internalRequest } = require("../../utils/backendClient");

const CATEGORY_CHOICES = [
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
    { name: "Easy", value: "easy" },
    { name: "Medium", value: "medium" },
    { name: "Hard", value: "hard" }
];

module.exports = {
    data: {
        name: "trivia-submit",
        description: "Submit a new FNaF Trivia question for admin review",
        featureFlag: "minigames_enabled",
        options: [
            { name: "category", description: "FNaF game or topic category", type: 3, required: true, choices: CATEGORY_CHOICES },
            { name: "difficulty", description: "Difficulty level", type: 3, required: true, choices: DIFFICULTY_CHOICES },
            { name: "question", description: "Question text", type: 3, required: true },
            { name: "option_a", description: "Option A", type: 3, required: true },
            { name: "option_b", description: "Option B", type: 3, required: true },
            { name: "option_c", description: "Option C", type: 3, required: true },
            { name: "option_d", description: "Option D", type: 3, required: true },
            {
                name: "answer",
                description: "Correct answer (A/B/C/D)",
                type: 3,
                required: true,
                choices: [
                    { name: "A", value: "0" },
                    { name: "B", value: "1" },
                    { name: "C", value: "2" },
                    { name: "D", value: "3" }
                ]
            },
            { name: "explanation", description: "Short explanation or lore fact (optional)", type: 3, required: false }
        ]
    },
    async run(source, args, type, lang) {
        const isId = lang === "id";
        if (type !== "interaction") {
            return reply(source, type, {
                embeds: [errorEmbed(source.client, isId
                    ? "Gunakan slash command `/trivia-submit` untuk mengajukan soal baru, atau kirim lewat halaman `/trivia` di web."
                    : "Please use the `/trivia-submit` slash command, or submit via the `/trivia` page on the web.")]
            });
        }

        const user = source.user;
        const category = getArg(source, args, type, "category");
        const difficulty = getArg(source, args, type, "difficulty");
        const question = getArg(source, args, type, "question");
        const options = [
            getArg(source, args, type, "option_a"),
            getArg(source, args, type, "option_b"),
            getArg(source, args, type, "option_c"),
            getArg(source, args, type, "option_d")
        ];
        const answerIndex = parseInt(getArg(source, args, type, "answer"), 10);
        const explanation = getArg(source, args, type, "explanation") || null;

        try {
            const payload = {
                category,
                topic: category === "quote" ? "quote" : "lore",
                difficulty,
                questionEn: question,
                questionId: isId ? question : null,
                optionsEn: options,
                optionsId: isId ? options : null,
                answerIndex,
                explanationEn: explanation,
                explanationId: isId ? explanation : null,
                submittedById: user.id,
                submittedByName: user.username
            };

            const created = await internalRequest("/api/v1/internal/trivia/submit", {
                method: "POST",
                body: payload
            });

            const embed = new EmbedBuilder()
                .setColor(0x22c55e)
                .setTitle(isId ? "📬 Soal Berhasil Diajukan!" : "📬 Question Submitted!")
                .setDescription(isId
                    ? `Terima kasih **${user.username}**! Soal kamu masuk ke antrian review admin dengan ID **#${created?.id ?? "?"}**. Setelah disetujui, soalmu akan muncul di Web & Discord lengkap dengan namamu.`
                    : `Thanks **${user.username}**! Your question is now in the admin review queue (ID **#${created?.id ?? "?"}**). Once approved, it will appear on both Web & Discord with your credit.`)
                .addFields(
                    { name: isId ? "Pertanyaan" : "Question", value: question.slice(0, 500) },
                    { name: isId ? "Kategori" : "Category", value: `\`${category.toUpperCase()}\``, inline: true },
                    { name: isId ? "Tingkat" : "Difficulty", value: `\`${difficulty.toUpperCase()}\``, inline: true },
                    { name: "Status", value: "`PENDING REVIEW`", inline: true }
                );

            return reply(source, type, { embeds: [embed], ephemeral: true });
        } catch (err) {
            const isLimit = String(err.message || "").includes("429");
            return reply(source, type, {
                embeds: [errorEmbed(source.client, isLimit
                    ? (isId ? "Kamu sudah mencapai batas maksimal 5 soal pending dalam 24 jam." : "You've reached the limit of 5 pending submissions in 24 hours.")
                    : (isId ? "Gagal mengirim soal. Pastikan semua kolom terisi benar." : "Failed to submit question. Please check all fields."))],
                ephemeral: true
            });
        }
    }
};
