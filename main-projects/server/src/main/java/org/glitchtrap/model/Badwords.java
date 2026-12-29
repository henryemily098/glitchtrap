package org.glitchtrap.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "guild_badwords",
        uniqueConstraints = {
                @UniqueConstraint(columnNames = {"guild_id", "word"})
        },
        indexes = {
                @Index(name = "idx_badwords_guild_word", columnList = "guild_id, word")
        }
)
public class Badwords {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "guild_id", nullable = false, length = 50)
    private String guildId;

    @Column(name = "word", nullable = false, length = 100)
    private String word;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "guild_id", referencedColumnName = "guild_id", insertable = false, updatable = false)
    @JsonIgnore
    private ModerationConfig moderationConfig;

    public Badwords() {}
    public Badwords(String guildId, String word) {
        this.guildId = guildId;
        this.word = word.toLowerCase().trim();
    }

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getGuildId() {
        return guildId;
    }

    public void setGuildId(String guildId) {
        this.guildId = guildId;
    }

    public String getWord() {
        return word;
    }

    public void setWord(String word) {
        this.word = word.toLowerCase().trim();
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public ModerationConfig getModerationConfig() {
        return moderationConfig;
    }

    public void setModerationConfig(ModerationConfig moderationConfig) {
        this.moderationConfig = moderationConfig;
    }
}
