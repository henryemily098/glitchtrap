package org.glitchtrap.dto;

import java.util.List;

public class MinigameConfigResponse {
    private final String guildId;
    private final List<String> disabledGames;

    public MinigameConfigResponse(String guildId, List<String> disabledGames) {
        this.guildId = guildId;
        this.disabledGames = disabledGames;
    }

    public String getGuildId() {
        return guildId;
    }

    public List<String> getDisabledGames() {
        return disabledGames;
    }
}
