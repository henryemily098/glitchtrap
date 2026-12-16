package org.glitchtrap.controller;

import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.security.DiscordAuthenticationToken;
import org.glitchtrap.service.DiscordService;
import org.glitchtrap.service.MusicService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("api/v1/music")
public class MusicController {

    private final DiscordService discordService;
    private final MusicService musicService;

    public MusicController(DiscordService discordService, MusicService musicService) {
        this.discordService = discordService;
        this.musicService = musicService;
    }

    @GetMapping("{id}/search")
    public ResponseEntity<?> search(@PathVariable("id") String guildId,
                                     @RequestParam("q") String query,
                                     Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;

        if (!discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        if (query == null || query.isBlank()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new FailureResponse(HttpStatus.BAD_REQUEST, "Query pencarian tidak boleh kosong."));
        }

        return ResponseEntity.ok(musicService.search(query.trim()));
    }

    @PostMapping("{id}/action")
    @SuppressWarnings("unchecked")
    public ResponseEntity<?> sendAction(@PathVariable("id") String guildId,
                                         @RequestBody Map<String, Object> body,
                                         Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;

        if (!discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        String action = String.valueOf(body.get("action"));
        if (!musicService.isAllowedAction(action)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new FailureResponse(HttpStatus.BAD_REQUEST, "Aksi tidak dikenali."));
        }

        Map<String, Object> payload = body.get("payload") instanceof Map
                ? (Map<String, Object>) body.get("payload")
                : Map.of();

        Map<String, Object> discordUser = discordService.getUser(auth.getDiscordUserId(), auth.getDiscordAccessToken());
        String username = discordUser != null ? String.valueOf(discordUser.get("username")) : "Dashboard";

        musicService.publishAction(guildId, action, payload, auth.getDiscordUserId(), username);
        return ResponseEntity.status(HttpStatus.ACCEPTED).build();
    }
}
