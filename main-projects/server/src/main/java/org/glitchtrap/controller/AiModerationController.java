package org.glitchtrap.controller;

import org.glitchtrap.model.AiModerationAlert;
import org.glitchtrap.model.AiModerationAlertLog;
import org.glitchtrap.model.AiModerationConfig;
import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.repository.AiModerationAlertLogRepository;
import org.glitchtrap.repository.AiModerationAlertRepository;
import org.glitchtrap.repository.AiModerationConfigRepository;
import org.glitchtrap.security.DiscordAuthenticationToken;
import org.glitchtrap.service.DiscordService;
import org.glitchtrap.service.GeminiModerationService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("api/v1/moderation/{id}/ai")
public class AiModerationController {

    private static final Set<String> VALID_SENSITIVITIES = Set.of("low", "medium", "high");
    private static final Set<String> VALID_ACTIONS = Set.of("alert_only", "delete", "timeout");
    private static final Set<String> VALID_STATUSES = Set.of("OPEN", "DISMISSED", "REOPENED", "ESCALATED", "ACTIONED");

    private final DiscordService discordService;
    private final AiModerationConfigRepository configRepo;
    private final AiModerationAlertRepository alertRepo;
    private final AiModerationAlertLogRepository logRepo;
    private final GeminiModerationService geminiService;

    public AiModerationController(
            DiscordService discordService,
            AiModerationConfigRepository configRepo,
            AiModerationAlertRepository alertRepo,
            AiModerationAlertLogRepository logRepo,
            GeminiModerationService geminiService
    ) {
        this.discordService = discordService;
        this.configRepo = configRepo;
        this.alertRepo = alertRepo;
        this.logRepo = logRepo;
        this.geminiService = geminiService;
    }

