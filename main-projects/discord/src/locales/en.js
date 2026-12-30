module.exports = {
    // --- Common ---
    "common.featureDisabled": "The `{feature}` feature is currently disabled on this server. Ask an admin to enable it from the dashboard.",
    "common.commandNotFound": "`{command}` is not available or has been removed!",
    "common.mentionUser": "Mention the user or provide their ID.",
    "common.userNotInGuild": "That user isn't in this server.",
    "common.noPermissionInvoker": "You don't have permission to do this.",
    "common.noPermissionBot": "The bot doesn't have permission for this - check the bot's role in server settings.",
    "common.cannotModerateOwner": "You can't moderate the server owner.",
    "common.cannotModerateSelf": "You can't moderate yourself.",
    "common.targetRoleTooHighInvoker": "The target's role is equal to or higher than yours.",
    "common.targetRoleTooHighBot": "The target's role is equal to or higher than the bot's - the bot can't act on them.",
    "common.noReasonGiven": "No reason was given.",

    // --- Music: general ---
    "music.noActivePlayer": "No track is currently playing.",
    "music.voiceChannelRequired": "You need to be in a voice channel first!",
    "music.differentVoiceChannel": "The bot is currently active in a different voice channel on this server.",

    // --- Music: play ---
    "music.play.needQuery": "Enter a song title or URL!",
    "music.play.notFound": "No track found.",
    "music.play.addedPlaylist": "✅ Added playlist **{name}** ({count} tracks) to the queue.",
    "music.play.addedTrack": "✅ Added **{title}** to the queue.",

    // --- Music: pause/resume/skip/stop ---
    "music.pause.done": "⏸️ Track paused.",
    "music.pause.already": "The track is already paused.",
    "music.resume.done": "▶️ Track resumed.",
    "music.resume.already": "The track is already playing.",
    "music.skip.done": "⏭️ Track skipped.",
    "music.skip.noTrack": "There's no track to skip.",
    "music.stop.done": "⏹️ Playback stopped, bot left the voice channel.",
    "music.stop.notActive": "The bot isn't currently active.",

    // --- Music: loop ---
    "music.loop.invalidMode": "Mode must be one of: off, track, queue.",
    "music.loop.set": "🔁 Loop mode set to **{mode}**.",

    // --- Music: nowplaying ---
    "music.nowplaying.title": "Now Playing",
    "music.nowplaying.duration": "Duration",
    "music.nowplaying.volume": "Volume",
    "music.nowplaying.requester": "Requester",

    // --- Music: queue ---
    "music.queue.empty": "The queue is empty.",
    "music.queue.title": "📜 Music Queue",
    "music.queue.nowPlaying": "Now playing",
    "music.queue.noMoreTracks": "_No more tracks after this._",
    "music.queue.moreTracks": "_+{count} more tracks_",

    // --- Music: remove ---
    "music.remove.invalidNumber": "Invalid number. The queue currently has {count} tracks.",
    "music.remove.done": "🗑️ **{title}** removed from the queue.",

    // --- Music: skip-to ---
    "music.skipTo.invalidNumber": "Invalid number. The queue currently has {count} tracks.",
    "music.skipTo.done": "⏭️ Jumped to **{title}**.",

    // --- Music: shuffle ---
    "music.shuffle.tooShort": "The queue needs at least 2 tracks to shuffle.",
    "music.shuffle.done": "🔀 Queue shuffled.",

    // --- Music: volume ---
    "music.volume.invalid": "Enter a number between 0-100.",
    "music.volume.set": "🔊 Volume set to **{level}%**.",

    // --- Moderation: common (embed fields) ---
    "moderation.field.server": "Server",
    "moderation.field.reason": "Reason",
    "moderation.field.target": "Target",
    "moderation.field.moderator": "Moderator",
    "moderation.field.duration": "Duration",
    "moderation.field.totalWarnings": "Total warnings",
    "moderation.field.autoEscalation": "⚡ Auto-escalation",
    "moderation.autoEscalationValue": "Action `{action}` was automatically executed (per the rules set in the dashboard).",

    // --- Moderation: ban ---
    "moderation.ban.dmTitle": "You've been banned",
    "moderation.ban.logTitle": "🔨 User Banned",
    "moderation.ban.failed": "Failed to ban the user - check the bot's permissions.",

    // --- Moderation: kick ---
    "moderation.kick.dmTitle": "You've been kicked",
    "moderation.kick.logTitle": "👢 User Kicked",
    "moderation.kick.failed": "Failed to kick the user - check the bot's permissions.",

    // --- Moderation: timeout/untimeout ---
    "moderation.timeout.invalidDuration": "Invalid duration. Format: number + s/m/h/d, max 28d (e.g. 10m, 2h, 1d).",
    "moderation.timeout.dmTitle": "You've been timed out",
    "moderation.timeout.logTitle": "🔇 User Timed Out",
    "moderation.timeout.failed": "Failed to time out the user - check the bot's permissions.",
    "moderation.untimeout.notTimedOut": "That user isn't currently timed out.",
    "moderation.untimeout.logTitle": "🔊 Timeout Removed",
    "moderation.untimeout.failed": "Failed to remove timeout - check the bot's permissions.",

    // --- Moderation: unban ---
    "moderation.unban.needUserId": "Enter the user ID to unban.",
    "moderation.unban.logTitle": "✅ Ban Lifted",
    "moderation.unban.failed": "Failed to unban - make sure the user ID is correct and actually banned.",

    // --- Moderation: purge ---
    "moderation.purge.noPermissionBot": "The bot doesn't have the Manage Messages permission.",
    "moderation.purge.invalidAmount": "Amount must be a number between 1-100.",
    "moderation.purge.failed": "Failed to delete messages.",
    "moderation.purge.done": "🧹 {count} messages deleted. {note}",
    "moderation.purge.doneNote": "(some messages were older than 14 days and were skipped)",

    // --- Moderation: warn/warnings/unwarn ---
    "moderation.warn.dmTitle": "You've received a warning",
    "moderation.warn.logTitle": "⚠️ Warning Issued",
    "moderation.warnings.none": "This user has no warnings.",
    "moderation.warnings.title": "⚠️ Warning History - {count} total",
    "moderation.unwarn.invalidNumber": "Invalid number. This user has {count} warnings.",
    "moderation.unwarn.done": "🗑️ Warning removed: \"{reason}\"",

    // --- Leveling: general ---
    "leveling.levelUp.announcement": "🎉 GG {user}, you just reached **level {level}**!",
    "leveling.notTracked": "That user has no recorded XP in this server yet.",

    // --- Leveling: rank ---
    "leveling.rank.title": "📊 {username}'s Rank",
    "leveling.rank.level": "Level",
    "leveling.rank.xp": "Total XP",
    "leveling.rank.rank": "Rank",
    "leveling.rank.nextLevel": "XP to next level",

    // --- Leveling: leaderboard ---
    "leveling.leaderboard.title": "🏆 {guildName} Leaderboard - Top {count}",
    "leveling.leaderboard.empty": "No one has earned XP in this server yet.",
    "leveling.leaderboard.viewFull": "View the full leaderboard",

    // --- Leveling: level-set ---
    "leveling.set.invalidLevel": "Level must be a whole number of 0 or higher.",
    "leveling.set.done": "✅ {user}'s level has been set to **{level}**.",

    // --- Leveling: level-reset ---
    "leveling.reset.done": "🗑️ {user}'s XP and level have been reset to 0.",

    // --- Leveling: level-add ---
    "leveling.add.invalidAmount": "The XP amount must be a positive whole number.",
    "leveling.add.done": "✅ Added **{amount} XP** to {user} (now level **{level}**).",

    // --- Leveling: role rewards ---
    "leveling.rewards.invalidLevel": "Level must be a whole number of 1 or higher.",
    "leveling.rewards.alreadyExists": "There's already a role reward set for level {level}. Remove it first if you want to replace it.",
    "leveling.rewards.added": "✅ Members reaching level **{level}** will now receive the <@&{roleId}> role.",
    "leveling.rewards.removed": "🗑️ Role reward for level **{level}** has been removed.",
    "leveling.rewards.notFound": "There's no role reward set for that level.",
    "leveling.rewards.listTitle": "🎁 Level Role Rewards",
    "leveling.rewards.listEmpty": "No level role rewards have been configured yet.",
    "leveling.rewards.listEntry": "**Level {level}** → <@&{roleId}>",

    // --- Leveling: generic backend failure ---
    "leveling.backendError": "Failed to reach the leveling service. Please try again in a moment.",

    // --- Minigames: general ---
    "minigames.notFound": "Minigame `{query}` was not found or is currently inactive.",
    "minigames.disabled": "**{name}** is not available to play right now.",

    // --- Minigames: list ---
    "minigames.list.title": "🕹️ Minigame List",
    "minigames.list.empty": "There are no active minigames right now.",
    "minigames.list.footer": "Use /minigame-play <name> to start playing!",

    // --- Minigames: info ---
    "minigames.info.type": "Type",
    "minigames.info.typeWeb": "🌐 Website",
    "minigames.info.typeDiscord": "🎮 In Discord",
    "minigames.info.status": "Status",
    "minigames.info.statusEnabled": "✅ Enabled",
    "minigames.info.statusDisabled": "⛔ Disabled",
    "minigames.info.playHint": "Play it with {command}",

    // --- Minigames: play ---
    "minigames.play.webFooter": "Click the button below to start playing on the website.",
    "minigames.play.webButton": "🌐 Play on Web",
    "minigames.play.discordNotImplemented": "**{name}** is listed, but can't be played directly in Discord yet (handler not implemented).",

    // --- Minigames: announce ---
    "minigames.announce.invalidChannel": "Invalid channel - pick a text channel the bot can access.",
    "minigames.announce.title": "📢 Come Play Some Minigames!",
    "minigames.announce.footer": "Use {command} <name> in any channel to start playing.",
    "minigames.announce.done": "✅ Minigame announcement sent to {channel}.",
    "minigames.announce.failed": "Failed to send the announcement to that channel.",

    // --- Minigames: Rock-Paper-Scissors ---
    "minigames.rps.waitingTitle": "🎮 Rock-Paper-Scissors",
    "minigames.rps.waitingDescription": "Click a button below to join! The first 2 different people to pick a move will play against each other.",
    "minigames.rps.waitingForOpponent": "{user} is ready! Waiting for a second player to join...",
    "minigames.rps.chosenEphemeral": "You picked {choice}! Waiting for your opponent...",
    "minigames.rps.alreadyChosen": "You've already made your pick for this round.",
    "minigames.rps.timeout": "Nobody else joined in time. This challenge has expired.",
    "minigames.rps.resultTitle": "🎮 Rock-Paper-Scissors - Results",
    "minigames.rps.resultDraw": "It's a draw! 🤝",
    "minigames.rps.resultWinner": "🏆 {winner} wins against {loser}!",
    "minigames.rps.choices.rock": "Rock",
    "minigames.rps.choices.paper": "Paper",
    "minigames.rps.choices.scissors": "Scissors",
    "music.sameVoiceRequired": "Join the same voice channel as the bot first.",
    "music.skip.voted": "🗳️ Skip vote counted: **{votes}/{required}**. Others can vote with the same command.",
    "music.skip.alreadyVoted": "You already voted to skip this song (**{votes}/{required}**).",
    "music.play.unsafeUrl": "That link can't be played (only public web addresses are allowed).",
    "music.missingVoicePermission": "I don't have permission to view, connect, or speak in that voice channel.",
    "moderation.automod.profanity": "Your message was removed: it contains a blocked word.",
    "moderation.automod.links": "Your message was removed: links are not allowed here.",
    "moderation.automod.spam": "Your message was removed: you're sending messages too fast.",
    "moderation.automod.caps": "Your message was removed: too many capital letters.",
    "moderation.automod.logTitle": "🛡️ Auto-Mod",
    "leveling.rewards.invalidRole": "That role can't be used as a reward (@everyone, bot-managed, and Administrator roles are not allowed).",
    "leveling.rewards.roleTooHigh": "You can only set reward roles below your own highest role.",
    "leveling.rewards.roleTooHighBot": "That role is above my highest role, so I can't assign it.",
    "music.fallback.used": "⚠️ YouTube couldn't play **{title}**. Queued the SoundCloud version instead: **{replacement}**",
    "music.fallback.failed": "⚠️ Couldn't play **{title}**.",
    "music.filter.invalidPreset": "Invalid audio filter preset.",
    "music.filter.set": "🎚️ Audio filter set to **{preset}**.",
    "music.filter.reset": "🎚️ Audio filter reset to **Normal**."
};
