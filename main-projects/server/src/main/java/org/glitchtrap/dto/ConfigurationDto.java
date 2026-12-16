package org.glitchtrap.dto;

import org.glitchtrap.model.Configuration;

import java.util.Map;

public record ConfigurationDto(String guildId, Map<String, Object> settings) {

    public static ConfigurationDto from(Configuration entity) {
        return new ConfigurationDto(entity.getGuildId(), entity.getSettings());
    }
}
