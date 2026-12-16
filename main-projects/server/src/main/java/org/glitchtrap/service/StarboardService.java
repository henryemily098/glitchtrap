package org.glitchtrap.service;

import org.glitchtrap.model.StarboardConfig;
import org.glitchtrap.repository.StarboardConfigRepo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class StarboardService {

    private final StarboardConfigRepo starboardConfigRepo;
    private final GuildCacheService guildCacheService;

    public StarboardService(StarboardConfigRepo starboardConfigRepo, GuildCacheService guildCacheService) {
        this.starboardConfigRepo = starboardConfigRepo;
        this.guildCacheService = guildCacheService;
    }

    public StarboardConfig getOrCreateConfig(String guildId) {
        return starboardConfigRepo.findByGuildId(guildId).orElseGet(() -> {
            Map<String, Object> defaultSettings = new HashMap<>();
            defaultSettings.put("channelId", "");
            defaultSettings.put("threshold", 3);
            defaultSettings.put("emoji", "⭐");
            defaultSettings.put("allowSelfStar", false);
            defaultSettings.put("ignoreBotChannels", true);
            defaultSettings.put("blacklistedChannels", List.of());
            defaultSettings.put("blacklistedRoles", List.of());

            StarboardConfig saved = starboardConfigRepo.save(new StarboardConfig(guildId, defaultSettings));
            guildCacheService.put(GuildCacheService.STARBOARD_PREFIX, guildId, saved.getSettings());
            return saved;
        });
    }

    @Transactional
    public StarboardConfig saveConfig(String guildId, Map<String, Object> newSettings) {
        // Load-then-update entity yang sudah managed (bukan `new StarboardConfig()`
        // lalu save langsung) - pola yang sama seperti Leveling/Minigame/Configuration,
        // sekaligus generic passthrough: backend nggak validasi bentuk field
        // satu-satu, cuma nyimpen persis apa yang dikirim frontend.
        StarboardConfig config = getOrCreateConfig(guildId);
        Map<String, Object> normalized = new HashMap<>(newSettings != null ? newSettings : Map.of());
        normalized.putIfAbsent("channelId", "");
        normalized.putIfAbsent("threshold", 3);
        normalized.putIfAbsent("emoji", "⭐");
        normalized.putIfAbsent("allowSelfStar", false);
        normalized.putIfAbsent("ignoreBotChannels", true);
        normalized.putIfAbsent("blacklistedChannels", List.of());
        normalized.putIfAbsent("blacklistedRoles", List.of());
        config.setSettings(normalized);

        StarboardConfig saved = starboardConfigRepo.save(config);
        guildCacheService.put(GuildCacheService.STARBOARD_PREFIX, guildId, saved.getSettings());
        return saved;
    }
}
