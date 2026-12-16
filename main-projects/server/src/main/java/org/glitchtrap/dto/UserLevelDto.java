package org.glitchtrap.dto;

import org.glitchtrap.model.UserLevel;

public record UserLevelDto(String userId, String username, String avatar, long xp, int level, long rank) {
    public static UserLevelDto from(UserLevel entity, long rank) {
        return new UserLevelDto(
                entity.getUserId(),
                entity.getUsername(),
                entity.getAvatarUrl(),
                entity.getXp(),
                entity.getLevel(),
                rank
        );
    }
}
