package org.glitchtrap.controller;

import org.glitchtrap.dto.ModerationBundleResponse;
import org.glitchtrap.dto.PunishmentDto;
import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.model.ModerationConfig;
import org.glitchtrap.security.DiscordAuthenticationToken;
import org.glitchtrap.service.DiscordService;
import org.glitchtrap.service.ModerationService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("api/v1/moderation")
public class ModerationController {

    private final DiscordService discordService;
    private final ModerationService moderationService;

    public ModerationController(DiscordService discordService, ModerationService moderationService) {
        this.discordService = discordService;
        this.moderationService = moderationService;
    }

    @GetMapping("{id}")
    public ResponseEntity<?> getModerationConfig(@PathVariable("id") String guildId, Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;

        if (!discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        ModerationConfig config = moderationService.getOrCreateConfig(guildId);
        List<PunishmentDto> punishments = moderationService.getPunishmentsByGuild(guildId).stream()
                .map(PunishmentDto::from)
                .collect(Collectors.toList());
        List<String> badwords = moderationService.getBadwordsByGuild(guildId);

        return ResponseEntity.status(HttpStatus.OK)
                .body(new ModerationBundleResponse(config, punishments, badwords));
    }

    @PostMapping("{id}")
    @SuppressWarnings("unchecked")
    public ResponseEntity<?> saveModerationConfig(@PathVariable("id") String guildId, Authentication authentication, @RequestBody Map<String, Object> body) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;

        if (!discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        moderationService.saveConfig(guildId, (Map<String, Object>) body.get("settings"));
        moderationService.savePunishments(guildId, (List<Map<String, Object>>) body.get("punishments"));
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }

    @PostMapping("{id}/badwords")
    @SuppressWarnings("unchecked")
    public ResponseEntity<?> saveBadwords(@PathVariable("id") String guildId, Authentication authentication, @RequestBody List<String> body) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;

        if (!discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }
        moderationService.saveBadwords(guildId, body);
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }
}
