package org.glitchtrap.controller;

import org.glitchtrap.dto.LevelingBundleResponse;
import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.model.LevelingConfig;
import org.glitchtrap.security.DiscordAuthenticationToken;
import org.glitchtrap.service.DiscordService;
import org.glitchtrap.service.LevelingService;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Endpoint dashboard (butuh sesi login/JWT) buat konfigurasi Leveling System
 * & lihat leaderboard dari sudut pandang admin - beda dari
 * PublicLevelingController yang bisa diakses siapapun tanpa login.
 */
@RestController
@RequestMapping("api/v1/leveling")
public class LevelingController {

    private final DiscordService discordService;
    private final LevelingService levelingService;

    public LevelingController(DiscordService discordService, LevelingService levelingService) {
        this.discordService = discordService;
        this.levelingService = levelingService;
    }

    @GetMapping("{id}")
    public ResponseEntity<?> getLeveling(@PathVariable("id") String guildId, Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;

        if (!discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        LevelingConfig config = levelingService.getOrCreateConfig(guildId);
        Page<org.glitchtrap.model.UserLevel> topPage = levelingService.getLeaderboardPage(guildId, 0, 50);

        return ResponseEntity.ok(new LevelingBundleResponse(
                config,
                LevelingService.toRewardDtoList(levelingService.getRoleRewards(guildId)),
                LevelingService.toDtoList(topPage)
        ));
    }

    @PostMapping("{id}")
    @SuppressWarnings("unchecked")
    public ResponseEntity<?> saveLeveling(@PathVariable("id") String guildId, Authentication authentication, @RequestBody Map<String, Object> body) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;

        if (!discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        levelingService.saveConfig(guildId, (Map<String, Object>) body.get("settings"));
        if (body.containsKey("roleRewards")) {
            levelingService.saveRoleRewards(guildId, (List<Map<String, Object>>) body.get("roleRewards"));
        }
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }

    /** Halaman dashboard butuh leaderboard lebih dari 50 (mis. scroll/pagination internal) - endpoint terpisah biar payload GET utama tetap ringan. */
    @GetMapping("{id}/leaderboard")
    public ResponseEntity<?> getLeaderboard(@PathVariable("id") String guildId, Authentication authentication,
                                            @RequestParam(defaultValue = "0") int page,
                                            @RequestParam(defaultValue = "50") int size) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;

        if (!discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        Page<org.glitchtrap.model.UserLevel> result = levelingService.getLeaderboardPage(guildId, page, size);
        return ResponseEntity.ok(Map.of(
                "leaderboard", LevelingService.toDtoList(result),
                "page", result.getNumber(),
                "totalPages", result.getTotalPages(),
                "totalTrackedMembers", result.getTotalElements()
        ));
    }
}
