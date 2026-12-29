// /skip publik: 1 pendengar langsung lompat, lebih dari 1 harus voting mayoritas.

/** Butuh lebih dari separuh pendengar: 2 orang -> 2 suara, 3 -> 2, 4 -> 3, 5 -> 3. */
function requiredVotes(listenerCount) {
    return Math.floor(listenerCount / 2) + 1;
}

function registerSkipVote(client, guildId, trackId, userId, listenerIds) {
    if (listenerIds.length <= 1) {
        client.voteSkips.delete(guildId);
        return { passed: true, votes: 1, required: 1, alreadyVoted: false };
    }

    let state = client.voteSkips.get(guildId);
    if (!state || state.trackId !== trackId) state = { trackId, users: new Set() };

    // Suara dari orang yang sudah keluar voice channel tidak dihitung lagi.
    state.users = new Set([...state.users].filter((id) => listenerIds.includes(id)));
    const alreadyVoted = state.users.has(userId);
    state.users.add(userId);
    client.voteSkips.set(guildId, state);

    const required = requiredVotes(listenerIds.length);
    const passed = state.users.size >= required;
    if (passed) client.voteSkips.delete(guildId);
    return { passed, votes: state.users.size, required, alreadyVoted };
}

module.exports = { registerSkipVote, requiredVotes };
