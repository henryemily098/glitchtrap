package org.glitchtrap.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.Map;

@Entity
@Table(name = "configuration")
public class Configuration {
    @Id
    @Column(name = "guild_id", unique = true, nullable = false, length = 50)
    private String guildId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "settings", columnDefinition = "jsonb")
    private Map<String, Object> settings;

    public Configuration() {}
    public Configuration(String guildId, Map<String, Object> settings)
    {
        this.guildId = guildId;
        this.settings = settings;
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
