package org.glitchtrap.controller;

import org.glitchtrap.model.AiModerationAlert;
import org.glitchtrap.model.AiModerationAlertLog;
import org.glitchtrap.model.AiModerationConfig;
import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.repository.AiModerationAlertLogRepository;
import org.glitchtrap.repository.AiModerationAlertRepository;
import org.glitchtrap.repository.AiModerationConfigRepository;
import org.glitchtrap.service.GeminiModerationService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("api/v1/internal/ai-moderation")
public class InternalAiModerationController {

    private final AiModerationConfigRepository configRepo;
    private final AiModerationAlertRepository alertRepo;
    private final AiModerationAlertLogRepository logRepo;
    private final GeminiModerationService geminiService;
    private final String internalApiToken;

    public InternalAiModerationController(
            AiModerationConfigRepository configRepo,
            AiModerationAlertRepository alertRepo,
            AiModerationAlertLogRepository logRepo,
            GeminiModerationService geminiService,
            @Value("${internal.api.token}") String internalApiToken
    ) {
        this.configRepo = configRepo;
        this.alertRepo = alertRepo;
        this.logRepo = logRepo;
        this.geminiService = geminiService;
        this.internalApiToken = internalApiToken;
    }

    private boolean isAuthorized(String token) {
        return token != null && !internalApiToken.isBlank() && MessageDigest.isEqual(
                token.getBytes(StandardCharsets.UTF_8),
                internalApiToken.getBytes(StandardCharsets.UTF_8));
    }

    @GetMapping("{guildId}/config")
    public ResponseEntity<?> getConfig(
            @PathVariable String guildId,
            @RequestHeader(value = "X-Internal-Token", required = false) String token
    ) {
        if (!isAuthorized(token)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new FailureResponse(HttpStatus.UNAUTHORIZED, "Invalid internal service token."));
        }

