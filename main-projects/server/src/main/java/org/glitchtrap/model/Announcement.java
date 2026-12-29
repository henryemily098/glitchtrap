package org.glitchtrap.model;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "announcements")
public class Announcement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "guild_id", nullable = false, length = 50)
    private String guildId;

    @Column(name = "channel_id", nullable = false, length = 50)
    private String channelId;

    @Column(name = "message_id", nullable = false, length = 50)
    private String messageId;

    @Column(name = "sent_by", nullable = false, length = 50)
    private String sentBy;

    @Column(name = "sent_by_name", length = 100)
    private String sentByName;

    @Column(name = "sent_at", nullable = false)
    private LocalDateTime sentAt = LocalDateTime.now();

    public Announcement() {}

    public Announcement(String guildId, String channelId, String messageId, String sentBy, String sentByName) {
        this.guildId = guildId;
        this.channelId = channelId;
        this.messageId = messageId;
        this.sentBy = sentBy;
        this.sentByName = sentByName;
        this.sentAt = LocalDateTime.now();
    }

    @PrePersist
    public void onCreate() {
        if (sentAt == null) sentAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getGuildId() { return guildId; }
    public void setGuildId(String guildId) { this.guildId = guildId; }

    public String getChannelId() { return channelId; }
    public void setChannelId(String channelId) { this.channelId = channelId; }

    public String getMessageId() { return messageId; }
    public void setMessageId(String messageId) { this.messageId = messageId; }

    public String getSentBy() { return sentBy; }
    public void setSentBy(String sentBy) { this.sentBy = sentBy; }

    public String getSentByName() { return sentByName; }
    public void setSentByName(String sentByName) { this.sentByName = sentByName; }

    public LocalDateTime getSentAt() { return sentAt; }
    public void setSentAt(LocalDateTime sentAt) { this.sentAt = sentAt; }
}
