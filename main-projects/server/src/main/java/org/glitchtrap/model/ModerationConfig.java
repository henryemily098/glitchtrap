package org.glitchtrap.model;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.List;
import java.util.Map;

@Entity
@Table(name = "moderation_config")
public class ModerationConfig {
    @Id
    @Column(name = "guild_id", unique = true, nullable = false, length = 50)
    private String guildId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "settings", columnDefinition = "jsonb")
    private Map<String, Object> settings;

    @OneToMany(mappedBy = "moderationConfig", cascade = CascadeType.ALL, fetch = FetchType.LAZY, orphanRemoval = true)
    private List<Punishment> punishments;

    @OneToMany(mappedBy = "moderationConfig", cascade = CascadeType.ALL, fetch = FetchType.LAZY, orphanRemoval = true)
    private List<Badwords> badwords;

    public ModerationConfig() {}
    public ModerationConfig(String guildId, Map<String, Object> settings)
    {
        this.guildId = guildId;
        this.settings = settings;
    }

    public List<Punishment> getPunishments() {
        return punishments;
    }

    public void setPunishments(List<Punishment> punishments) {
        this.punishments = punishments;
    }

    public List<Badwords> getBadwords() {
        return badwords;
    }

    public void setBadwords(List<Badwords> badwords) {
        this.badwords = badwords;
    }

    public String getGuildId()
    {
        return guildId;
    }
    public void setGuildId(String guildId)
    {
        this.guildId = guildId;
    }

    public Map<String, Object> getSettings()
    {
        return settings;
    }
    public void setSettings(Map<String, Object> settings)
    {
        this.settings = settings;
    }
}
