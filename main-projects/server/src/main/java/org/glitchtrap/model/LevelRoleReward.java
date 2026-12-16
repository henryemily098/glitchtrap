package org.glitchtrap.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

import java.time.LocalDateTime;

/**
 * Satu baris = "kalau member mencapai level X, kasih role Y". Dipakai bot
 * buat nge-resolve role apa yang harus di-add/remove saat user naik level
 * (lihat stack_roles di LevelingConfig.settings buat aturan stack vs
 * replace).
 */
@Entity
@Table(
        name = "leveling_role_rewards",
        uniqueConstraints = {
                @UniqueConstraint(columnNames = {"guild_id", "level"})
        },
        indexes = {
                @Index(name = "idx_level_rewards_guild_level", columnList = "guild_id, level")
        }
)
public class LevelRoleReward {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "guild_id", nullable = false, length = 50)
    private String guildId;

    @Column(name = "level", nullable = false)
    private Integer level;

    @Column(name = "role_id", nullable = false, length = 50)
    private String roleId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "guild_id", referencedColumnName = "guild_id", insertable = false, updatable = false)
    @JsonIgnore
    private LevelingConfig levelingConfig;

    public LevelRoleReward() {}
    public LevelRoleReward(String guildId, Integer level, String roleId) {
        this.guildId = guildId;
        this.level = level;
        this.roleId = roleId;
    }

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getGuildId() { return guildId; }
    public void setGuildId(String guildId) { this.guildId = guildId; }

    public Integer getLevel() { return level; }
    public void setLevel(Integer level) { this.level = level; }

    public String getRoleId() { return roleId; }
    public void setRoleId(String roleId) { this.roleId = roleId; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LevelingConfig getLevelingConfig() { return levelingConfig; }
    public void setLevelingConfig(LevelingConfig levelingConfig) { this.levelingConfig = levelingConfig; }
}
