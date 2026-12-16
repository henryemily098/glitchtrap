const { buildToggleRunner } = require("./_shared");

module.exports = {
    data: { name: "skip", description: "Lewati lagu saat ini", aliases: ["s"], featureFlag: "music_enabled" },
    run: buildToggleRunner("SKIP", "music.skip.noTrack", "music.skip.done")
};
