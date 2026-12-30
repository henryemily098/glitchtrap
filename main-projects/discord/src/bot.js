const fs = require("fs");
const {
    Client,
    Collection,
    EmbedBuilder,
    Events,
    GatewayIntentBits,
    InteractionContextType,
    MessageFlags,
    Partials,
    REST,
    Routes
} = require("discord.js");
const {
    ClusterClient,
    getInfo
} = require("discord-hybrid-sharding");
const {
    Shard
} = require('discord-cross-hosting');
const Lavalink = require("./utils/lavalinkConnection");
const { broadcastState, getPlaybackRate, getEffectivePosition, setMediaClock } = require("./utils/musicState");
const { registerMusicCommandListener } = require("./utils/musicCommandListener");
const { handleLevelingMessage } = require("./utils/levelingHandler");
const { handleStarboardReaction } = require("./utils/starboardHandler");
const { handleMemberAdd, handleMemberRemove } = require("./utils/welcomeHandler");
const { isFeatureEnabled, getPrefix } = require("./utils/guildConfig");
const { runAutoMod } = require("./utils/automod");
const { handleAiModerationMessage, handleAiModerationInteraction } = require("./utils/aiModeration");
const { startTempBanScheduler } = require("./utils/tempBans");
const { handleVoiceStateUpdate, clearIdleTimer } = require("./utils/voiceIdle");
const { handleTrackError } = require("./utils/playbackFallback");
const { scheduleAutoDefer } = require("./utils/commandHelper");
const { t, getGuildLanguage } = require("./utils/i18n");
const { startHeartbeat } = require("./utils/botHeartbeat");

const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;

const rest = new REST({ version: "10" }).setToken(TOKEN);
const client = new Client({
    intents: [
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.Guilds,
        GatewayIntentBits.MessageContent
    ],
    partials: [
        Partials.Channel,
        Partials.GuildMember,
        Partials.Message,
        Partials.Reaction,
        Partials.User
    ],
    shards: getInfo().SHARD_LIST,
    shardCount: getInfo().TOTAL_SHARDS,
    // Default: tidak pernah ping @everyone/@here atau role. Fitur yang memang
    // perlu ping role (welcome) mengaturnya sendiri.
    allowedMentions: { parse: ["users"], repliedUser: true }
});

const endHandle = async(player, isRemovedDJ=false) => {
    if(isRemovedDJ) client.djGuilds.delete(player.guildId);
    client.voteSkips.delete(player.guildId);

    // PENTING (fix race condition): ambil & HAPUS entry dari messageController
    // SECARA SYNCHRONOUS di sini (sebelum await apa pun) - bukan setelah
    // message.delete() selesai seperti sebelumnya. Kenapa: kalau trackStart
    // buat lagu BERIKUTNYA kebetulan nembak nyaris bersamaan (auto-advance
    // antrian cepat), dia bakal nge-set message "Now Playing" BARU ke map
    // ini. Kalau delete()-nya baru dipanggil SETELAH await message.delete()
    // (kode lama), ada celah waktu di mana trackStart sempat nyelip nge-set
    // entry baru SEBELUM baris delete() lama itu jalan - akibatnya entry yang
    // barusan di-set trackStart itu malah ikut kehapus dari map (bukan
    // message Discord-nya, cuma referensi trackingnya) - bot jadi "lupa" ada
    // Now Playing message aktif, dan pesan itu nggak pernah kehapus lagi pas
    // lagu berikutnya ganti. Dengan capture+delete jadi 1 blok synchronous
    // (nggak ada `await` di antaranya), Node.js nggak akan pernah
    // menyelipkan event handler lain (termasuk trackStart) di tengah-tengah,
    // jadi race ini nggak mungkin kejadian lagi.
    const message = client.messageController.get(player.guildId);
    client.messageController.delete(player.guildId);

    if (message) {
        try {
            await message.delete();
        } catch (error) {
            console.log(error);
        }
    }
}
// Track dari dashboard punya requester non-snowflake, jangan dijadikan mention.
const requesterLabel = (track) =>
    /^\d{15,25}$/.test(track.requester?.id ?? "") ? `<@${track.requester.id}>` : (track.requester?.username ?? "Unknown");
