package org.glitchtrap.controller;

import org.glitchtrap.dto.ConfigurationDto;
import org.glitchtrap.model.Configuration;
import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.security.DiscordAuthenticationToken;
import org.glitchtrap.service.ConfigurationService;
import org.glitchtrap.service.DiscordService;
import org.glitchtrap.service.MusicStateService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("api/v1/configuration")
public class ConfigurationController {

    private final DiscordService discordService;
    private final ConfigurationService configurationService;
    private final MusicStateService musicStateService;

    public ConfigurationController(DiscordService discordService, ConfigurationService configurationService, MusicStateService musicStateService) {
        this.discordService = discordService;
        this.configurationService = configurationService;
        this.musicStateService = musicStateService;
    }

    @GetMapping("{id}")
    public ResponseEntity<?> getConfiguration(@PathVariable("id") String guildId, Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;

        if (!discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        Configuration configuration = configurationService.getOrCreateConfig(guildId);
        return ResponseEntity.status(HttpStatus.OK).body(ConfigurationDto.from(configuration));
    }

    @PostMapping("{id}")
    @SuppressWarnings("unchecked")
    public ResponseEntity<?> saveConfiguration(@PathVariable("id") String guildId, Authentication authentication, @RequestBody Map<String, Object> body) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;

        if (!discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        Map<String, Object> config = (Map<String, Object>) body.get("config");
        String newNickname = (String) body.get("nickname");
        if (newNickname == null || newNickname.isBlank()) newNickname = null;

        // Music Entity nggak boleh dimatikan selagi Glitchtrap masih
        // memutar lagu di server ini - kalau dipaksa mati, task Lavalink
        // yang lagi jalan jadi nggantung/nggak ketahan konsisten sama status
        // fitur yang katanya "off". User harus stop dulu musiknya baru bisa
        // mematikan fitur ini.
        boolean disablingMusic = config != null && Boolean.FALSE.equals(config.get("music_enabled"));
        if (disablingMusic && musicStateService.isPlaying(guildId)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(new FailureResponse(HttpStatus.CONFLICT, "Music Entity tidak bisa dimatikan selagi ada yang sedang mendengarkan lagu di server ini. Hentikan musiknya dulu."));
        }

        discordService.modifyClientNickname(guildId, newNickname);
        Configuration saved = configurationService.saveConfig(guildId, config);
        return ResponseEntity.status(HttpStatus.OK).body(ConfigurationDto.from(saved));
    }
}
