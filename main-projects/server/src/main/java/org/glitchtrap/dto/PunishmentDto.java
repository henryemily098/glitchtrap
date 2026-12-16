package org.glitchtrap.dto;

import org.glitchtrap.model.Punishment;

import java.time.LocalDateTime;

public record PunishmentDto(Long id, Integer warningCount, Punishment.PunishAction action, Long duration,
                            LocalDateTime createdAt) {

    public static PunishmentDto from(Punishment entity) {
        return new PunishmentDto(
                entity.getId(),
                entity.getWarningCount(),
                entity.getAction(),
                entity.getDuration(),
                entity.getCreatedAt()
        );
    }
}
