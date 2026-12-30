package org.glitchtrap.model;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "ai_moderation_configs")
public class AiModerationConfig {

    @Id
    @Column(name = "guild_id", nullable = false, length = 50)
    private String guildId;

    @Column(name = "enabled", nullable = false)
    private boolean enabled = false;

    @Column(name = "alert_channel_id", length = 50)
    private String alertChannelId;

    @Column(name = "alert_role_id", length = 50)
    private String alertRoleId;

    @Column(name = "guidelines", columnDefinition = "TEXT")
    private String guidelines;

    @Column(name = "safe_examples", columnDefinition = "TEXT")
    private String safeExamples;

    @Column(name = "suspicious_examples", columnDefinition = "TEXT")
    private String suspiciousExamples;

    @Column(name = "watched_keywords", columnDefinition = "TEXT")
    private String watchedKeywords;

    @Column(name = "categories", nullable = false, columnDefinition = "TEXT")
    private String categories = "child_safety,harassment,self_harm,scam,toxic";

    @Column(name = "sensitivity", nullable = false, length = 16)
    private String sensitivity = "medium";

    @Column(name = "default_action", nullable = false, length = 20)
    private String defaultAction = "alert_only";

    @Column(name = "monitor_channels", columnDefinition = "TEXT")
    private String monitorChannels;

    @Column(name = "ignore_channels", columnDefinition = "TEXT")
    private String ignoreChannels;

    @Column(name = "ignore_roles", columnDefinition = "TEXT")
    private String ignoreRoles;

    @Column(name = "include_snippet", nullable = false)
    private boolean includeSnippet = false;

    @Column(name = "daily_quota", nullable = false)
    private int dailyQuota = 300;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    public AiModerationConfig() {}

    public AiModerationConfig(String guildId) {
        this.guildId = guildId;
        this.updatedAt = LocalDateTime.now();
    }

    @PrePersist
    @PreUpdate
    public void touch() {
        this.updatedAt = LocalDateTime.now();
    }

    public String getGuildId() { return guildId; }
    public void setGuildId(String guildId) { this.guildId = guildId; }

    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }

    public String getAlertChannelId() { return alertChannelId; }
    public void setAlertChannelId(String alertChannelId) { this.alertChannelId = alertChannelId; }

    public String getAlertRoleId() { return alertRoleId; }
    public void setAlertRoleId(String alertRoleId) { this.alertRoleId = alertRoleId; }

    public String getGuidelines() { return guidelines; }
    public void setGuidelines(String guidelines) { this.guidelines = guidelines; }

    public String getSafeExamples() { return safeExamples; }
    public void setSafeExamples(String safeExamples) { this.safeExamples = safeExamples; }

    public String getSuspiciousExamples() { return suspiciousExamples; }
    public void setSuspiciousExamples(String suspiciousExamples) { this.suspiciousExamples = suspiciousExamples; }

    public String getWatchedKeywords() { return watchedKeywords; }
    public void setWatchedKeywords(String watchedKeywords) { this.watchedKeywords = watchedKeywords; }

    public String getCategories() { return categories; }
    public void setCategories(String categories) { this.categories = categories; }

    public String getSensitivity() { return sensitivity; }
    public void setSensitivity(String sensitivity) { this.sensitivity = sensitivity; }

    public String getDefaultAction() { return defaultAction; }
    public void setDefaultAction(String defaultAction) { this.defaultAction = defaultAction; }

    public String getMonitorChannels() { return monitorChannels; }
    public void setMonitorChannels(String monitorChannels) { this.monitorChannels = monitorChannels; }

    public String getIgnoreChannels() { return ignoreChannels; }
    public void setIgnoreChannels(String ignoreChannels) { this.ignoreChannels = ignoreChannels; }

    public String getIgnoreRoles() { return ignoreRoles; }
    public void setIgnoreRoles(String ignoreRoles) { this.ignoreRoles = ignoreRoles; }

    public boolean isIncludeSnippet() { return includeSnippet; }
    public void setIncludeSnippet(boolean includeSnippet) { this.includeSnippet = includeSnippet; }

    public int getDailyQuota() { return dailyQuota; }
    public void setDailyQuota(int dailyQuota) { this.dailyQuota = dailyQuota; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