const lavalink = new Lavalink(client);
lavalink.on("trackStart", async(player, track, paylod) => {
    client.voteSkips.delete(player.guildId);
    let channel = client.channels.cache.get(player.options.textChannelId);
    if(channel) {
        try {
            const embed = new EmbedBuilder()
                .setColor(client.color)
                .setAuthor({
                    iconURL: client.user.displayAvatarURL({ size: 1024 }),
                    name: "Now Playing"
                })
                .setDescription(`[${track.info.title}](${track.info.uri}) - [${requesterLabel(track)}]`)
                .setThumbnail(track.info.artworkUrl);
            let message = await channel.send({ embeds: [embed] });
            client.messageController.set(paylod.guildId, message);
        } catch (error) {
            console.log(error);
        }
    }
    const activeFilter = typeof player.getData === "function" ? player.getData("audioFilter") : null;
    setMediaClock(player, 0, { rate: getPlaybackRate(activeFilter), paused: false });
    broadcastState(client, player.guildId, player).catch(console.log);
});
lavalink.on("playerDestroy", (player) => {
    endHandle(player, true);
    clearIdleTimer(player.guildId);
    lastPlayerUpdateBroadcast.delete(player.guildId);
    broadcastState(client, player.guildId, null).catch(console.log);
});
lavalink.on("trackEnd", (player) => {
    endHandle(player);
    broadcastState(client, player.guildId, player).catch(console.log);
});
lavalink.on("queueEnd", (player) => {
    endHandle(player, true);
    broadcastState(client, player.guildId, player).catch(console.log);
});

/**
 * playerUpdate ditembak Lavalink node cukup sering (biasanya tiap beberapa
 * detik) untuk sinkronisasi posisi. Kita SENGAJA throttle broadcast-nya ke
 * Redis - kalau semua guild broadcast tiap update mentah-mentah, saat bot
 * sudah handle ratusan player aktif itu bisa membanjiri Redis pub/sub &
 * WebSocket fan-out di backend untuk manfaat yang kecil (cuma progress bar).
 * Frontend sendiri sudah interpolasi posisi secara lokal di antara update,
 * jadi cukup sinkronisasi ulang tiap ~10 detik untuk koreksi drift.
 */
const lastPlayerUpdateBroadcast = new Map();
const PLAYER_UPDATE_THROTTLE_MS = 10_000;
lavalink.on("playerUpdate", (player) => {
    if (!player?.guildId) return;
    const last = lastPlayerUpdateBroadcast.get(player.guildId) || 0;
    const now = Date.now();
    if (now - last < PLAYER_UPDATE_THROTTLE_MS) return;
    lastPlayerUpdateBroadcast.set(player.guildId, now);
    broadcastState(client, player.guildId, player).catch(console.log);
});

client.cluster = new ClusterClient(client);
client.machine = new Shard(client.cluster);

lavalink.on("trackError", (player, track, payload) => {
    handleTrackError(client, player, track, payload).catch((error) => console.log("[MUSIC] trackError:", error));
});
lavalink.nodeManager.on("connect", (node) => console.log(`[LAVALINK] Node ${node.id} tersambung`));
lavalink.nodeManager.on("disconnect", (node, reason) => console.log(`[LAVALINK] Node ${node.id} terputus:`, reason?.code ?? reason));
lavalink.nodeManager.on("error", (node, error) => console.log(`[LAVALINK] Node ${node.id} error:`, error?.message ?? error));

client.lavalink = lavalink;
client.commands = new Collection();

client.djGuilds = new Collection();
client.messageController = new Collection();
client.voteSkips = new Collection();

client.color = "#e4b400";

