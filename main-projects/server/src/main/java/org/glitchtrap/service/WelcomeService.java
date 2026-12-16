package org.glitchtrap.service;

import org.glitchtrap.model.WelcomeConfig;
import org.glitchtrap.repository.WelcomeConfigRepo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class WelcomeService {

    /** Field-field yang isinya object key MinIO (atau URL eksternal) - di-resolve jadi URL penuh pas di-GET, lihat resolveMediaFields(). */
    private static final List<String> MEDIA_KEYS = List.of(
            "welcomeCardBg", "welcomeEmbedAuthorIcon", "welcomeEmbedThumbnail", "welcomeEmbedImage", "welcomeEmbedFooterIcon",
            "goodbyeCardBg", "goodbyeEmbedAuthorIcon", "goodbyeEmbedThumbnail", "goodbyeEmbedImage", "goodbyeEmbedFooterIcon"
    );

    private final WelcomeConfigRepo welcomeConfigRepo;
    private final GuildCacheService guildCacheService;
    private final MinioService minioService;

    public WelcomeService(WelcomeConfigRepo welcomeConfigRepo, GuildCacheService guildCacheService, MinioService minioService) {
        this.welcomeConfigRepo = welcomeConfigRepo;
        this.guildCacheService = guildCacheService;
        this.minioService = minioService;
    }

    public WelcomeConfig getOrCreateConfig(String guildId) {
        return welcomeConfigRepo.findByGuildId(guildId).orElseGet(() ->
                welcomeConfigRepo.save(new WelcomeConfig(guildId, new HashMap<>())));
    }

    /** Settings MENTAH (object key MinIO apa adanya, BUKAN URL publik) - dipakai controller buat tau object key LAMA sebelum ditimpa upload baru, lihat WelcomeController#applyUploads. */
    @Transactional(readOnly = true)
    public Map<String, Object> getRawSettings(String guildId) {
        Map<String, Object> settings = getOrCreateConfig(guildId).getSettings();
        return settings != null ? new HashMap<>(settings) : new HashMap<>();
    }

    @Transactional
    public WelcomeConfig mergeSettings(String guildId, Map<String, Object> updates) {
        WelcomeConfig config = getOrCreateConfig(guildId);
        Map<String, Object> merged = new HashMap<>(config.getSettings() != null ? config.getSettings() : Map.of());
        if (updates != null) merged.putAll(updates);
        config.setSettings(merged);

        WelcomeConfig saved = welcomeConfigRepo.save(config);
        guildCacheService.put(GuildCacheService.WELCOME_PREFIX, guildId, saved.getSettings());
        return saved;
    }

    /** Settings buat dikonsumsi FRONTEND - field media di-resolve jadi URL publik penuh (bukan object key mentah). */
    public Map<String, Object> getSettingsForDashboard(String guildId) {
        Map<String, Object> settings = new HashMap<>(getOrCreateConfig(guildId).getSettings());
        for (String key : MEDIA_KEYS) {
            Object raw = settings.get(key);
            if (raw instanceof String s && !s.isBlank()) {
                settings.put(key, minioService.resolvePublicUrl(s));
            }
        }
        return settings;
    }
}
