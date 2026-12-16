package org.glitchtrap.dto;

import org.glitchtrap.model.AdminStaff;

public record AdminStaffDto(
        String id,
        String username,
        String avatar,
        String role,
        String assignedAt
) {
    public static AdminStaffDto from(AdminStaff staff) {
        return new AdminStaffDto(
                staff.getDiscordId(),
                staff.getUsername(),
                staff.getAvatar(),
                staff.getRole(),
                staff.getAssignedAt() != null ? staff.getAssignedAt().toLocalDate().toString() : null
        );
    }
}
