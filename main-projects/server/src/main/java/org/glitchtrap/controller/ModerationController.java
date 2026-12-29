package org.glitchtrap.controller;

import org.glitchtrap.dto.ModerationBundleResponse;
import org.glitchtrap.dto.PunishmentDto;
import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.model.ModerationConfig;
import org.glitchtrap.model.Warning;
import org.glitchtrap.repository.WarningRepo;
import org.glitchtrap.security.DiscordAuthenticationToken;
import org.glitchtrap.service.DiscordService;
import org.glitchtrap.service.ModerationService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("api/v1/moderation")
public class ModerationController {

    private final DiscordService discordService;
    private final ModerationService moderationService;
    private final WarningRepo warningRepo;

    public ModerationController(DiscordService discordService,
                                ModerationService moderationService,
                                WarningRepo warningRepo) {
        this.discordService = discordService;
        this.moderationService = moderationService;
        this.warningRepo = warningRepo;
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

        Map<String, Object> settings = (Map<String, Object>) body.get("settings");
        if (settings == null) throw new IllegalArgumentException("settings wajib diisi.");
        // Hukuman dulu: kalau tidak valid, settings juga tidak ikut tersimpan setengah.
        moderationService.getOrCreateConfig(guildId);
        moderationService.savePunishments(guildId, (List<Map<String, Object>>) body.get("punishments"));
        moderationService.saveConfig(guildId, settings);
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }

    @PostMapping("{id}/badwords")
    public ResponseEntity<?> saveBadwords(@PathVariable("id") String guildId, Authentication authentication, @RequestBody List<String> body) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;

