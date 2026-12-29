package org.glitchtrap.dto;

import org.glitchtrap.model.Subscription;

import java.time.LocalDateTime;

public record SubscriptionDto(
        Long id,
        String targetType,
        String targetId,
        String plan,
        String status,
        String effectiveStatus,
        String source,
        String startsAt,
        String expiresAt,
        boolean lifetime,
        String grantedBy,
        String note,
        String createdAt,
        String updatedAt
) {
    public static SubscriptionDto from(Subscription s) {
        LocalDateTime now = LocalDateTime.now();
        boolean isLifetime = s.getExpiresAt() == null;
        String effective = s.getStatus();
        if ("active".equalsIgnoreCase(effective) && !isLifetime && s.getExpiresAt().isBefore(now)) {
            effective = "expired";
        }
        return new SubscriptionDto(
                s.getId(),
                s.getTargetType(),
                s.getTargetId(),
                s.getPlan(),
                s.getStatus(),
                effective,
                s.getSource(),
                s.getStartsAt() != null ? s.getStartsAt().toString() : null,
                s.getExpiresAt() != null ? s.getExpiresAt().toString() : null,
                isLifetime,
                s.getGrantedBy(),
                s.getNote(),
                s.getCreatedAt() != null ? s.getCreatedAt().toString() : null,
                s.getUpdatedAt() != null ? s.getUpdatedAt().toString() : null
        );
    }
}
