package org.glitchtrap.controller;

import org.glitchtrap.dto.PublicLeaderboardResponse;
import org.glitchtrap.dto.UserLevelDto;
import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.model.UserLevel;
import org.glitchtrap.service.DiscordService;
import org.glitchtrap.service.LevelingService;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Halaman leaderboard PUBLIK (/leaderboard/:id di frontend) - bisa diakses
 * siapapun termasuk yang bukan anggota server, makanya path ini di-permitAll
 * di SecurityConfig (bukan lewat JwtAuthenticationFilter/OAuth session sama
 * sekali, beda dari LevelingController yang butuh login & jadi admin/owner
 * guild-nya).
 *
 * Response CUMA berisi info guild yang memang publik (nama & icon - sama
 * yang tampil di invite screen) + leaderboard. Tidak ada settings/config
 * internal guild yang bocor lewat endpoint ini.
 */
@RestController
@RequestMapping("api/v1/public/leveling")
public class PublicLevelingController {

    private final DiscordService discordService;
    private final LevelingService levelingService;

    public PublicLevelingController(DiscordService discordService, LevelingService levelingService) {
        this.discordService = discordService;
        this.levelingService = levelingService;
    }

    @SuppressWarnings("unchecked")
    @GetMapping("{id}")
    public ResponseEntity<?> getPublicLeaderboard(@PathVariable("id") String guildId,
                                                  @RequestParam(defaultValue = "0") int page,
                                                  @RequestParam(defaultValue = "10") int size,
                                                  @RequestParam(required = false) String userId) {
        Map<String, Object> guild = discordService.getGuild(guildId);
        if (guild == null || guild.get("info") == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new FailureResponse(HttpStatus.NOT_FOUND, "Server tidak ditemukan atau bot belum bergabung di server ini."));
        }

        Map<String, Object> info = (Map<String, Object>) guild.get("info");
        String guildName = String.valueOf(info.getOrDefault("name", "Unknown Server"));
        String iconHash = info.get("icon") != null ? String.valueOf(info.get("icon")) : null;
        String guildIcon = iconHash != null
                ? "https://cdn.discordapp.com/icons/" + guildId + "/" + iconHash + (iconHash.startsWith("a_") ? ".gif" : ".png")
                : null;

        Page<UserLevel> resultPage = levelingService.getLeaderboardPage(guildId, page, size);
        UserLevelDto viewer = (userId != null && !userId.isBlank()) ? levelingService.getUserLevelDto(guildId, userId) : null;

        PublicLeaderboardResponse response = new PublicLeaderboardResponse(
                guildId,
                guildName,
                guildIcon,
                levelingService.countTrackedMembers(guildId),
                resultPage.getNumber(),
                resultPage.getSize(),
                resultPage.getTotalPages(),
                LevelingService.toDtoList(resultPage),
                viewer
        );

        return ResponseEntity.ok(response);
    }
}
