package org.glitchtrap.component;

import org.glitchtrap.repository.*;
import org.glitchtrap.service.DiscordService;
import org.glitchtrap.service.GuildCacheService;
import org.glitchtrap.service.LevelingService;
import org.glitchtrap.service.ModerationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

@Component
public class CacheInitializer {

    private static final Logger log = LoggerFactory.getLogger(CacheInitializer.class);

    private final DiscordService discordService;
    private final GuildCacheService cache;
    private final ModerationService moderationService;
    private final LevelingService levelingService;
    private final ConfigurationRepo configurationRepo;
    private final ModerationRepo moderationRepo;
    private final LevelingConfigRepo levelingConfigRepo;
    private final StarboardConfigRepo starboardConfigRepo;
    private final WelcomeConfigRepo welcomeConfigRepo;
    private final MinigameConfigRepo minigameConfigRepo;

    public CacheInitializer(DiscordService discordService, GuildCacheService cache,
                            ModerationService moderationService, LevelingService levelingService,
                            ConfigurationRepo configurationRepo, ModerationRepo moderationRepo,
                            LevelingConfigRepo levelingConfigRepo, StarboardConfigRepo starboardConfigRepo,
                            WelcomeConfigRepo welcomeConfigRepo, MinigameConfigRepo minigameConfigRepo) {
        this.discordService = discordService;
        this.cache = cache;
        this.moderationService = moderationService;
        this.levelingService = levelingService;
        this.configurationRepo = configurationRepo;
        this.moderationRepo = moderationRepo;
        this.levelingConfigRepo = levelingConfigRepo;
        this.starboardConfigRepo = starboardConfigRepo;
        this.welcomeConfigRepo = welcomeConfigRepo;
        this.minigameConfigRepo = minigameConfigRepo;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void initializeCacheOnStartup() {
        try {
            warmGuildSettings();
        } catch (Exception e) {
            log.error("Gagal mengisi ulang cache pengaturan server", e);
        }
        discordService.fetchAndCacheBotGuilds();
    }

    /**
     * Bot membaca pengaturan hanya dari Redis, jadi setiap start backend isinya
     * disalin ulang dari Postgres (Redis bisa kosong setelah di-reset).
     */
    private void warmGuildSettings() {
        configurationRepo.findAll().forEach(c -> cache.put(GuildCacheService.CONFIG_PREFIX, c.getGuildId(), c.getSettings()));
        moderationRepo.findAll().forEach(c -> {
            cache.put(GuildCacheService.MODERATION_PREFIX, c.getGuildId(), c.getSettings());
            moderationService.refreshPunishmentCache(c.getGuildId());
            moderationService.refreshBadwordCache(c.getGuildId());
        });
        levelingConfigRepo.findAll().forEach(c -> {
            cache.put(GuildCacheService.LEVELING_PREFIX, c.getGuildId(), c.getSettings());
            levelingService.refreshRewardCache(c.getGuildId());
        });
        starboardConfigRepo.findAll().forEach(c -> cache.put(GuildCacheService.STARBOARD_PREFIX, c.getGuildId(), c.getSettings()));
        welcomeConfigRepo.findAll().forEach(c -> cache.put(GuildCacheService.WELCOME_PREFIX, c.getGuildId(), c.getSettings()));
        minigameConfigRepo.findAll().forEach(c -> cache.put(GuildCacheService.MINIGAMES_PREFIX, c.getGuildId(), c.getSettings()));
        log.info("Cache pengaturan server terisi ulang");
    }
}
