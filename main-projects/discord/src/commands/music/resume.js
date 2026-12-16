const { buildToggleRunner } = require("./_shared");

module.exports = {
    data: { name: "resume", description: "Lanjutkan lagu yang dijeda", aliases: ["unpause"], featureFlag: "music_enabled" },
    run: buildToggleRunner("RESUME", "music.resume.already", "music.resume.done", { requireModerator: true })
};
