package org.glitchtrap.controller;

import org.glitchtrap.dto.GainXpResponse;
import org.glitchtrap.dto.LevelRoleRewardDto;
import org.glitchtrap.dto.UserLevelDto;
import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.model.LevelRoleReward;
import org.glitchtrap.service.LevelingService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Dipanggil BOT DISCORD, bukan dashboard - sama seperti InternalWarningController,
 * auth-nya pakai shared secret X-Internal-Token (path ini permitAll di
 * SecurityConfig, proteksi penuh ada di method isAuthorized() di sini).
 *
 * Kenapa perhitungan xp/level TETAP lewat backend (bukan bot yang nyimpen
 * xp di Redis/di memory)? Karena xp/level itu data permanen yang harus
 * konsisten di Postgres (dibaca dashboard & halaman leaderboard publik),
 * dan race-condition write butuh row lock DB - bukan hal yang aman
 * dikerjakan di proses bot yang bisa jalan multi-shard/multi-proses.
 */
@RestController
@RequestMapping("api/v1/internal/leveling")
public class InternalLevelingController {

    private final LevelingService levelingService;
    private final String internalApiToken;

    public InternalLevelingController(LevelingService levelingService,
                                      @Value("${internal.api.token}") String internalApiToken) {
        this.levelingService = levelingService;
        this.internalApiToken = internalApiToken;
    }

    private boolean isAuthorized(String token) {
        // Perbandingan waktu-konstan supaya token tidak bisa ditebak lewat timing.
        return token != null && !internalApiToken.isBlank() && java.security.MessageDigest.isEqual(
                token.getBytes(java.nio.charset.StandardCharsets.UTF_8),
                internalApiToken.getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }

    private ResponseEntity<?> unauthorized() {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(new FailureResponse(HttpStatus.UNAUTHORIZED, "Invalid internal service token."));
    }

    @GetMapping("{guildId}/{userId}")
    public ResponseEntity<?> getUserLevel(@PathVariable String guildId, @PathVariable String userId,
                                          @RequestHeader(value = "X-Internal-Token", required = false) String token) {
        if (!isAuthorized(token)) return unauthorized();

        UserLevelDto dto = levelingService.getUserLevelDto(guildId, userId);
        if (dto == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new FailureResponse(HttpStatus.NOT_FOUND, "User belum punya XP tercatat di guild ini."));
        }
        return ResponseEntity.ok(dto);
    }

    /** Dipanggil tiap pesan valid yang lolos cooldown & blacklist check bot. */
    @PostMapping("{guildId}/{userId}/gain")
    public ResponseEntity<?> gainXp(@PathVariable String guildId, @PathVariable String userId,
                                    @RequestBody Map<String, Object> body,
                                    @RequestHeader(value = "X-Internal-Token", required = false) String token) {
        if (!isAuthorized(token)) return unauthorized();

        String username = (String) body.get("username");
        String avatarUrl = (String) body.get("avatarUrl");
        Number xpToAdd = (Number) body.get("xp");
        if (xpToAdd == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new FailureResponse(HttpStatus.BAD_REQUEST, "Field 'xp' wajib diisi."));
        }

        LevelingService.GainXpResult result = levelingService.gainXp(guildId, userId, username, avatarUrl, xpToAdd.longValue());
        return ResponseEntity.ok(toResponse(result));
    }

    /** Command admin /level-set - langsung set level user (dicek permission di sisi bot). */
    @PostMapping("{guildId}/{userId}/set-level")
    public ResponseEntity<?> setLevel(@PathVariable String guildId, @PathVariable String userId,
                                      @RequestBody Map<String, Object> body,
                                      @RequestHeader(value = "X-Internal-Token", required = false) String token) {
        if (!isAuthorized(token)) return unauthorized();

        String username = (String) body.get("username");
        String avatarUrl = (String) body.get("avatarUrl");
        Number level = (Number) body.get("level");
        if (level == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new FailureResponse(HttpStatus.BAD_REQUEST, "Field 'level' wajib diisi."));
        }

        LevelingService.GainXpResult result = levelingService.setLevel(guildId, userId, username, avatarUrl, level.intValue());
        return ResponseEntity.ok(toResponse(result));
    }

    /** Command admin /level-reset - kembalikan user ke level 0 / xp 0. */
    @PostMapping("{guildId}/{userId}/reset")
    public ResponseEntity<?> resetLevel(@PathVariable String guildId, @PathVariable String userId,
                                        @RequestHeader(value = "X-Internal-Token", required = false) String token) {
        if (!isAuthorized(token)) return unauthorized();

        LevelingService.GainXpResult result = levelingService.resetLevel(guildId, userId);
        return ResponseEntity.ok(toResponse(result));
    }

    /** Dipakai /level-rewards-list. */
    @GetMapping("{guildId}/rewards")
    public ResponseEntity<?> listRewards(@PathVariable String guildId,
                                         @RequestHeader(value = "X-Internal-Token", required = false) String token) {
        if (!isAuthorized(token)) return unauthorized();
        return ResponseEntity.ok(LevelingService.toRewardDtoList(levelingService.getRoleRewards(guildId)));
    }

    /** Dipakai /level-rewards-add. */
    @PostMapping("{guildId}/rewards")
    public ResponseEntity<?> addReward(@PathVariable String guildId, @RequestBody Map<String, Object> body,
                                       @RequestHeader(value = "X-Internal-Token", required = false) String token) {
        if (!isAuthorized(token)) return unauthorized();

        Number level = (Number) body.get("level");
        String roleId = (String) body.get("roleId");
        if (level == null || roleId == null || roleId.isBlank()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new FailureResponse(HttpStatus.BAD_REQUEST, "level dan roleId wajib diisi."));
        }

        LevelRoleReward saved = levelingService.addRoleReward(guildId, level.intValue(), roleId);
        if (saved == null) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(new FailureResponse(HttpStatus.CONFLICT, "Sudah ada reward untuk level tersebut."));
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(LevelRoleRewardDto.from(saved));
    }

    /** Dipakai /level-rewards-remove. */
    @DeleteMapping("{guildId}/rewards/{level}")
    public ResponseEntity<?> removeReward(@PathVariable String guildId, @PathVariable Integer level,
                                          @RequestHeader(value = "X-Internal-Token", required = false) String token) {
        if (!isAuthorized(token)) return unauthorized();

        boolean removed = levelingService.removeRoleReward(guildId, level);
        if (!removed) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new FailureResponse(HttpStatus.NOT_FOUND, "Reward tidak ditemukan buat level itu."));
        }
        return ResponseEntity.noContent().build();
    }

    private GainXpResponse toResponse(LevelingService.GainXpResult result) {
        return new GainXpResponse(
                result.xp(),
                result.oldLevel(),
                result.newLevel(),
                result.leveledUp(),
                result.roleDiff().rolesToAdd(),
                result.roleDiff().rolesToRemove()
        );
    }
}
