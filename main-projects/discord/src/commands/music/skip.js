const { reply, errorEmbed, successEmbed, getCallerUser } = require("../../utils/commandHelper");
const { executeMusicAction } = require("../../utils/musicActions");
const { listListeners } = require("../../utils/voiceUtils");
const { registerSkipVote } = require("../../utils/voteSkip");
const { t } = require("../../utils/i18n");

module.exports = {
    data: { name: "skip", description: "Skip the current track (uses voting with multiple listeners)", aliases: ["s"], featureFlag: "music_enabled" },
    async run(source, args, type, lang) {
        const { client, guild } = source;
        const fail = (key) => reply(source, type, { embeds: [errorEmbed(client, t(lang, key))] });

        // Publik: siapa pun yang sedang mendengarkan boleh, tanpa perlu jadi DJ.
        const player = client.lavalink.getPlayer(guild.id);
        if (!player?.queue.current) return fail("music.skip.noTrack");
        if (source.member?.voice?.channelId !== player.voiceChannelId) return fail("music.sameVoiceRequired");

        const listeners = listListeners(client, guild, player.voiceChannelId);
        const vote = registerSkipVote(client, guild.id, player.queue.current.encoded, getCallerUser(source, type).id, listeners);

        if (!vote.passed) {
            const key = vote.alreadyVoted ? "music.skip.alreadyVoted" : "music.skip.voted";
            return reply(source, type, { embeds: [successEmbed(client, t(lang, key, { votes: vote.votes, required: vote.required }))] });
        }

        const result = await executeMusicAction(client, guild.id, "SKIP", {});
        if (!result.ok) return fail("music.skip.noTrack");
        return reply(source, type, { embeds: [successEmbed(client, t(lang, "music.skip.done"))] });
    }
};
