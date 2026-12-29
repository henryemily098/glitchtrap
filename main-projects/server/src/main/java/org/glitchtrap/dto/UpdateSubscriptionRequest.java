package org.glitchtrap.dto;

public record UpdateSubscriptionRequest(
        String plan,
        String status,
        String source,
        Integer extendDays,
        Boolean lifetime,
        String expiresAt,
        String note
) {}
