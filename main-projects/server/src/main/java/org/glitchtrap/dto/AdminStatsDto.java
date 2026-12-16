package org.glitchtrap.dto;

public record AdminStatsDto(
        int totalServers,
        long totalUsers,
        boolean botOnline,
        int botPingMs,
        long totalArticles
) {}
