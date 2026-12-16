const { buildToggleRunner } = require("./_shared");

module.exports = {
    data: { name: "stop", description: "Hentikan pemutaran & keluar dari voice channel", aliases: ["leave", "disconnect"], featureFlag: "music_enabled" },
    run: buildToggleRunner("STOP", "music.stop.notActive", "music.stop.done", { requireModerator: true })
};
