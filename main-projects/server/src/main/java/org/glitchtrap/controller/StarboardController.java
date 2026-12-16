package org.glitchtrap.controller;

import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.model.StarboardConfig;
import org.glitchtrap.security.DiscordAuthenticationToken;
import org.glitchtrap.service.DiscordService;
import org.glitchtrap.service.StarboardService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("api/v1/starboard")
public class StarboardController {

    private final DiscordService discordService;
    private final StarboardService starboardService;

    public StarboardController(DiscordService discordService, StarboardService starboardService) {
        this.discordService = discordService;
        this.starboardService = starboardService;
    }

    @GetMapping("{id}")
    public ResponseEntity<?> getConfig(@PathVariable("id") String guildId, Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        StarboardConfig config = starboardService.getOrCreateConfig(guildId);
        return ResponseEntity.ok(config.getSettings());
    }

    @PostMapping("{id}")
    public ResponseEntity<?> saveConfig(@PathVariable("id") String guildId, Authentication authentication, @RequestBody Map<String, Object> body) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        StarboardConfig saved = starboardService.saveConfig(guildId, body);
        return ResponseEntity.ok(saved.getSettings());
    }
}
