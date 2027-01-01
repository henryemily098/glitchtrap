const { buildToggleRunner } = require("./_shared");

module.exports = {
    data: { name: "pause", description: "Pause the currently playing track", featureFlag: "music_enabled" },
    run: buildToggleRunner("PAUSE", "music.pause.already", "music.pause.done", { requireModerator: true })
};
