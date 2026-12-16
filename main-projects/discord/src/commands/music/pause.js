const { buildToggleRunner } = require("./_shared");

module.exports = {
    data: { name: "pause", description: "Jeda lagu yang sedang diputar", featureFlag: "music_enabled" },
    run: buildToggleRunner("PAUSE", "music.pause.already", "music.pause.done", { requireModerator: true })
};
