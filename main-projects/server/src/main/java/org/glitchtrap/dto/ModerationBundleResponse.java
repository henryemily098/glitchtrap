package org.glitchtrap.dto;

import org.glitchtrap.model.ModerationConfig;

import java.util.List;
import java.util.Map;

public class ModerationBundleResponse {
    private final String guildId;
    private final Map<String, Object> settings;
    private final List<PunishmentDto> punishments;
    private final List<String> badwords;

    public ModerationBundleResponse(ModerationConfig config, List<PunishmentDto> punishments, List<String> badwords) {
        this.guildId = config.getGuildId();
        this.settings = config.getSettings();
        this.punishments = punishments;
        this.badwords = badwords;
    }

    public String getGuildId() {
        return guildId;
    }

    public Map<String, Object> getSettings() {
        return settings;
    }

    public List<PunishmentDto> getPunishments() {
        return punishments;
    }

    public List<String> getBadwords() {
        return badwords;
    }
}
