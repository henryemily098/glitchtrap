package org.glitchtrap.model;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "notification_feeds",
        uniqueConstraints = {
                @UniqueConstraint(columnNames = {"guild_id", "platform", "channel_id"})
        },
        indexes = {
                @Index(name = "idx_notification_feeds_due", columnList = "status, next_check_at"),
                @Index(name = "idx_notification_feeds_guild", columnList = "guild_id")
        }
)
public class NotificationFeed {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "guild_id", nullable = false, length = 50)
    private String guildId;

    @Enumerated(EnumType.STRING)
    @Column(name = "platform", nullable = false, length = 20)
    private NotificationPlatform platform;

    @Column(name = "channel_id", nullable = false, length = 100)
    private String channelId;

    @Column(name = "channel_name", length = 150)
    private String channelName;

    @Column(name = "channel_url", length = 300)
    private String channelUrl;

    @Column(name = "discord_channel_id", nullable = false, length = 50)
    private String discordChannelId;

    @Column(name = "custom_message", columnDefinition = "TEXT")
    private String customMessage;

    @Enumerated(EnumType.STRING)
    @Column(name = "message_type", nullable = false, length = 20)
    private NotificationMessageType messageType = NotificationMessageType.PLAIN;

    @Column(name = "last_notified_id", length = 150)
    private String lastNotifiedId;

    /**
     * Berapa kali BERTURUT-TURUT channel ini dianggap "tidak ditemukan" saat
     * dicek. Feed BARU dihapus kalau streak ini melewati ambang batas (lihat
     * NotificationLeaseService) - bukan langsung di kegagalan pertama, karena
     * kegagalan tunggal (mis. YouTube sempat balikin 404 palsu/gangguan
     * jaringan sesaat) tidak selalu berarti channel-nya beneran hilang.
     */
    @Column(name = "not_found_streak", nullable = false)
    private int notFoundStreak = 0;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private FeedStatus status = FeedStatus.IDLE;

    @Column(name = "locked_until")
    private LocalDateTime lockedUntil;

    @Column(name = "next_check_at", nullable = false)
    private LocalDateTime nextCheckAt = LocalDateTime.now();

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public NotificationFeed() {}

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getGuildId() { return guildId; }
    public void setGuildId(String guildId) { this.guildId = guildId; }

    public NotificationPlatform getPlatform() { return platform; }
    public void setPlatform(NotificationPlatform platform) { this.platform = platform; }

    public String getChannelId() { return channelId; }
    public void setChannelId(String channelId) { this.channelId = channelId; }

    public String getChannelName() { return channelName; }
    public void setChannelName(String channelName) { this.channelName = channelName; }

    public String getChannelUrl() { return channelUrl; }
    public void setChannelUrl(String channelUrl) { this.channelUrl = channelUrl; }

    public String getDiscordChannelId() { return discordChannelId; }
    public void setDiscordChannelId(String discordChannelId) { this.discordChannelId = discordChannelId; }

    public String getCustomMessage() { return customMessage; }
    public void setCustomMessage(String customMessage) { this.customMessage = customMessage; }

    public NotificationMessageType getMessageType() { return messageType; }
    public void setMessageType(NotificationMessageType messageType) { this.messageType = messageType; }

    public String getLastNotifiedId() { return lastNotifiedId; }
    public void setLastNotifiedId(String lastNotifiedId) { this.lastNotifiedId = lastNotifiedId; }

    public int getNotFoundStreak() { return notFoundStreak; }
    public void setNotFoundStreak(int notFoundStreak) { this.notFoundStreak = notFoundStreak; }

    public FeedStatus getStatus() { return status; }
    public void setStatus(FeedStatus status) { this.status = status; }

    public LocalDateTime getLockedUntil() { return lockedUntil; }
    public void setLockedUntil(LocalDateTime lockedUntil) { this.lockedUntil = lockedUntil; }

    public LocalDateTime getNextCheckAt() { return nextCheckAt; }
    public void setNextCheckAt(LocalDateTime nextCheckAt) { this.nextCheckAt = nextCheckAt; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
