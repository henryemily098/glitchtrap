/** ID semua manusia (non-bot) yang sedang ada di sebuah voice channel. */
function listListeners(client, guild, channelId) {
    if (!guild || !channelId) return [];
    return [...guild.voiceStates.cache.values()]
        .filter((state) => state.channelId === channelId)
        .filter((state) => state.id !== client.user?.id && !state.member?.user?.bot)
        .map((state) => state.id);
}

module.exports = { listListeners };
