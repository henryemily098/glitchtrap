package org.glitchtrap.dto;

import org.glitchtrap.model.NotificationFeed;

public record NotificationFeedDto(
        Long id,
        String platform,
        String channelId,
        String channelName,
        String channelUrl,
        String discordChannelId,
        String customMessage,
        String messageType
) {
    public static NotificationFeedDto from(NotificationFeed entity) {
        return new NotificationFeedDto(
                entity.getId(),
                entity.getPlatform().name().toLowerCase(),
                entity.getChannelId(),
                entity.getChannelName(),
                entity.getChannelUrl(),
                entity.getDiscordChannelId(),
                entity.getCustomMessage(),
                entity.getMessageType().name().toLowerCase()
        );
    }
}
