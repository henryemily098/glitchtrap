package org.glitchtrap.dto;

import org.glitchtrap.model.LevelRoleReward;

public record LevelRoleRewardDto(Long id, Integer level, String roleId) {
    public static LevelRoleRewardDto from(LevelRoleReward entity) {
        return new LevelRoleRewardDto(entity.getId(), entity.getLevel(), entity.getRoleId());
    }
}
