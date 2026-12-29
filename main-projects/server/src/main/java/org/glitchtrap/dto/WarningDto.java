package org.glitchtrap.dto;

import org.glitchtrap.model.Warning;

import java.time.LocalDateTime;

public record WarningDto(Long id, String userId, String moderatorId, String reason, LocalDateTime createdAt) {

    public static WarningDto from(Warning entity) {
        return new WarningDto(
                entity.getId(),
                entity.getUserId(),
                entity.getModeratorId(),
                entity.getReason(),
                entity.getCreatedAt()
        );
    }
}
