package org.glitchtrap.service;

import org.glitchtrap.model.MinigameConfig;
import org.glitchtrap.repository.MinigameConfigRepo;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class MinigameService {

    private final MinigameConfigRepo minigameConfigRepo;
    private final GuildCacheService guildCacheService;

    public MinigameService(MinigameConfigRepo minigameConfigRepo, GuildCacheService guildCacheService) {
        this.minigameConfigRepo = minigameConfigRepo;
        this.guildCacheService = guildCacheService;
    }

    public MinigameConfig getOrCreateConfig(String guildId) {
        return minigameConfigRepo.findByGuildId(guildId).orElseGet(() -> {
            Map<String, Object> defaultSettings = new HashMap<>();
            defaultSettings.put("disabled_games", new ArrayList<String>());

            MinigameConfig newConfig = new MinigameConfig(guildId, defaultSettings);
            MinigameConfig saved = minigameConfigRepo.save(newConfig);
            // Seed cache dari awal, biar bot langsung punya sesuatu buat
            // dibaca meski dashboard belum pernah disave manual untuk guild ini.
            guildCacheService.put(GuildCacheService.MINIGAMES_PREFIX, guildId, saved.getSettings());
            return saved;
        });
    }

    /** Ambil daftar game id yang di-disable untuk guild ini (aman dari null/tipe salah di data lama). */
    @SuppressWarnings("unchecked")
    public List<String> getDisabledGames(String guildId) {
        MinigameConfig config = getOrCreateConfig(guildId);
        Object raw = config.getSettings() != null ? config.getSettings().get("disabled_games") : null;
        if (!(raw instanceof List<?> rawList)) return Collections.emptyList();
        return rawList.stream().map(String::valueOf).toList();
    }

    public MinigameConfig saveDisabledGames(String guildId, List<String> disabledGameIds) {
        // Pakai entity yang sudah ke-load (bukan `new MinigameConfig(...)`
        // lalu di-save langsung) - konsisten sama pola LevelingService.saveConfig(),
        // supaya kalau ke depan entity ini ditambah relasi (@OneToMany dsb),
        // tidak kena masalah "collection was no longer referenced" yang sama.
        MinigameConfig config = getOrCreateConfig(guildId);
        Map<String, Object> settings = new HashMap<>();
        settings.put("disabled_games", disabledGameIds != null ? disabledGameIds : Collections.emptyList());
        config.setSettings(settings);

        MinigameConfig saved = minigameConfigRepo.save(config);
        guildCacheService.put(GuildCacheService.MINIGAMES_PREFIX, guildId, saved.getSettings());
        return saved;
    }
}
