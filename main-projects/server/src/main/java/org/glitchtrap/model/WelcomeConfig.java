package org.glitchtrap.model;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.Map;

/**
 * Satu baris per guild, JSONB generik nampung SEMUA settings welcome +
 * goodbye + autoRoles sekaligus (bukan 3 tabel terpisah) - field2-nya
 * banyak banget & fleksibel, backend nggak perlu tau tiap field-nya apa,
 * cuma nyimpen persis apa yang dikirim frontend (lihat WelcomeService).
 */
@Entity
@Table(name = "welcome_config")
public class WelcomeConfig {
    @Id
    @Column(name = "guild_id", unique = true, nullable = false, length = 50)
    private String guildId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "settings", columnDefinition = "jsonb")
    private Map<String, Object> settings;

    public WelcomeConfig() {}
    public WelcomeConfig(String guildId, Map<String, Object> settings) {
        this.guildId = guildId;
        this.settings = settings;
    }

    public String getGuildId() { return guildId; }
    public void setGuildId(String guildId) { this.guildId = guildId; }

    public Map<String, Object> getSettings() { return settings; }
    public void setSettings(Map<String, Object> settings) { this.settings = settings; }
}
