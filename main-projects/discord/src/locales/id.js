module.exports = {
    // --- Umum ---
    "common.featureDisabled": "Fitur `{feature}` sedang dinonaktifkan di server ini. Minta admin buat nyalain lewat dashboard.",
    "common.commandNotFound": "`{command}` nggak tersedia atau sudah dihapus!",
    "common.mentionUser": "Sebutkan user-nya (mention atau ID).",
    "common.userNotInGuild": "User itu nggak ada di server ini.",
    "common.noPermissionInvoker": "Kamu nggak punya izin buat aksi ini.",
    "common.noPermissionBot": "Bot nggak punya izin buat aksi ini - cek role bot di server settings.",
    "common.cannotModerateOwner": "Nggak bisa moderasi pemilik server.",
    "common.cannotModerateSelf": "Nggak bisa moderasi diri sendiri.",
    "common.targetRoleTooHighInvoker": "Role target sama tinggi atau lebih tinggi dari role kamu.",
    "common.targetRoleTooHighBot": "Role target sama tinggi atau lebih tinggi dari role bot - bot nggak bisa aksi.",
    "common.noReasonGiven": "Tidak ada alasan diberikan.",

    // --- Musik: umum ---
    "music.noActivePlayer": "Tidak ada lagu yang sedang diputar.",
    "music.voiceChannelRequired": "Kamu harus berada di voice channel dulu!",
    "music.differentVoiceChannel": "Bot sedang aktif di voice channel lain di server ini.",

    // --- Musik: play ---
    "music.play.needQuery": "Masukkan judul lagu atau URL!",
    "music.play.notFound": "Lagu tidak ditemukan.",
    "music.play.addedPlaylist": "✅ Menambahkan playlist **{name}** ({count} lagu) ke antrean.",
    "music.play.addedTrack": "✅ Menambahkan **{title}** ke antrean.",

    // --- Musik: pause/resume/skip/stop ---
    "music.pause.done": "⏸️ Lagu dijeda.",
    "music.pause.already": "Lagu sudah dijeda.",
    "music.resume.done": "▶️ Lagu dilanjutkan.",
    "music.resume.already": "Lagu sudah diputar.",
    "music.skip.done": "⏭️ Lagu dilewati.",
    "music.skip.noTrack": "Tidak ada lagu untuk dilewati.",
    "music.stop.done": "⏹️ Pemutaran dihentikan, bot keluar dari voice channel.",
    "music.stop.notActive": "Bot tidak sedang aktif.",

    // --- Musik: loop ---
    "music.loop.invalidMode": "Mode harus salah satu dari: off, track, queue.",
    "music.loop.set": "🔁 Mode loop diatur ke **{mode}**.",

    // --- Musik: nowplaying ---
    "music.nowplaying.title": "Now Playing",
    "music.nowplaying.duration": "Durasi",
    "music.nowplaying.volume": "Volume",
    "music.nowplaying.requester": "Requester",

    // --- Musik: queue ---
    "music.queue.empty": "Antrean kosong.",
    "music.queue.title": "📜 Antrean Lagu",
    "music.queue.nowPlaying": "Sedang diputar",
    "music.queue.noMoreTracks": "_Tidak ada lagu setelah ini._",
    "music.queue.moreTracks": "_+{count} lagu lainnya_",

    // --- Musik: remove ---
    "music.remove.invalidNumber": "Nomor tidak valid. Antrean saat ini punya {count} lagu.",
    "music.remove.done": "🗑️ **{title}** dihapus dari antrean.",

    // --- Musik: skip-to ---
    "music.skipTo.invalidNumber": "Nomor tidak valid. Antrean saat ini punya {count} lagu.",
    "music.skipTo.done": "⏭️ Lompat ke **{title}**.",

    // --- Musik: shuffle ---
    "music.shuffle.tooShort": "Antrean minimal butuh 2 lagu untuk diacak.",
    "music.shuffle.done": "🔀 Antrean diacak.",

    // --- Musik: volume ---
    "music.volume.invalid": "Masukkan angka 0-100.",
    "music.volume.set": "🔊 Volume diatur ke **{level}%**.",

    // --- Moderasi: umum (field embed) ---
    "moderation.field.server": "Server",
    "moderation.field.reason": "Alasan",
    "moderation.field.target": "Target",
    "moderation.field.moderator": "Moderator",
    "moderation.field.duration": "Durasi",
    "moderation.field.totalWarnings": "Total peringatan",
    "moderation.field.autoEscalation": "⚡ Auto-eskalasi",
    "moderation.autoEscalationValue": "Aksi `{action}` otomatis dijalankan (sesuai aturan di dashboard).",

    // --- Moderasi: ban ---
    "moderation.ban.dmTitle": "Kamu di-ban",
    "moderation.ban.logTitle": "🔨 User Di-ban",
    "moderation.ban.failed": "Gagal ban user - cek permission bot.",

    // --- Moderasi: kick ---
    "moderation.kick.dmTitle": "Kamu di-kick",
    "moderation.kick.logTitle": "👢 User Di-kick",
    "moderation.kick.failed": "Gagal kick user - cek permission bot.",

    // --- Moderasi: timeout/untimeout ---
    "moderation.timeout.invalidDuration": "Durasi nggak valid. Format: angka + s/m/h/d, maksimal 28d (contoh: 10m, 2h, 1d).",
    "moderation.timeout.dmTitle": "Kamu di-timeout",
    "moderation.timeout.logTitle": "🔇 User Di-timeout",
    "moderation.timeout.failed": "Gagal timeout user - cek permission bot.",
    "moderation.untimeout.notTimedOut": "User itu lagi nggak di-timeout.",
    "moderation.untimeout.logTitle": "🔊 Timeout Dihapus",
    "moderation.untimeout.failed": "Gagal hapus timeout - cek permission bot.",

    // --- Moderasi: unban ---
    "moderation.unban.needUserId": "Masukkan user ID yang mau di-unban.",
    "moderation.unban.logTitle": "✅ Ban Dicabut",
    "moderation.unban.failed": "Gagal unban - pastikan user ID benar dan memang lagi di-ban.",

    // --- Moderasi: purge ---
    "moderation.purge.noPermissionBot": "Bot nggak punya izin Manage Messages.",
    "moderation.purge.invalidAmount": "Jumlah harus angka 1-100.",
    "moderation.purge.failed": "Gagal menghapus pesan.",
    "moderation.purge.done": "🧹 {count} pesan dihapus. {note}",
    "moderation.purge.doneNote": "(sebagian pesan lebih tua dari 14 hari, dilewati)",

    // --- Moderasi: warn/warnings/unwarn ---
    "moderation.warn.dmTitle": "Kamu mendapat peringatan",
    "moderation.warn.logTitle": "⚠️ Warning Diberikan",
    "moderation.warnings.none": "User ini belum punya peringatan.",
    "moderation.warnings.title": "⚠️ Riwayat Peringatan - {count} total",
    "moderation.unwarn.invalidNumber": "Nomor nggak valid. User ini punya {count} peringatan.",
    "moderation.unwarn.done": "🗑️ Peringatan dihapus: \"{reason}\"",

    // --- Leveling: umum ---
    "leveling.levelUp.announcement": "🎉 Selamat {user}, kamu baru saja mencapai **level {level}**!",
    "leveling.notTracked": "User itu belum punya XP tercatat di server ini.",

    // --- Leveling: rank ---
    "leveling.rank.title": "📊 Rank {username}",
    "leveling.rank.level": "Level",
    "leveling.rank.xp": "Total XP",
    "leveling.rank.rank": "Peringkat",
    "leveling.rank.nextLevel": "XP menuju level berikutnya",

    // --- Leveling: leaderboard ---
    "leveling.leaderboard.title": "🏆 Papan Peringkat {guildName} - Top {count}",
    "leveling.leaderboard.empty": "Belum ada yang mendapat XP di server ini.",
    "leveling.leaderboard.viewFull": "Lihat leaderboard lengkap",

    // --- Leveling: level-set ---
    "leveling.set.invalidLevel": "Level harus berupa angka bulat 0 atau lebih.",
    "leveling.set.done": "✅ Level {user} berhasil diatur ke **{level}**.",

    // --- Leveling: level-reset ---
    "leveling.reset.done": "🗑️ XP dan level {user} telah direset ke 0.",

    // --- Leveling: level-add ---
    "leveling.add.invalidAmount": "Jumlah XP harus berupa angka bulat positif.",
    "leveling.add.done": "✅ Menambahkan **{amount} XP** ke {user} (sekarang level **{level}**).",

    // --- Leveling: role rewards ---
    "leveling.rewards.invalidLevel": "Level harus berupa angka bulat 1 atau lebih.",
    "leveling.rewards.alreadyExists": "Sudah ada role reward untuk level {level}. Hapus dulu kalau mau menggantinya.",
    "leveling.rewards.added": "✅ Anggota yang mencapai level **{level}** sekarang akan mendapat role <@&{roleId}>.",
    "leveling.rewards.removed": "🗑️ Role reward untuk level **{level}** telah dihapus.",
    "leveling.rewards.notFound": "Tidak ada role reward yang diatur untuk level itu.",
    "leveling.rewards.listTitle": "🎁 Role Reward per Level",
    "leveling.rewards.listEmpty": "Belum ada role reward level yang dikonfigurasi.",
    "leveling.rewards.listEntry": "**Level {level}** → <@&{roleId}>",

    // --- Leveling: gagal koneksi backend ---
    "leveling.backendError": "Gagal menghubungi layanan leveling. Coba lagi sesaat lagi.",

    // --- Minigames: umum ---
    "minigames.notFound": "Minigame `{query}` tidak ditemukan atau sedang tidak aktif.",
    "minigames.disabled": "**{name}** sedang tidak tersedia untuk dimainkan saat ini.",

    // --- Minigames: list ---
    "minigames.list.title": "🕹️ Daftar Minigame",
    "minigames.list.empty": "Belum ada minigame yang aktif saat ini.",
    "minigames.list.footer": "Pakai /minigame-play <nama> buat mulai main!",

    // --- Minigames: info ---
    "minigames.info.type": "Tipe",
    "minigames.info.typeWeb": "🌐 Website",
    "minigames.info.typeDiscord": "🎮 Langsung di Discord",
    "minigames.info.status": "Status",
    "minigames.info.statusEnabled": "✅ Aktif",
    "minigames.info.statusDisabled": "⛔ Nonaktif",
    "minigames.info.playHint": "Mainkan dengan {command}",

    // --- Minigames: play ---
    "minigames.play.webFooter": "Klik tombol di bawah buat mulai main di website.",
    "minigames.play.webButton": "🌐 Mainkan di Web",
    "minigames.play.discordNotImplemented": "**{name}** ada di daftar, tapi belum bisa dimainkan langsung di Discord (handler-nya belum dibuat).",

    // --- Minigames: announce ---
    "minigames.announce.invalidChannel": "Channel tidak valid - pilih text channel yang bisa diakses bot.",
    "minigames.announce.title": "📢 Ayo Main Minigame!",
    "minigames.announce.footer": "Pakai {command} <nama> di channel manapun buat mulai main.",
    "minigames.announce.done": "✅ Pengumuman minigame berhasil dikirim ke {channel}.",
    "minigames.announce.failed": "Gagal mengirim pengumuman ke channel itu.",

    // --- Minigames: Rock-Paper-Scissors ---
    "minigames.rps.waitingTitle": "🎮 Batu-Gunting-Kertas",
    "minigames.rps.waitingDescription": "Klik salah satu tombol buat gabung! 2 orang berbeda pertama yang milih gerakan bakal main lawan-lawanan.",
    "minigames.rps.waitingForOpponent": "{user} sudah siap! Menunggu pemain kedua gabung...",
    "minigames.rps.chosenEphemeral": "Kamu memilih {choice}! Menunggu lawan kamu...",
    "minigames.rps.alreadyChosen": "Kamu sudah milih buat ronde ini.",
    "minigames.rps.timeout": "Nggak ada yang gabung tepat waktu. Tantangan ini sudah kedaluwarsa.",
    "minigames.rps.resultTitle": "🎮 Batu-Gunting-Kertas - Hasil",
    "minigames.rps.resultDraw": "Seri! 🤝",
    "minigames.rps.resultWinner": "🏆 {winner} menang lawan {loser}!",
    "minigames.rps.choices.rock": "Batu",
    "minigames.rps.choices.paper": "Kertas",
    "minigames.rps.choices.scissors": "Gunting",
    "music.sameVoiceRequired": "Masuk dulu ke voice channel yang sama dengan bot.",
    "music.skip.voted": "🗳️ Suara skip masuk: **{votes}/{required}**. Yang lain bisa ikut vote dengan command yang sama.",
    "music.skip.alreadyVoted": "Kamu sudah vote skip untuk lagu ini (**{votes}/{required}**).",
    "music.play.unsafeUrl": "Link itu tidak bisa diputar (hanya alamat web publik yang diizinkan).",
    "music.missingVoicePermission": "Aku tidak punya izin untuk melihat, masuk, atau bicara di voice channel itu.",
    "moderation.automod.profanity": "Pesanmu dihapus: mengandung kata terlarang.",
    "moderation.automod.links": "Pesanmu dihapus: link tidak diizinkan di sini.",
    "moderation.automod.spam": "Pesanmu dihapus: kamu mengirim pesan terlalu cepat.",
    "moderation.automod.caps": "Pesanmu dihapus: terlalu banyak huruf kapital.",
    "moderation.automod.logTitle": "🛡️ Auto-Mod",
    "leveling.rewards.invalidRole": "Role itu tidak bisa jadi reward (@everyone, role milik bot, dan role Administrator tidak diizinkan).",
    "leveling.rewards.roleTooHigh": "Kamu hanya bisa memasang role reward yang berada di bawah role tertinggimu.",
    "leveling.rewards.roleTooHighBot": "Role itu di atas role tertinggiku, jadi aku tidak bisa membagikannya.",
    "music.fallback.used": "⚠️ YouTube gagal memutar **{title}**. Diganti versi SoundCloud: **{replacement}**",
    "music.fallback.failed": "⚠️ Gagal memutar **{title}**.",
    "music.filter.invalidPreset": "Preset filter audio tidak valid.",
    "music.filter.set": "🎚️ Filter audio diubah ke **{preset}**.",
    "music.filter.reset": "🎚️ Filter audio dikembalikan ke **Normal**."
};
