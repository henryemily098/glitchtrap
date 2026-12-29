package org.glitchtrap.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "guild_punishments",
        uniqueConstraints = {
                @UniqueConstraint(columnNames = {"guild_id", "warning_count"})
        },
        indexes = {
                @Index(name = "idx_punishments_guild_warn", columnList = "guild_id, warning_count")
        }
)
public class Punishment {
    public enum PunishAction {
        TIMEOUT, KICK, BAN
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "guild_id", nullable = false, length = 50)
    private String guildId;

    @Column(name = "warning_count", nullable = false)
    private Integer warningCount;

    @Enumerated(EnumType.STRING)
    @Column(name = "action", nullable = false, length = 20)
    private PunishAction action;

    @Column(name = "duration")
    private Long duration;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "guild_id", referencedColumnName = "guild_id", insertable = false, updatable = false)
    @JsonIgnore
    private ModerationConfig moderationConfig;

    public Punishment() {}
    public Punishment(String guildId, Integer warningCount, PunishAction action, Long duration) {
        this.guildId = guildId;
        this.warningCount = warningCount;
        this.action = action;
        this.duration = duration;
    }

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getGuildId() { return guildId; }
    public void setGuildId(String guildId) { this.guildId = guildId; }

    public Integer getWarningCount() { return warningCount; }
    public void setWarningCount(Integer warningCount) { this.warningCount = warningCount; }

    public PunishAction getAction() { return action; }
    public void setAction(PunishAction action) { this.action = action; }

    public Long getDuration() { return duration; }
    public void setDuration(Long duration) { this.duration = duration; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public ModerationConfig getModerationConfig() { return moderationConfig; }
    public void setModerationConfig(ModerationConfig moderationConfig) { this.moderationConfig = moderationConfig; }
}