        if (!discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }
        moderationService.saveBadwords(guildId, body);
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }

    /** Daftar warning guild dari database kita dengan pagination (default 10/halaman) & search. */
    @GetMapping("{id}/warnings")
    public ResponseEntity<?> getWarnings(
            @PathVariable("id") String guildId,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size,
            @RequestParam(name = "search", required = false) String search,
            Authentication authentication
    ) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken())) {
            return forbidden();
        }

        int safeSize = Math.max(1, Math.min(size, 50));
        int safePage = Math.max(0, page);
        String q = search != null && !search.isBlank() ? search.trim().toLowerCase(Locale.ROOT) : null;

        List<Warning> allWarnings = warningRepo.findByGuildIdOrderByCreatedAtDesc(guildId);
        Map<String, Map<String, Object>> userCache = new HashMap<>();

        List<Warning> filtered;
        if (q == null) {
            filtered = allWarnings;
        } else {
            boolean numericQuery = q.matches("\\d+");
            filtered = new ArrayList<>();
            for (Warning w : allWarnings) {
                boolean matchIdOrReason = w.getUserId().toLowerCase(Locale.ROOT).contains(q)
                        || w.getModeratorId().toLowerCase(Locale.ROOT).contains(q)
                        || w.getReason().toLowerCase(Locale.ROOT).contains(q);
                if (matchIdOrReason) {
                    filtered.add(w);
                    continue;
                }
                if (!numericQuery) {
                    String targetName = extractUsername(resolveUser(w.getUserId(), userCache), w.getUserId()).toLowerCase(Locale.ROOT);
                    String modName = extractUsername(resolveUser(w.getModeratorId(), userCache), w.getModeratorId()).toLowerCase(Locale.ROOT);
                    if (targetName.contains(q) || modName.contains(q)) {
                        filtered.add(w);
                    }
                }
            }
        }

        int totalItems = filtered.size();
        int totalPages = Math.max(1, (int) Math.ceil((double) totalItems / safeSize));
        int clampedPage = Math.min(safePage, totalPages - 1);
        int fromIndex = clampedPage * safeSize;
        int toIndex = Math.min(fromIndex + safeSize, totalItems);
        List<Warning> pageSlice = fromIndex < totalItems ? filtered.subList(fromIndex, toIndex) : List.of();

        // Hanya resolve profil Discord untuk baris di halaman aktif (maks. 10) supaya cepat.
        List<Map<String, Object>> items = new ArrayList<>();
        for (Warning w : pageSlice) {
            Map<String, Object> targetUser = resolveUser(w.getUserId(), userCache);
            Map<String, Object> modUser = resolveUser(w.getModeratorId(), userCache);

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", w.getId());
            item.put("userId", w.getUserId());
            item.put("username", extractUsername(targetUser, w.getUserId()));
            item.put("avatar", extractAvatarUrl(targetUser, w.getUserId()));
            item.put("moderatorId", w.getModeratorId());
            item.put("moderatorUsername", extractUsername(modUser, w.getModeratorId()));
            item.put("reason", w.getReason());
            item.put("createdAt", w.getCreatedAt() != null ? w.getCreatedAt().toString() : null);
            items.add(item);
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("items", items);
        response.put("page", clampedPage);
        response.put("size", safeSize);
        response.put("totalItems", totalItems);
        response.put("totalPages", totalPages);
        return ResponseEntity.ok(response);
    }

    /** Hapus 1 warning dari database guild ini. */
    @DeleteMapping("{id}/warnings/{warningId}")
    public ResponseEntity<?> deleteWarning(
            @PathVariable("id") String guildId,
            @PathVariable("warningId") Long warningId,
            Authentication authentication
    ) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken())) {
            return forbidden();
        }

        Optional<Warning> warning = warningRepo.findByIdAndGuildId(warningId, guildId);
        if (warning.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new FailureResponse(HttpStatus.NOT_FOUND, "Warning tidak ditemukan."));
        }
        warningRepo.delete(warning.get());
        return ResponseEntity.noContent().build();
    }

    /**
     * Daftar member yang di-ban langsung dari Discord API (tidak disimpan di DB)
     * dengan pagination (default 10/halaman) & search username/ID.
     */
    @GetMapping("{id}/bans")
    @SuppressWarnings("unchecked")
    public ResponseEntity<?> getBans(
            @PathVariable("id") String guildId,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size,
            @RequestParam(name = "search", required = false) String search,
            Authentication authentication
    ) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken())) {
            return forbidden();
        }

        int safeSize = Math.max(1, Math.min(size, 50));
        int safePage = Math.max(0, page);
        String q = search != null && !search.isBlank() ? search.trim().toLowerCase(Locale.ROOT) : null;

        try {
            List<Map<String, Object>> rawBans = discordService.getGuildBans(guildId);
            Map<String, Map<String, Object>> auditLogs = discordService.getGuildBanAuditLogs(guildId);
            boolean auditLogAvailable = auditLogs != null;
            if (auditLogs == null) auditLogs = Map.of();

            List<Map<String, Object>> allBans = new ArrayList<>();
            for (Map<String, Object> raw : rawBans) {
                Object userObj = raw.get("user");
                if (!(userObj instanceof Map<?, ?> userMapRaw)) continue;
                Map<String, Object> userMap = (Map<String, Object>) userMapRaw;
                String userId = userMap.get("id") != null ? String.valueOf(userMap.get("id")) : "";
                String displayName = extractUsername(userMap, userId);
                String rawUsername = userMap.get("username") != null ? String.valueOf(userMap.get("username")) : "";
                String reason = raw.get("reason") != null ? String.valueOf(raw.get("reason")) : null;
                Map<String, Object> meta = auditLogs.get(userId);
                String modId = meta != null && meta.get("moderatorId") != null ? String.valueOf(meta.get("moderatorId")) : null;
                String modName = meta != null && meta.get("moderatorUsername") != null ? String.valueOf(meta.get("moderatorUsername")) : null;

                if (q != null) {
                    boolean matched = userId.toLowerCase(Locale.ROOT).contains(q)
                            || displayName.toLowerCase(Locale.ROOT).contains(q)
                            || rawUsername.toLowerCase(Locale.ROOT).contains(q)
                            || (reason != null && reason.toLowerCase(Locale.ROOT).contains(q))
                            || (modName != null && modName.toLowerCase(Locale.ROOT).contains(q))
                            || (modId != null && modId.toLowerCase(Locale.ROOT).contains(q));
                    if (!matched) continue;
                }

                Map<String, Object> item = new LinkedHashMap<>();
                item.put("userId", userId);
                item.put("username", displayName);
                item.put("avatar", extractAvatarUrl(userMap, userId));
                item.put("reason", reason);
                item.put("moderatorId", modId);
                item.put("moderatorUsername", modName);
                item.put("bannedAt", meta != null ? meta.get("bannedAt") : null);
                allBans.add(item);
            }

            int totalItems = allBans.size();
            int totalPages = Math.max(1, (int) Math.ceil((double) totalItems / safeSize));
            int clampedPage = Math.min(safePage, totalPages - 1);
            int fromIndex = clampedPage * safeSize;
            int toIndex = Math.min(fromIndex + safeSize, totalItems);
            List<Map<String, Object>> pageSlice = fromIndex < totalItems ? allBans.subList(fromIndex, toIndex) : List.of();

            Map<String, Object> response = new LinkedHashMap<>();
            response.put("bans", pageSlice);
            response.put("auditLogAvailable", auditLogAvailable);
            response.put("page", clampedPage);
            response.put("size", safeSize);
            response.put("totalItems", totalItems);
            response.put("totalPages", totalPages);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(new FailureResponse(HttpStatus.BAD_GATEWAY, "Gagal mengambil daftar ban dari Discord. Pastikan bot memiliki izin Ban Members."));
        }
    }

    /** Hapus ban (unban) member langsung di Discord API. */
    @DeleteMapping("{id}/bans/{userId}")
    public ResponseEntity<?> unbanMember(
            @PathVariable("id") String guildId,
            @PathVariable("userId") String userId,
            Authentication authentication
    ) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken())) {
            return forbidden();
        }

        try {
            discordService.unbanGuildMember(guildId, userId);
            return ResponseEntity.noContent().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(new FailureResponse(HttpStatus.BAD_GATEWAY, "Gagal melakukan unban di Discord. Pastikan bot memiliki izin Ban Members."));
        }
    }

    private Map<String, Object> resolveUser(String userId, Map<String, Map<String, Object>> localCache) {
        if (userId == null || userId.isBlank()) return null;
        if (localCache.containsKey(userId)) return localCache.get(userId);
        Map<String, Object> user = discordService.getUserById(userId);
        localCache.put(userId, user);
        return user;
    }

    private String extractUsername(Map<String, Object> userMap, String fallbackId) {
        if (userMap == null) return fallbackId;
        Object globalName = userMap.get("global_name");
        if (globalName != null && !String.valueOf(globalName).isBlank()) return String.valueOf(globalName);
        Object username = userMap.get("username");
        if (username != null && !String.valueOf(username).isBlank()) return String.valueOf(username);
        return fallbackId;
    }

    private String extractAvatarUrl(Map<String, Object> userMap, String userId) {
        if (userMap == null || userMap.get("avatar") == null || userId == null || userId.isBlank()) {
            return "https://cdn.discordapp.com/embed/avatars/0.png";
        }
        return "https://cdn.discordapp.com/avatars/" + userId + "/" + userMap.get("avatar") + ".png";
    }

    private ResponseEntity<?> forbidden() {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
    }
}
