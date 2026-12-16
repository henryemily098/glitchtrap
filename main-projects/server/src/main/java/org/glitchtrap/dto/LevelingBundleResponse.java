package org.glitchtrap.dto;

import org.glitchtrap.model.LevelingConfig;

import java.util.List;
import java.util.Map;

/** Dipakai dashboard (butuh auth) - settings + role rewards + top leaderboard sekaligus. */
public class LevelingBundleResponse {
    private final String guildId;
    private final Map<String, Object> settings;
    private final List<LevelRoleRewardDto> roleRewards;
    private final List<UserLevelDto> leaderboard;

    public LevelingBundleResponse(LevelingConfig config, List<LevelRoleRewardDto> roleRewards, List<UserLevelDto> leaderboard) {
        this.guildId = config.getGuildId();
        this.settings = config.getSettings();
        this.roleRewards = roleRewards;
        this.leaderboard = leaderboard;
    }

    public String getGuildId() { return guildId; }
    public Map<String, Object> getSettings() { return settings; }
    public List<LevelRoleRewardDto> getRoleRewards() { return roleRewards; }
    public List<UserLevelDto> getLeaderboard() { return leaderboard; }
}