    private boolean isEligible(DiscordAuthenticationToken auth, String guildId) {
        return discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken());
    }

    @GetMapping
    public ResponseEntity<?> getConfig(@PathVariable("id") String guildId, Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!isEligible(auth, guildId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        AiModerationConfig config = configRepo.findById(guildId).orElseGet(() -> new AiModerationConfig(guildId));
        Map<String, Object> result = toConfigMap(config);
        result.put("apiKeyConfigured", geminiService.isApiKeyConfigured());
        result.put("model", geminiService.getModelName());
        result.put("usedQuotaToday", geminiService.getUsedQuotaToday(guildId));
        return ResponseEntity.ok(result);
    }

    @PutMapping
    public ResponseEntity<?> saveConfig(
            @PathVariable("id") String guildId,
            @RequestBody Map<String, Object> body,
            Authentication authentication
    ) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!isEligible(auth, guildId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        AiModerationConfig config = configRepo.findById(guildId).orElseGet(() -> new AiModerationConfig(guildId));
        if (body.containsKey("enabled")) config.setEnabled(Boolean.TRUE.equals(body.get("enabled")));
        if (body.containsKey("alertChannelId")) config.setAlertChannelId(cleanSnowflake(body.get("alertChannelId")));
        if (body.containsKey("alertRoleId")) config.setAlertRoleId(cleanSnowflake(body.get("alertRoleId")));
        if (body.containsKey("guidelines")) config.setGuidelines(truncate(body.get("guidelines"), 2000));
        if (body.containsKey("safeExamples")) config.setSafeExamples(truncate(body.get("safeExamples"), 1000));
        if (body.containsKey("suspiciousExamples")) config.setSuspiciousExamples(truncate(body.get("suspiciousExamples"), 1000));
        if (body.containsKey("watchedKeywords")) config.setWatchedKeywords(truncate(body.get("watchedKeywords"), 500));
        if (body.containsKey("categories")) {
            Object cats = body.get("categories");
            if (cats instanceof List<?> list) {
                String joined = list.stream().map(String::valueOf).map(String::trim)
                        .filter(s -> !s.isBlank()).reduce((a, b) -> a + "," + b).orElse("child_safety");
                config.setCategories(joined);
            } else if (cats instanceof String s && !s.isBlank()) {
                config.setCategories(truncate(s, 300));
            }
        }
        if (body.containsKey("sensitivity")) {
            String s = String.valueOf(body.get("sensitivity")).toLowerCase().trim();
            if (VALID_SENSITIVITIES.contains(s)) config.setSensitivity(s);
        }
        if (body.containsKey("defaultAction")) {
            String a = String.valueOf(body.get("defaultAction")).toLowerCase().trim();
            if (VALID_ACTIONS.contains(a)) config.setDefaultAction(a);
        }
        if (body.containsKey("monitorChannels")) config.setMonitorChannels(joinListOrString(body.get("monitorChannels")));
        if (body.containsKey("ignoreChannels")) config.setIgnoreChannels(joinListOrString(body.get("ignoreChannels")));
        if (body.containsKey("ignoreRoles")) config.setIgnoreRoles(joinListOrString(body.get("ignoreRoles")));
        if (body.containsKey("includeSnippet")) config.setIncludeSnippet(Boolean.TRUE.equals(body.get("includeSnippet")));
        if (body.containsKey("dailyQuota")) {
            try {
                int q = Integer.parseInt(String.valueOf(body.get("dailyQuota")));
                config.setDailyQuota(Math.max(10, Math.min(q, 5000)));
            } catch (NumberFormatException ignored) {}
        }

        AiModerationConfig saved = configRepo.save(config);
        Map<String, Object> result = toConfigMap(saved);
        result.put("apiKeyConfigured", geminiService.isApiKeyConfigured());
        result.put("model", geminiService.getModelName());
        result.put("usedQuotaToday", geminiService.getUsedQuotaToday(guildId));
        return ResponseEntity.ok(result);
    }

    @GetMapping("alerts")
    public ResponseEntity<?> getAlerts(
            @PathVariable("id") String guildId,
            @RequestParam(value = "status", required = false) String status,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "10") int size,
            Authentication authentication
    ) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!isEligible(auth, guildId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));
        PageRequest pageable = PageRequest.of(safePage, safeSize);

        Page<AiModerationAlert> alertPage;
        if (status != null && !status.isBlank() && VALID_STATUSES.contains(status.toUpperCase())) {
            alertPage = alertRepo.findByGuildIdAndStatusOrderByCreatedAtDesc(guildId, status.toUpperCase(), pageable);
        } else {
            alertPage = alertRepo.findByGuildIdOrderByCreatedAtDesc(guildId, pageable);
        }

        List<Map<String, Object>> items = new ArrayList<>();
        for (AiModerationAlert a : alertPage.getContent()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", a.getId());
            row.put("channelId", a.getChannelId());
            row.put("messageId", a.getMessageId());
            row.put("messageUrl", a.getMessageUrl());
            row.put("targetUserId", a.getTargetUserId());
            row.put("targetUsername", a.getTargetUsername());
            row.put("otherUserId", a.getOtherUserId());
            row.put("otherUsername", a.getOtherUsername());
            row.put("riskLevel", a.getRiskLevel());
            row.put("category", a.getCategory());
            row.put("confidence", a.getConfidence());
            row.put("summary", a.getSummary());
            row.put("status", a.getStatus());
            row.put("previousAlertId", a.getPreviousAlertId());
            row.put("resolvedBy", a.getResolvedBy());
            row.put("resolvedByName", a.getResolvedByName());
            row.put("resolvedAt", a.getResolvedAt() != null ? a.getResolvedAt().toString() : null);
            row.put("createdAt", a.getCreatedAt() != null ? a.getCreatedAt().toString() : null);
            items.add(row);
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("items", items);
        response.put("page", alertPage.getNumber());
        response.put("size", alertPage.getSize());
        response.put("totalItems", alertPage.getTotalElements());
        response.put("totalPages", Math.max(1, alertPage.getTotalPages()));
        return ResponseEntity.ok(response);
    }

    @PostMapping("alerts/{alertId}/status")
    public ResponseEntity<?> updateAlertStatus(
            @PathVariable("id") String guildId,
            @PathVariable("alertId") Long alertId,
            @RequestBody Map<String, Object> body,
            Authentication authentication
    ) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!isEligible(auth, guildId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        AiModerationAlert alert = alertRepo.findByIdAndGuildId(alertId, guildId).orElse(null);
        if (alert == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new FailureResponse(HttpStatus.NOT_FOUND, "Alert not found."));
        }

        String nextStatus = String.valueOf(body.getOrDefault("status", "")).toUpperCase().trim();
        if (!Set.of("DISMISSED", "REOPENED", "ACTIONED").contains(nextStatus)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new FailureResponse(HttpStatus.BAD_REQUEST, "Invalid status."));
        }

        String actorId = auth.getDiscordUserId();
        String actorName = String.valueOf(body.getOrDefault("actorName", "Dashboard Mod"));
        String note = truncate(body.get("note"), 300);

        alert.setStatus(nextStatus);
        alert.setResolvedBy(actorId);
        alert.setResolvedByName(actorName);
        alert.setResolvedAt(LocalDateTime.now());
        alertRepo.save(alert);

        logRepo.save(new AiModerationAlertLog(alert.getId(), nextStatus, actorId, actorName, note));

        return ResponseEntity.ok(Map.of(
                "id", alert.getId(),
                "status", alert.getStatus(),
                "resolvedBy", actorId,
                "resolvedByName", actorName
        ));
    }

    private Map<String, Object> toConfigMap(AiModerationConfig c) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("guildId", c.getGuildId());
        map.put("enabled", c.isEnabled());
        map.put("alertChannelId", c.getAlertChannelId() == null ? "" : c.getAlertChannelId());
        map.put("alertRoleId", c.getAlertRoleId() == null ? "" : c.getAlertRoleId());
        map.put("guidelines", c.getGuidelines() == null ? "" : c.getGuidelines());
        map.put("safeExamples", c.getSafeExamples() == null ? "" : c.getSafeExamples());
        map.put("suspiciousExamples", c.getSuspiciousExamples() == null ? "" : c.getSuspiciousExamples());
        map.put("watchedKeywords", c.getWatchedKeywords() == null ? "" : c.getWatchedKeywords());
        map.put("categories", splitCsv(c.getCategories()));
        map.put("sensitivity", c.getSensitivity() == null ? "medium" : c.getSensitivity());
        map.put("defaultAction", c.getDefaultAction() == null ? "alert_only" : c.getDefaultAction());
        map.put("monitorChannels", splitCsv(c.getMonitorChannels()));
        map.put("ignoreChannels", splitCsv(c.getIgnoreChannels()));
        map.put("ignoreRoles", splitCsv(c.getIgnoreRoles()));
        map.put("includeSnippet", c.isIncludeSnippet());
        map.put("dailyQuota", c.getDailyQuota());
        return map;
    }

    private static List<String> splitCsv(String csv) {
        if (csv == null || csv.isBlank()) return List.of();
        return Arrays.stream(csv.split(","))
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .toList();
    }

    private static String joinListOrString(Object value) {
        if (value == null) return "";
        if (value instanceof List<?> list) {
            return list.stream().map(String::valueOf).map(String::trim)
                    .filter(s -> !s.isBlank()).reduce((a, b) -> a + "," + b).orElse("");
        }
        return truncate(value, 1500);
    }

    private static String cleanSnowflake(Object value) {
        if (value == null) return null;
        String s = String.valueOf(value).trim();
        return s.matches("\\d{5,30}") ? s : null;
    }

    private static String truncate(Object value, int max) {
        if (value == null) return "";
        String s = String.valueOf(value).trim();
        return s.length() <= max ? s : s.substring(0, max);
    }
}
