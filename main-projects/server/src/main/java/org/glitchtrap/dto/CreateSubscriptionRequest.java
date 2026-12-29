package org.glitchtrap.dto;

public record CreateSubscriptionRequest(
        String targetType,
        String targetId,
        String plan,
        String source,
        Integer durationDays,
        Boolean lifetime,
        String expiresAt,
        String note
) {}
