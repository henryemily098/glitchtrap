package org.glitchtrap.model;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "ai_moderation_alerts")
public class AiModerationAlert {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "guild_id", nullable = false, length = 50)
    private String guildId;

    @Column(name = "channel_id", nullable = false, length = 50)
    private String channelId;

    @Column(name = "message_id", nullable = false, length = 50)
    private String messageId;

    @Column(name = "message_url", columnDefinition = "TEXT")
    private String messageUrl;

    @Column(name = "target_user_id", nullable = false, length = 50)
    private String targetUserId;

    @Column(name = "target_username", length = 100)
    private String targetUsername;

    @Column(name = "other_user_id", length = 50)
    private String otherUserId;

    @Column(name = "other_username", length = 100)
    private String otherUsername;

    @Column(name = "risk_level", nullable = false, length = 20)
    private String riskLevel = "EARLY_WARNING";

    @Column(name = "category", nullable = false, length = 50)
    private String category = "general";

    @Column(name = "confidence", nullable = false)
    private int confidence = 0;

    @Column(name = "summary", nullable = false, columnDefinition = "TEXT")
    private String summary;

    @Column(name = "status", nullable = false, length = 20)
    private String status = "OPEN";

    @Column(name = "previous_alert_id")
    private Long previousAlertId;

    @Column(name = "resolved_by", length = 50)
    private String resolvedBy;

    @Column(name = "resolved_by_name", length = 100)
    private String resolvedByName;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;

    @Column(name = "alert_message_id", length = 50)
    private String alertMessageId;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    public AiModerationAlert() {}

    @PrePersist
    public void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    public void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getGuildId() { return guildId; }
    public void setGuildId(String guildId) { this.guildId = guildId; }

    public String getChannelId() { return channelId; }
    public void setChannelId(String channelId) { this.channelId = channelId; }

    public String getMessageId() { return messageId; }
    public void setMessageId(String messageId) { this.messageId = messageId; }

    public String getMessageUrl() { return messageUrl; }
    public void setMessageUrl(String messageUrl) { this.messageUrl = messageUrl; }

    public String getTargetUserId() { return targetUserId; }
    public void setTargetUserId(String targetUserId) { this.targetUserId = targetUserId; }

    public String getTargetUsername() { return targetUsername; }
    public void setTargetUsername(String targetUsername) { this.targetUsername = targetUsername; }

    public String getOtherUserId() { return otherUserId; }
    public void setOtherUserId(String otherUserId) { this.otherUserId = otherUserId; }

    public String getOtherUsername() { return otherUsername; }
    public void setOtherUsername(String otherUsername) { this.otherUsername = otherUsername; }

    public String getRiskLevel() { return riskLevel; }
    public void setRiskLevel(String riskLevel) { this.riskLevel = riskLevel; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public int getConfidence() { return confidence; }
    public void setConfidence(int confidence) { this.confidence = confidence; }

    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public Long getPreviousAlertId() { return previousAlertId; }
    public void setPreviousAlertId(Long previousAlertId) { this.previousAlertId = previousAlertId; }

    public String getResolvedBy() { return resolvedBy; }
    public void setResolvedBy(String resolvedBy) { this.resolvedBy = resolvedBy; }

    public String getResolvedByName() { return resolvedByName; }
    public void setResolvedByName(String resolvedByName) { this.resolvedByName = resolvedByName; }

    public LocalDateTime getResolvedAt() { return resolvedAt; }
    public void setResolvedAt(LocalDateTime resolvedAt) { this.resolvedAt = resolvedAt; }

    public String getAlertMessageId() { return alertMessageId; }
    public void setAlertMessageId(String alertMessageId) { this.alertMessageId = alertMessageId; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
