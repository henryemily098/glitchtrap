package org.glitchtrap.controller;

import org.glitchtrap.dto.MinigameConfigResponse;
import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.security.DiscordAuthenticationToken;
import org.glitchtrap.service.DiscordService;
import org.glitchtrap.service.MinigameService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("api/v1/minigames")
public class MinigameController {

    private final DiscordService discordService;
    private final MinigameService minigameService;

    public MinigameController(DiscordService discordService, MinigameService minigameService) {
        this.discordService = discordService;
        this.minigameService = minigameService;
    }

    @GetMapping("{id}")
    public ResponseEntity<?> getMinigameConfig(@PathVariable("id") String guildId, Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;

        if (!discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        List<String> disabledGames = minigameService.getDisabledGames(guildId);
        return ResponseEntity.status(HttpStatus.OK)
                .body(new MinigameConfigResponse(guildId, disabledGames));
    }

    @PostMapping("{id}")
    @SuppressWarnings("unchecked")
    public ResponseEntity<?> saveMinigameConfig(@PathVariable("id") String guildId, Authentication authentication, @RequestBody Map<String, Object> body) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;

        if (!discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        List<String> disabledGames = (List<String>) body.get("disabledGames");
        minigameService.saveDisabledGames(guildId, disabledGames);
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }
}
