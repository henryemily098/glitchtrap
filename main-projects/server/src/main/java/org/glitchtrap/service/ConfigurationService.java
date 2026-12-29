package org.glitchtrap.service;

import org.glitchtrap.model.Configuration;
import org.glitchtrap.repository.ConfigurationRepo;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class ConfigurationService {

    private final ConfigurationRepo configurationRepo;
    private final GuildCacheService guildCacheService;

    public ConfigurationService(ConfigurationRepo configurationRepo, GuildCacheService guildCacheService) {
        this.configurationRepo = configurationRepo;
        this.guildCacheService = guildCacheService;
    }

    public Configuration getOrCreateConfig(String guildId) {
        return configurationRepo.findByGuildId(guildId).orElseGet(() -> {
            Map<String, Object> defaultSettings = new HashMap<>();
            defaultSettings.put("prefix", "g!");
            defaultSettings.put("moderator_roles", List.of());
            defaultSettings.put("language", "en");
            defaultSettings.put("moderation_enabled", true);
            defaultSettings.put("music_enabled", true);
            defaultSettings.put("leveling_enabled", false);
            defaultSettings.put("minigames_enabled", false);
            defaultSettings.put("notifications_enabled", true);
            defaultSettings.put("starboard_enabled", false);
            defaultSettings.put("welcome_enabled", false);

            Configuration newConfig = new Configuration(guildId, defaultSettings);
            Configuration saved = configurationRepo.save(newConfig);
            // Seed cache-nya juga dari awal, biar bot langsung punya sesuatu
            // buat dibaca meski dashboard belum pernah disave manual.
            guildCacheService.put(GuildCacheService.CONFIG_PREFIX, guildId, saved.getSettings());
            return saved;
        });
    }

    public Configuration saveConfig(String guildId, Map<String, Object> newSettings) {
        // MERGE (bukan replace total) - supaya toggle baru yang belum
        // dikenal frontend versi lama (mis. starboard_enabled/welcome_enabled)
        // nggak ke-wipe balik ke default tiap kali admin nge-save dari
        // halaman Configuration utama. Juga pakai entity yang sudah ke-load
        // (bukan `new Configuration(...)`), konsisten sama pola perbaikan
        // LevelingService/MinigameService.
        Object prefix = newSettings != null ? newSettings.get("prefix") : null;
        if (prefix != null && !String.valueOf(prefix).matches("\\S{1,5}")) {
            throw new IllegalArgumentException("Prefix harus 1-5 karakter tanpa spasi.");
        }
        Configuration existing = getOrCreateConfig(guildId);
        Map<String, Object> merged = new HashMap<>(existing.getSettings());
        if (newSettings != null) merged.putAll(newSettings);
        existing.setSettings(merged);

        Configuration saved = configurationRepo.save(existing);
        guildCacheService.put(GuildCacheService.CONFIG_PREFIX, guildId, saved.getSettings());
        return saved;
    }
}
