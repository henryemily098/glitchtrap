package org.glitchtrap.model;

import jakarta.persistence.*;

import java.time.LocalDateTime;

/**
 * Role TAMBAHAN buat akses halaman Admin dashboard (admin/developer/
 * content_writer/moderator/analyst - lihat AdminRole enum di frontend).
 * OWNER_ID (env var backend, lihat AdminAccessService) SELALU dianggap
 * "owner" tanpa perlu row di sini sama sekali.
 */
@Entity
@Table(name = "admin_staff")
public class AdminStaff {

    @Id
    @Column(name = "discord_id", nullable = false, length = 50)
    private String discordId;

    @Column(name = "username", nullable = false, length = 255)
    private String username;

    @Column(name = "avatar", columnDefinition = "TEXT")
    private String avatar;

    @Column(name = "role", nullable = false, length = 30)
    private String role;

    @Column(name = "assigned_by", length = 50)
    private String assignedBy;

    @Column(name = "assigned_at", nullable = false)
    private LocalDateTime assignedAt = LocalDateTime.now();

    public AdminStaff() {}

    public AdminStaff(String discordId, String username, String avatar, String role, String assignedBy) {
        this.discordId = discordId;
        this.username = username;
        this.avatar = avatar;
        this.role = role;
        this.assignedBy = assignedBy;
    }

    public String getDiscordId() { return discordId; }
    public void setDiscordId(String discordId) { this.discordId = discordId; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getAvatar() { return avatar; }
    public void setAvatar(String avatar) { this.avatar = avatar; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public String getAssignedBy() { return assignedBy; }
    public void setAssignedBy(String assignedBy) { this.assignedBy = assignedBy; }

    public LocalDateTime getAssignedAt() { return assignedAt; }
    public void setAssignedAt(LocalDateTime assignedAt) { this.assignedAt = assignedAt; }
}
