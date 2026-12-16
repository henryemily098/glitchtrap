package org.glitchtrap.model;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.List;
import java.util.Map;

/**
 * Settings inti Leveling System (xp_rate, cooldown, announcement_channel,
 * stack_roles, blacklisted_channels, blacklisted_roles) - disimpan sebagai
 * JSONB persis seperti Configuration.java & ModerationConfig.java, supaya
 * field baru bisa ditambah dari dashboard tanpa migration schema baru.
 *
 * level_role_rewards SENGAJA dipisah jadi tabel & entity sendiri
 * (LevelRoleReward) - bukan taruh di dalam JSONB settings - karena bot butuh
 * query relasional "role apa saja yang levelnya <= level user sekarang" tiap
 * kali user naik level, dan itu jauh lebih murah/gampang di-cache sebagai
 * list terstruktur daripada parse JSON blob tiap saat.
 */
@Entity
@Table(name = "leveling_config")
public class LevelingConfig {
    @Id
    @Column(name = "guild_id", unique = true, nullable = false, length = 50)
    private String guildId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "settings", columnDefinition = "jsonb")
    private Map<String, Object> settings;

    @OneToMany(mappedBy = "levelingConfig", cascade = CascadeType.ALL, fetch = FetchType.LAZY, orphanRemoval = true)
    private List<LevelRoleReward> roleRewards;

    public LevelingConfig() {}
    public LevelingConfig(String guildId, Map<String, Object> settings) {
        this.guildId = guildId;
        this.settings = settings;
    }

    public String getGuildId() { return guildId; }
    public void setGuildId(String guildId) { this.guildId = guildId; }

    public Map<String, Object> getSettings() { return settings; }
    public void setSettings(Map<String, Object> settings) { this.settings = settings; }

    public List<LevelRoleReward> getRoleRewards() { return roleRewards; }
    public void setRoleRewards(List<LevelRoleReward> roleRewards) { this.roleRewards = roleRewards; }
}
