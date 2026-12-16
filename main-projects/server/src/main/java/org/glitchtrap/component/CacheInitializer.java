package org.glitchtrap.component;

import org.glitchtrap.service.DiscordService;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

@Component
public class CacheInitializer {
    private final DiscordService discordService;

    public CacheInitializer(DiscordService discordService) {
        this.discordService = discordService;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void initializeCacheOnStartup() {
        discordService.fetchAndCacheBotGuilds();
    }
}
