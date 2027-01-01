const { buildToggleRunner } = require("./_shared");

module.exports = {
    data: { name: "stop", description: "Stop playback and leave the voice channel", aliases: ["leave", "disconnect"], featureFlag: "music_enabled" },
    run: buildToggleRunner("STOP", "music.stop.notActive", "music.stop.done", { requireModerator: true })
};