const folders = fs.readdirSync("./src/commands");
for (let i = 0; i < folders.length; i++) {
    // NOTE: sebelumnya path ini absolut ("/src/commands/...") sehingga hanya
    // bekerja kalau working directory persis root filesystem - diperbaiki
    // jadi relatif terhadap project supaya commands benar-benar ke-load.
    const files = fs.readdirSync(`./src/commands/${folders[i]}`).filter(file => file.endsWith(".js") && !file.startsWith("_"));
    for (let j = 0; j < files.length; j++) {
        // NOTE: sebelumnya require() tidak menyertakan sub-folder (folders[i]),
        // jadi salah tempat cari file - diperbaiki di bawah ini.
        const command = require(`./commands/${folders[i]}/${files[j]}`);
        if(command && command.data) {
            client.commands.set(command.data.name, command);
            if(command.data.aliases && command.data.aliases.length) {
                for (let k = 0; k < command.data.aliases.length; k++) {
                    client.commands.set(command.data.aliases[k], command);
                }
            }
        }
    }
}

(async() => {
    // Cukup satu cluster yang mendaftarkan command global.
    if ((getInfo().CLUSTER ?? 0) !== 0) return;
    try {
        const mapCommands = client.commands.map(cmd => {
            let data = {};
            data["name"] = cmd.data.name;
            data["description"] = cmd.data.description;
            if(cmd.data.options) data["options"] = cmd.data.options;
            data["contexts"] = [InteractionContextType.Guild]; // tidak bisa dipakai di DM
            return data;
        });
        const commands = [
            ...new Map(mapCommands.map(cmd => [cmd.name, cmd])).values()
        ];

        await rest.put(
            Routes.applicationCommands(CLIENT_ID),
            {
                body: commands
            }
        );
    } catch (error) {
        console.log(error);
    }
})();

client.on(Events.Raw, (d) => client.lavalink.sendRawData(d));
client.on(Events.ClientReady, (readyClient) => {
    console.log(`[SERVER] ${readyClient.user.username} it's ready!`);
    readyClient.cluster.triggerReady();
    readyClient.machine
        .broadcastEval(`this.guilds.cache.size`)
        .then(console.log)
        .catch(console.log);
    readyClient.lavalink.init(readyClient.user);
    // Aktifkan listener command dari dashboard (via Redis) setelah client
    // siap, supaya client.guilds.cache sudah terisi saat filter guild jalan.
    registerMusicCommandListener(readyClient);
    // Publish status/latency bot ke Redis buat dibaca halaman Admin
    // dashboard (backend Java) - lihat javadoc botHeartbeat.js.
    startHeartbeat(readyClient);
    startTempBanScheduler(readyClient);
});
/**
 * Satu titik gerbang buat SEMUA command (prefix maupun slash) - dicek di
 * sini, bukan di tiap file command, biar nambah fitur baru ke depan
 * (leveling, minigames, dst) tinggal kasih `featureFlag` di `data` command-
 * nya, nggak perlu sentuh command lain yang udah ada.
 */
async function dispatchCommand(command, source, args, type) {
    const guildId = source.guildId ?? source.guild?.id;
    const lang = await getGuildLanguage(guildId);

    if (command.data.featureFlag && guildId) {
        const enabled = await isFeatureEnabled(guildId, command.data.featureFlag);
        if (!enabled) {
            const content = t(lang, "common.featureDisabled", { feature: command.data.featureFlag });
            const payload = { content, flags: MessageFlags.Ephemeral };
            if (type === "interaction") await source.reply(payload).catch(console.log);
            else await source.reply({ content }).catch(console.log);
            return;
        }
    }

    return command.run(source, args, type, lang);
}

async function handleMessage(message) {
    if (message.author.bot || !message.guild) return;

    const prefix = await getPrefix(message.guildId);
    const isCommand = message.content.toLowerCase().startsWith(prefix.toLowerCase());
    const args = isCommand ? message.content.slice(prefix.length).trim().split(/\s+/) : [];
    const commandName = args.shift()?.toLowerCase();
    const command = commandName ? client.commands.get(commandName) : undefined;

    // Auto-mod duluan: pesan yang dihapus tidak dapat XP dan tidak dijalankan.
    // Link di command /play tidak dianggap pelanggaran anti-link.
    const allowLinks = command?.data?.name === "play";
    if (await runAutoMod(client, message, { allowLinks })) return;

    // Leveling System memberi XP untuk SETIAP pesan (bukan cuma yang bukan
    // command) - dijalankan terpisah (fire-and-forget) dari flow command di
    // bawah, supaya gagalnya satu tidak pernah mem-block yang lain.
    handleLevelingMessage(client, message).catch((error) => console.log("[LEVELING] Unhandled error:", error));

    if (!commandName) return;
    if (!command) {
        const lang = await getGuildLanguage(message.guildId);
        await message.reply({ content: t(lang, "common.commandNotFound", { command: commandName.slice(0, 50) }) });
        return;
    }
    await dispatchCommand(command, message, args, "message");
}

