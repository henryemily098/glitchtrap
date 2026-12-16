package org.glitchtrap.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

import java.time.LocalDateTime;

/**
 * Total XP & level seorang user di sebuah guild. username/avatarUrl
 * DISIMPAN sebagai snapshot (bukan di-fetch on-demand dari Discord tiap kali
 * leaderboard dibuka) - di-refresh tiap kali bot memproses pesan XP user
 * tersebut (lihat InternalLevelingController#gainXp). Ini penting supaya
 * halaman leaderboard PUBLIK (/leaderboard/:id) bisa nampilin nama & avatar
 * tanpa backend perlu panggil Discord API pakai bot token tiap ada visitor
 * anonim yang buka halaman itu (rawan kena rate limit Discord kalau guild-nya
 * rame & leaderboard-nya sering dibuka orang).
 */
@Entity
@Table(
        name = "user_levels",
        uniqueConstraints = {
                @UniqueConstraint(columnNames = {"guild_id", "user_id"})
        },
        indexes = {
                @Index(name = "idx_user_levels_guild_xp", columnList = "guild_id, xp")
        }
)
public class UserLevel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "guild_id", nullable = false, length = 50)
    private String guildId;

    @Column(name = "user_id", nullable = false, length = 50)
    private String userId;

    @Column(name = "username", length = 100)
    private String username;

    @Column(name = "avatar_url", length = 300)
    private String avatarUrl;

    @Column(name = "xp", nullable = false)
    private long xp = 0;

    @Column(name = "level", nullable = false)
    private int level = 0;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "guild_id", referencedColumnName = "guild_id", insertable = false, updatable = false)
    @JsonIgnore
    private LevelingConfig levelingConfig;

    public UserLevel() {}
    public UserLevel(String guildId, String userId) {
        this.guildId = guildId;
        this.userId = userId;
    }

    @PrePersist
    @PreUpdate
    protected void onSave() {
        this.updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getGuildId() { return guildId; }
    public void setGuildId(String guildId) { this.guildId = guildId; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getAvatarUrl() { return avatarUrl; }
    public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; }

    public long getXp() { return xp; }
    public void setXp(long xp) { this.xp = xp; }

    public int getLevel() { return level; }
    public void setLevel(int level) { this.level = level; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
