const { buildToggleRunner } = require("./_shared");

module.exports = {
    data: { name: "resume", description: "Resume the paused track", aliases: ["unpause"], featureFlag: "music_enabled" },
    run: buildToggleRunner("RESUME", "music.resume.already", "music.resume.done", { requireModerator: true })
};
