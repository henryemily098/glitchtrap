const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const { reply, errorEmbed } = require("../../utils/commandHelper");
const { internalRequest } = require("../../utils/backendClient");
const { resolveMinigameForGuild } = require("../../utils/minigames");

const DASHBOARD_URL = process.env.DASHBOARD_URL || "http://localhost:3000";

const VISIBILITY_CHOICES = [
    { name: "Public Local (Same Server Only)", value: "PUBLIC_LOCAL" },
    { name: "Public Global (Cross-Server)", value: "PUBLIC_GLOBAL" },
    { name: "Private (Room Code Only)", value: "PRIVATE" }
];

const TIME_CHOICES = [
    { name: "Unlimited (No Limit)", value: 0 },
    { name: "10 seconds", value: 10 },
    { name: "15 seconds", value: 15 },
    { name: "20 seconds", value: 20 },
    { name: "30 seconds", value: 30 },
    { name: "45 seconds", value: 45 },
    { name: "60 seconds", value: 60 }
];

function formatTimeLabel(sec, isId) {
    return sec === 0 ? (isId ? "Tanpa Batas" : "Unlimited") : `${sec}s`;
}

module.exports = {
    data: {
        name: "trivia-room",
        description: "Manage FNaF Trivia multiplayer rooms (max 10 players, 1 active host globally)",
        featureFlag: "minigames_enabled",
        options: [
            {
                name: "create",
                description: "Create a new FNaF Trivia multiplayer room",
                type: 1,
                options: [
                    { name: "visibility", description: "Room visibility", type: 3, required: false, choices: VISIBILITY_CHOICES },
                    { name: "max_players", description: "Maximum players (2-10, default 10)", type: 4, required: false, min_value: 2, max_value: 10 },
                    { name: "time_per_question", description: "Time per question (seconds)", type: 4, required: false, choices: TIME_CHOICES },
                    { name: "amount", description: "Number of questions (1-15, default 5)", type: 4, required: false, min_value: 1, max_value: 15 },
                    { name: "category", description: "FNaF category (default: all)", type: 3, required: false }
                ]
            },
            {
                name: "join",
                description: "Join a room with a code",
                type: 1,
                options: [
                    { name: "code", description: "Room code (6 characters)", type: 3, required: true }
                ]
            },
            {
                name: "random",
                description: "Join a random public room (local first, then global)",
                type: 1
            },
            {
                name: "list",
                description: "List open public rooms waiting for players",
                type: 1
            },
            {
                name: "leave",
                description: "Leave a room (or close it if you are the host)",
                type: 1,
                options: [
                    { name: "code", description: "Room code", type: 3, required: true }
                ]
            }
        ]
    },
    async run(source, args, type, lang) {
        const isId = lang === "id";
        if (type !== "interaction") {
            return reply(source, type, {
                embeds: [errorEmbed(source.client, isId
                    ? "Gunakan slash command `/trivia-room` untuk mengelola room multiplayer."
                    : "Please use the `/trivia-room` slash command to manage multiplayer rooms.")]
            });
        }

        if (source.guildId) {
            const { status } = await resolveMinigameForGuild("fnaf-trivia", source.guildId);
            if (status === "disabled_guild") {
                return reply(source, type, {
                    embeds: [errorEmbed(source.client, isId
                        ? "Minigame **FNaF Trivia** sedang dinonaktifkan oleh admin di server ini."
                        : "The **FNaF Trivia** minigame is currently disabled in this server.")]
                });
            }
        }

        const sub = source.options.getSubcommand();
        const user = source.user;
        const guildId = source.guildId || "";
        const webUrl = `${DASHBOARD_URL}/minigames/${guildId}/fnaf-trivia`;

        if (sub === "create") {
            const visibility = source.options.getString("visibility") || "PUBLIC_LOCAL";
            const maxPlayers = source.options.getInteger("max_players") || 10;
            const timePerQuestion = source.options.getInteger("time_per_question") ?? 20;
            const amount = source.options.getInteger("amount") || 5;
            const category = source.options.getString("category") || "all";

            try {
                const room = await internalRequest("/api/v1/internal/trivia/rooms", {
                    method: "POST",
                    body: {
                        hostUserId: user.id,
                        hostUsername: user.username,
                        hostAvatar: user.displayAvatarURL({ extension: "png", size: 128 }),
                        guildId,
                        visibility,
                        maxPlayers,
                        timePerQuestion,
                        category,
                        difficulty: "all",
                        amount,
                        lang: isId ? "id" : "en"
                    }
                });

                const embed = new EmbedBuilder()
                    .setColor(0x9333ea)
                    .setTitle(`🐰 FNaF Trivia Room Created — \`${room.code}\``)
                    .setDescription(isId
                        ? `Host: **${user.username}**\nBagikan kode **\`${room.code}\`** atau buka langsung lewat web untuk mulai pertandingan!\n\n*Catatan: Leaderboard room bersifat sementara & hilang 24 jam setelah selesai.*`
                        : `Host: **${user.username}**\nShare code **\`${room.code}\`** or open the web hub to start the match!\n\n*Note: Room leaderboards are temporary & expire 24 hours after finishing.*`)
                    .addFields(
                        { name: isId ? "Visibilitas" : "Visibility", value: `\`${room.visibility}\``, inline: true },
                        { name: isId ? "Maks Pemain" : "Max Players", value: `${room.maxPlayers}`, inline: true },
                        { name: isId ? "Waktu / Soal" : "Time / Q", value: formatTimeLabel(room.timePerQuestion, isId), inline: true }
                    );

                const row = new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setLabel(isId ? "Buka Room di Web" : "Open Room on Web")
                        .setStyle(ButtonStyle.Link)
                        .setURL(webUrl)
                );

                return reply(source, type, { embeds: [embed], components: [row] });
            } catch (err) {
                const isConflict = String(err.message || "").includes("409");
                return reply(source, type, {
                    embeds: [errorEmbed(source.client, isConflict
                        ? (isId
                            ? "Kamu sudah menjadi host di 1 room aktif lain (global maks 1 host room per user). Tutup room tersebut dulu dengan `/trivia-room leave` — tapi kamu tetap bisa gabung room lain sebagai anggota!"
                            : "You are already hosting another active room (max 1 hosted room globally). Close it first with `/trivia-room leave` — you can still join other rooms as a member!")
                        : (isId ? "Gagal membuat room trivia." : "Failed to create trivia room."))],
                    ephemeral: true
                });
            }
        }

        if (sub === "list") {
            try {
                const data = await internalRequest(`/api/v1/internal/trivia/rooms/public?guildId=${encodeURIComponent(guildId)}`);
                const rooms = data?.rooms || [];
                if (rooms.length === 0) {
                    return reply(source, type, {
                        embeds: [new EmbedBuilder()
                            .setColor(0x9333ea)
                            .setTitle("🌐 Public FNaF Trivia Rooms")
                            .setDescription(isId ? "Belum ada room publik yang menunggu pemain. Buat dengan `/trivia-room create`!" : "No open public rooms right now. Create one with `/trivia-room create`!")]
                    });
                }
                const lines = rooms.slice(0, 10).map((r) => {
                    const scope = r.visibility === "PUBLIC_GLOBAL" ? "🌍 GLOBAL" : "🏠 LOCAL";
                    return `**\`${r.code}\`** • ${scope} • Host: **${r.hostUsername}** • ${r.playerCount}/${r.maxPlayers} • ${formatTimeLabel(r.timePerQuestion, isId)}${r.timePerQuestion === 0 ? "" : "/Q"}`;
                });
                return reply(source, type, {
                    embeds: [new EmbedBuilder()
                        .setColor(0x22c55e)
                        .setTitle("🌐 Public FNaF Trivia Rooms")
                        .setDescription(lines.join("\n"))]
                });
            } catch {
                return reply(source, type, { embeds: [errorEmbed(source.client, isId ? "Gagal memuat daftar room." : "Failed to load rooms.")] });
            }
        }

        if (sub === "random") {
            try {
                const room = await internalRequest("/api/v1/internal/trivia/rooms/random", {
                    method: "POST",
                    body: {
                        userId: user.id,
                        username: user.username,
                        avatar: user.displayAvatarURL({ extension: "png", size: 128 }),
                        guildId,
                        lang: isId ? "id" : "en"
                    }
                });
                const row = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setLabel(isId ? "Main di Web Hub" : "Play on Web Hub").setStyle(ButtonStyle.Link).setURL(webUrl)
                );
                return reply(source, type, {
                    embeds: [new EmbedBuilder()
                        .setColor(0x22c55e)
                        .setTitle(`✅ Joined Room \`${room.code}\``)
                        .setDescription(isId
                            ? `Kamu berhasil bergabung ke room milik **${room.hostUsername}** (${room.players.length}/${room.maxPlayers} pemain, ${formatTimeLabel(room.timePerQuestion, isId)}${room.timePerQuestion === 0 ? "" : "/soal"}).`
                            : `Joined **${room.hostUsername}**'s room (${room.players.length}/${room.maxPlayers} players, ${formatTimeLabel(room.timePerQuestion, isId)}${room.timePerQuestion === 0 ? "" : "/Q"}).`)],
                    components: [row]
                });
            } catch {
                return reply(source, type, {
                    embeds: [errorEmbed(source.client, isId ? "Belum ada room publik tersedia saat ini." : "No open public rooms available right now.")]
                });
            }
        }

        if (sub === "join") {
            const code = source.options.getString("code").trim().toUpperCase();
            try {
                const room = await internalRequest(`/api/v1/internal/trivia/rooms/${encodeURIComponent(code)}/join`, {
                    method: "POST",
                    body: {
                        userId: user.id,
                        username: user.username,
                        avatar: user.displayAvatarURL({ extension: "png", size: 128 }),
                        guildId,
                        lang: isId ? "id" : "en"
                    }
                });
                const row = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setLabel(isId ? "Main di Web Hub" : "Play on Web Hub").setStyle(ButtonStyle.Link).setURL(webUrl)
                );
                return reply(source, type, {
                    embeds: [new EmbedBuilder()
                        .setColor(0x22c55e)
                        .setTitle(`✅ Joined Room \`${room.code}\``)
                        .setDescription(isId
                            ? `Berhasil gabung sebagai anggota di room **${room.hostUsername}** (${room.players.length}/${room.maxPlayers}).`
                            : `Joined **${room.hostUsername}**'s room (${room.players.length}/${room.maxPlayers}).`)],
                    components: [row]
                });
            } catch (err) {
                return reply(source, type, {
                    embeds: [errorEmbed(source.client, isId ? "Gagal gabung room. Cek kode room atau pastikan room tidak penuh/terkunci lokal." : "Failed to join room. Check the code or server visibility.")]
                });
            }
        }

        if (sub === "leave") {
            const code = source.options.getString("code").trim().toUpperCase();
            try {
                const res = await internalRequest(`/api/v1/internal/trivia/rooms/${encodeURIComponent(code)}/leave`, {
                    method: "POST",
                    body: { userId: user.id }
                });
                return reply(source, type, {
                    embeds: [new EmbedBuilder()
                        .setColor(0xf59e0b)
                        .setDescription(res?.closed
                            ? (isId ? `Room **\`${code}\`** telah ditutup. Kamu sekarang bisa host room baru!` : `Room **\`${code}\`** has been closed. You can now host a new room!`)
                            : (isId ? `Kamu keluar dari room **\`${code}\`**.` : `You left room **\`${code}\`**.`))],
                    ephemeral: true
                });
            } catch {
                return reply(source, type, { embeds: [errorEmbed(source.client, isId ? "Room tidak ditemukan." : "Room not found.")] });
            }
        }
    }
};
