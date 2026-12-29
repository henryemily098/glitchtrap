const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, MessageFlags } = require("discord.js");
const { t } = require("../utils/i18n");

const CHOICES = ["rock", "paper", "scissors"];
const EMOJI = { rock: "🪨", paper: "📄", scissors: "✂️" };
const GAME_TIMEOUT_MS = 60_000;

/** Aturan RPS klasik: key mengalahkan value-nya. */
const BEATS = { rock: "scissors", paper: "rock", scissors: "paper" };

function buildChoiceRow(lang, disabled = false) {
    return new ActionRowBuilder().addComponents(
        CHOICES.map((choice) =>
            new ButtonBuilder()
                .setCustomId(`rps_${choice}`)
                .setLabel(`${EMOJI[choice]} ${t(lang, `minigames.rps.choices.${choice}`)}`)
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(disabled)
        )
    );
}

function buildWaitingEmbed(client, lang) {
    return new EmbedBuilder()
        .setColor(client.color || "#e4b400")
        .setTitle(t(lang, "minigames.rps.waitingTitle"))
        .setDescription(t(lang, "minigames.rps.waitingDescription"));
}

/**
 * Rock-Paper-Scissors "open challenge" - 1 pesan publik, tombol yang sama
 * dipakai buat "gabung + langsung pilih" sekaligus (bukan langkah terpisah
 * "accept challenge" dulu baru "pilih gerakan"), biar tetap muat dalam
 * kontrak command generik /minigame-play (cuma 1 parameter nama game, nggak
 * ada slot buat pilih lawan). 2 ORANG BERBEDA pertama yang klik tombol =
 * yang main; user yang sama nggak bisa "lawan diri sendiri".
 *
 * Pilihan tiap pemain TETAP RAHASIA dari lawannya sampai dua-duanya udah
 * milih - konfirmasi pilihan dibalas EPHEMERAL (cuma keliatan buat yang
 * klik), pesan publiknya cuma nunjukin status "sudah/belum milih" tanpa
 * bocorin pilihan apa yang diambil.
 */
async function start({ source, lang }) {
    const client = source.client;
    const payload = {
        embeds: [buildWaitingEmbed(client, lang)],
        components: [buildChoiceRow(lang)]
    };

    const onSent = async (message) => {
        /** @type {Map<string, string>} userId -> choice */
        const picks = new Map();

        const collector = message.createMessageComponentCollector({
            componentType: ComponentType.Button,
            time: GAME_TIMEOUT_MS
        });

        collector.on("collect", async (interaction) => {
            const choice = interaction.customId.replace("rps_", "");
            if (!CHOICES.includes(choice)) return;

            if (picks.has(interaction.user.id)) {
                await interaction.reply({ content: t(lang, "minigames.rps.alreadyChosen"), flags: MessageFlags.Ephemeral }).catch(() => {});
                return;
            }

            picks.set(interaction.user.id, choice);
            await interaction.reply({
                content: t(lang, "minigames.rps.chosenEphemeral", { choice: `${EMOJI[choice]} ${t(lang, `minigames.rps.choices.${choice}`)}` }),
                flags: MessageFlags.Ephemeral
            }).catch(() => {});

            if (picks.size === 1) {
                // Masih nunggu lawan - update status publik tanpa bocorin pilihan.
                const [firstUserId] = picks.keys();
                const waitingEmbed = buildWaitingEmbed(client, lang)
                    .setDescription(t(lang, "minigames.rps.waitingForOpponent", { user: `<@${firstUserId}>` }));
                await message.edit({ embeds: [waitingEmbed], components: [buildChoiceRow(lang)] }).catch(() => {});
                return;
            }

            // Sudah 2 pemain beda - langsung selesaikan game & stop collector.
            collector.stop("resolved");
        });

        collector.on("end", async (_collected, reason) => {
            if (reason === "resolved" && picks.size >= 2) {
                const [[userA, choiceA], [userB, choiceB]] = [...picks.entries()];
                const resultEmbed = buildResultEmbed(client, lang, { userA, choiceA, userB, choiceB });
                await message.edit({ embeds: [resultEmbed], components: [buildChoiceRow(lang, true)] }).catch(() => {});
                return;
            }

            // Timeout - nggak ada/cuma 1 orang yang gabung dalam batas waktu.
            const timeoutEmbed = new EmbedBuilder()
                .setColor(client.color || "#e4b400")
                .setTitle(t(lang, "minigames.rps.waitingTitle"))
                .setDescription(t(lang, "minigames.rps.timeout"));
            await message.edit({ embeds: [timeoutEmbed], components: [buildChoiceRow(lang, true)] }).catch(() => {});
        });
    };

    return { payload, onSent };
}

function buildResultEmbed(client, lang, { userA, choiceA, userB, choiceB }) {
    const embed = new EmbedBuilder().setColor(client.color || "#e4b400").setTitle(t(lang, "minigames.rps.resultTitle"));

    const line = (userId, choice) => `<@${userId}> - ${EMOJI[choice]} ${t(lang, `minigames.rps.choices.${choice}`)}`;
    const description = `${line(userA, choiceA)}\n${line(userB, choiceB)}\n\n`;

    if (choiceA === choiceB) {
        embed.setDescription(description + t(lang, "minigames.rps.resultDraw"));
        return embed;
    }

    const aWins = BEATS[choiceA] === choiceB;
    const winnerId = aWins ? userA : userB;
    const loserId = aWins ? userB : userA;
    embed.setDescription(description + t(lang, "minigames.rps.resultWinner", { winner: `<@${winnerId}>`, loser: `<@${loserId}>` }));
    return embed;
}

module.exports = { start };