        AiModerationConfig c = configRepo.findById(guildId).orElseGet(() -> new AiModerationConfig(guildId));
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("enabled", c.isEnabled());
        out.put("alertChannelId", c.getAlertChannelId() == null ? "" : c.getAlertChannelId());
        out.put("alertRoleId", c.getAlertRoleId() == null ? "" : c.getAlertRoleId());
        out.put("categories", splitCsv(c.getCategories()));
        out.put("sensitivity", c.getSensitivity() == null ? "medium" : c.getSensitivity());
        out.put("defaultAction", c.getDefaultAction() == null ? "alert_only" : c.getDefaultAction());
        out.put("monitorChannels", splitCsv(c.getMonitorChannels()));
        out.put("ignoreChannels", splitCsv(c.getIgnoreChannels()));
        out.put("ignoreRoles", splitCsv(c.getIgnoreRoles()));
        out.put("includeSnippet", c.isIncludeSnippet());
        out.put("apiKeyConfigured", geminiService.isApiKeyConfigured());
        return ResponseEntity.ok(out);
    }

    @PostMapping("{guildId}/check")
    @SuppressWarnings("unchecked")
    public ResponseEntity<?> checkConversation(
            @PathVariable String guildId,
            @RequestBody Map<String, Object> body,
            @RequestHeader(value = "X-Internal-Token", required = false) String token
    ) {
        if (!isAuthorized(token)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new FailureResponse(HttpStatus.UNAUTHORIZED, "Invalid internal service token."));
        }

        AiModerationConfig config = configRepo.findById(guildId).orElse(null);
        if (config == null || !config.isEnabled()) {
            return ResponseEntity.ok(Map.of("flagged", false, "reason", "DISABLED"));
        }

        List<Map<String, Object>> rawMessages = (List<Map<String, Object>>) body.getOrDefault("messages", List.of());
        List<GeminiModerationService.ConversationMessage> messages = new ArrayList<>();
        for (Map<String, Object> m : rawMessages) {
            messages.add(new GeminiModerationService.ConversationMessage(
                    String.valueOf(m.getOrDefault("userId", "")),
                    String.valueOf(m.getOrDefault("username", "User")),
                    String.valueOf(m.getOrDefault("content", ""))
            ));
        }

        boolean inWatchWindow = Boolean.TRUE.equals(body.get("inWatchWindow"));
        GeminiModerationService.CheckResult result = geminiService.analyzeConversation(config, messages, inWatchWindow);
        if (result.apiKeyMissing()) {
            return ResponseEntity.ok(Map.of("flagged", false, "reason", "API_KEY_MISSING"));
        }
        if (result.quotaExceeded()) {
            return ResponseEntity.ok(Map.of("flagged", false, "reason", "QUOTA_EXCEEDED"));
        }
        if (result.verdict() == null || !result.verdict().flagged()) {
            return ResponseEntity.ok(Map.of("flagged", false));
        }

        GeminiModerationService.ModerationVerdict v = result.verdict();
        String channelId = String.valueOf(body.getOrDefault("channelId", ""));
        String messageId = String.valueOf(body.getOrDefault("messageId", ""));
        String messageUrl = String.valueOf(body.getOrDefault("messageUrl", ""));

        // Cek apakah user pernah punya alert dalam 6 jam terakhir yang sempat DISMISSED -> tandai ESCALATED/REOPENED
        Optional<AiModerationAlert> prevOpt = alertRepo
                .findFirstByGuildIdAndTargetUserIdAndCreatedAtAfterOrderByCreatedAtDesc(
                        guildId, v.targetUserId(), LocalDateTime.now().minusHours(6));

        boolean escalatedFromDismissed = false;
        Long previousAlertId = null;
        String previousDismissedBy = null;
        if (prevOpt.isPresent()) {
            AiModerationAlert prev = prevOpt.get();
            previousAlertId = prev.getId();
            if ("DISMISSED".equals(prev.getStatus())) {
                escalatedFromDismissed = true;
                previousDismissedBy = prev.getResolvedByName() != null ? prev.getResolvedByName() : prev.getResolvedBy();
            }
        }

        AiModerationAlert alert = new AiModerationAlert();
        alert.setGuildId(guildId);
        alert.setChannelId(channelId);
        alert.setMessageId(messageId);
        alert.setMessageUrl(messageUrl);
        alert.setTargetUserId(v.targetUserId());
        alert.setTargetUsername(v.targetUsername());
        alert.setOtherUserId(v.otherUserId());
        alert.setOtherUsername(v.otherUsername());
        alert.setRiskLevel(escalatedFromDismissed && "EARLY_WARNING".equals(v.riskLevel()) && v.confidence() >= 75
                ? "HIGH_RISK" : v.riskLevel());
        alert.setCategory(v.category());
        alert.setConfidence(v.confidence());
        alert.setSummary(v.summary());
        alert.setPreviousAlertId(previousAlertId);
        alert.setStatus(escalatedFromDismissed ? "ESCALATED" : "OPEN");

        AiModerationAlert saved = alertRepo.save(alert);
        logRepo.save(new AiModerationAlertLog(
                saved.getId(),
                escalatedFromDismissed ? "ESCALATED" : "CREATED",
                "SYSTEM",
                "Glitchtrap AI",
                escalatedFromDismissed
                        ? "Re-escalated after previously dismissed alert #" + previousAlertId
                        : "Initial AI detection"
        ));

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("flagged", true);
        response.put("alertId", saved.getId());
        response.put("riskLevel", saved.getRiskLevel());
        response.put("category", saved.getCategory());
        response.put("confidence", saved.getConfidence());
        response.put("summary", saved.getSummary());
        response.put("status", saved.getStatus());
        response.put("targetUserId", saved.getTargetUserId());
        response.put("targetUsername", saved.getTargetUsername());
        response.put("otherUserId", saved.getOtherUserId());
        response.put("otherUsername", saved.getOtherUsername());
        response.put("escalatedFromDismissed", escalatedFromDismissed);
        response.put("previousAlertId", previousAlertId);
        response.put("previousDismissedBy", previousDismissedBy);
        response.put("alertChannelId", config.getAlertChannelId());
        response.put("alertRoleId", config.getAlertRoleId());
        response.put("defaultAction", config.getDefaultAction());
        response.put("includeSnippet", config.isIncludeSnippet());
        return ResponseEntity.ok(response);
    }

    @PatchMapping("{guildId}/alerts/{alertId}/message")
    public ResponseEntity<?> attachAlertMessageId(
            @PathVariable String guildId,
            @PathVariable Long alertId,
            @RequestBody Map<String, Object> body,
            @RequestHeader(value = "X-Internal-Token", required = false) String token
    ) {
        if (!isAuthorized(token)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new FailureResponse(HttpStatus.UNAUTHORIZED, "Invalid internal service token."));
        }
        AiModerationAlert alert = alertRepo.findByIdAndGuildId(alertId, guildId).orElse(null);
        if (alert == null) return ResponseEntity.notFound().build();

        String msgId = String.valueOf(body.getOrDefault("alertMessageId", "")).trim();
        if (msgId.matches("\\d{5,30}")) {
            alert.setAlertMessageId(msgId);
            alertRepo.save(alert);
        }
        return ResponseEntity.ok(Map.of("ok", true));
    }

    @PostMapping("{guildId}/alerts/{alertId}/status")
    public ResponseEntity<?> updateAlertStatus(
            @PathVariable String guildId,
            @PathVariable Long alertId,
            @RequestBody Map<String, Object> body,
            @RequestHeader(value = "X-Internal-Token", required = false) String token
    ) {
        if (!isAuthorized(token)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new FailureResponse(HttpStatus.UNAUTHORIZED, "Invalid internal service token."));
        }

        AiModerationAlert alert = alertRepo.findByIdAndGuildId(alertId, guildId).orElse(null);
        if (alert == null) return ResponseEntity.notFound().build();

        String nextStatus = String.valueOf(body.getOrDefault("status", "")).toUpperCase().trim();
        if (!Set.of("DISMISSED", "REOPENED", "ACTIONED").contains(nextStatus)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid status"));
        }

        String actorId = String.valueOf(body.getOrDefault("actorId", "UNKNOWN"));
        String actorName = String.valueOf(body.getOrDefault("actorName", "Moderator"));
        String note = String.valueOf(body.getOrDefault("note", ""));

        alert.setStatus(nextStatus);
        alert.setResolvedBy(actorId);
        alert.setResolvedByName(actorName);
        alert.setResolvedAt(LocalDateTime.now());
        alertRepo.save(alert);

        logRepo.save(new AiModerationAlertLog(alert.getId(), nextStatus, actorId, actorName, note));

        return ResponseEntity.ok(Map.of(
                "ok", true,
                "id", alert.getId(),
                "status", alert.getStatus(),
                "targetUserId", alert.getTargetUserId()
        ));
    }

    private static List<String> splitCsv(String csv) {
        if (csv == null || csv.isBlank()) return List.of();
        return Arrays.stream(csv.split(","))
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .toList();
    }
}
