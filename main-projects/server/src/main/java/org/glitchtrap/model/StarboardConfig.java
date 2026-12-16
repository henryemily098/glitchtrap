package org.glitchtrap.model;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.Map;

/**
 * Settings Starboard (channelId, threshold, emoji, allowSelfStar,
 * ignoreBotChannels, blacklistedChannels, blacklistedRoles) - JSONB generik
 * persis pola LevelingConfig/ModerationConfig, backend cuma nyimpen apapun
 * yang dikirim frontend (lihat StarboardService).
 */
@Entity
@Table(name = "starboard_config")
public class StarboardConfig {
    @Id
    @Column(name = "guild_id", unique = true, nullable = false, length = 50)
    private String guildId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "settings", columnDefinition = "jsonb")
    private Map<String, Object> settings;

    public StarboardConfig() {}
    public StarboardConfig(String guildId, Map<String, Object> settings) {
        this.guildId = guildId;
        this.settings = settings;
    }

    public String getGuildId() { return guildId; }
    public void setGuildId(String guildId) { this.guildId = guildId; }

    public Map<String, Object> getSettings() { return settings; }
    public void setSettings(Map<String, Object> settings) { this.settings = settings; }
}