client.on(Events.MessageCreate, (message) => {
    handleMessage(message).catch((error) => console.log("[COMMAND] Unhandled error:", error));
    handleAiModerationMessage(client, message).catch((error) => console.log("[AI_MOD] Unhandled error:", error));
});
// Tanpa ini, filter bisa dilewati dengan mengedit pesan yang sudah terkirim.
client.on(Events.MessageUpdate, async (oldMessage, newMessage) => {
    try {
        const message = newMessage.partial ? await newMessage.fetch() : newMessage;
        if (oldMessage.content === message.content) return;
        await runAutoMod(client, message, { isEdit: true });
    } catch (error) {
        console.log("[AUTOMOD] Gagal cek pesan yang diedit:", error.message);
    }
});
client.on(Events.VoiceStateUpdate, (oldState, newState) => {
    handleVoiceStateUpdate(client, oldState, newState);
});
client.on(Events.MessageReactionAdd, (reaction, user) => {
    handleStarboardReaction(reaction, user).catch((error) => console.log("[STARBOARD] Unhandled error:", error));
});

// PENTING (bug sebelumnya): starboard cuma nangani reaksi BERTAMBAH, nggak
// pernah nangani reaksi DICABUT - handler yang sama dipasang di sini juga,
// karena logic-nya SUDAH didesain simetris (selalu hitung ulang total dari
// nol tiap kali dipanggil - lihat javadoc handleStarboardReaction), jadi
// kalau bintang turun sampai di bawah threshold, pesan starboard-nya
// otomatis kehapus, bukan nyangkut selamanya nunjukin angka yang salah.
client.on(Events.MessageReactionRemove, (reaction, user) => {
    handleStarboardReaction(reaction, user).catch((error) => console.log("[STARBOARD] Unhandled error:", error));
});

client.on(Events.GuildMemberAdd, (member) => {
    handleMemberAdd(member).catch((error) => console.log("[WELCOME] Unhandled error (join):", error));
});

client.on(Events.GuildMemberRemove, (member) => {
    handleMemberRemove(member).catch((error) => console.log("[WELCOME] Unhandled error (leave):", error));
});

client.on(Events.InteractionCreate, (interaction) => {
    if (interaction.isButton() && interaction.customId?.startsWith("ai_mod:")) {
        handleAiModerationInteraction(interaction).catch((error) => console.log("[AI_MOD] Button error:", error));
        return;
    }
    // Autocomplete request (misal user lagi ngetik di option "nama" pada
    // /minigame-play) - beda event dari isCommand(), harus ditangani
    // terpisah dan HARUS dijawab pakai respond(), bukan reply()/editReply().
    if (interaction.isAutocomplete()) {
        const command = client.commands.get(interaction.commandName);
        if (command && typeof command.autocomplete === "function") {
            command.autocomplete(interaction).catch(console.log);
        }
        return;
    }
    if(interaction.isCommand()) {
        const command = client.commands.get(interaction.commandName);
        if(!command) {
            getGuildLanguage(interaction.guildId).then((lang) => {
                interaction
                    .reply({ content: t(lang, "common.commandNotFound", { command: interaction.commandName }), flags: MessageFlags.Ephemeral })
                    .catch(console.log);
            });
            return;
        }
        if (!interaction.inGuild()) return;
        const cancelAutoDefer = scheduleAutoDefer(interaction);
        dispatchCommand(command, interaction, [], "interaction")
            .catch(console.log)
            .finally(cancelAutoDefer);
    }
})
client.login(process.env.TOKEN);