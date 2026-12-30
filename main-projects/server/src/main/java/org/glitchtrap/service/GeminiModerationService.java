package org.glitchtrap.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.glitchtrap.model.AiModerationConfig;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Service
public class GeminiModerationService {

    private static final Logger log = LoggerFactory.getLogger(GeminiModerationService.class);

    private final String apiKey;
    private final String model;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    // Kuota harian sederhana per guild di memori (format key: guildId:YYYY-MM-DD)
    private final ConcurrentHashMap<String, AtomicInteger> dailyCounters = new ConcurrentHashMap<>();

    public GeminiModerationService(
            @Value("${gemini.api-key:}") String apiKey,
            @Value("${gemini.model:gemini-2.5-flash}") String model,
            ObjectMapper objectMapper
    ) {
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = (model == null || model.isBlank()) ? "gemini-2.5-flash" : model.trim();
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    public boolean isApiKeyConfigured() {
        return !apiKey.isBlank();
    }

    public String getModelName() {
        return model;
    }

    public record ConversationMessage(String userId, String username, String content) {}

    public record ModerationVerdict(
            boolean flagged,
            String riskLevel, // EARLY_WARNING | HIGH_RISK
            String category,
            int confidence,
            String summary,
            String targetUserId,
            String targetUsername,
            String otherUserId,
            String otherUsername
    ) {}

    public record CheckResult(boolean checked, boolean quotaExceeded, boolean apiKeyMissing, ModerationVerdict verdict, String error) {}

    public int getUsedQuotaToday(String guildId) {
        String key = quotaKey(guildId);
        AtomicInteger counter = dailyCounters.get(key);
        return counter == null ? 0 : counter.get();
    }

    private String quotaKey(String guildId) {
        return guildId + ":" + LocalDate.now();
    }

    public CheckResult analyzeConversation(
            AiModerationConfig config,
            List<ConversationMessage> messages,
            boolean inWatchWindow
    ) {
        if (!isApiKeyConfigured()) {
            return new CheckResult(false, false, true, null, "GEMINI_API_KEY is not configured.");
        }
        if (messages == null || messages.isEmpty()) {
            return new CheckResult(false, false, false, null, "No messages to analyze.");
        }

        // Bersihkan key lama ringan jika map membesar
        if (dailyCounters.size() > 5000) {
            String todaySuffix = ":" + LocalDate.now();
            dailyCounters.keySet().removeIf(k -> !k.endsWith(todaySuffix));
        }

        int maxQuota = Math.max(10, Math.min(config.getDailyQuota(), 5000));
        AtomicInteger counter = dailyCounters.computeIfAbsent(quotaKey(config.getGuildId()), k -> new AtomicInteger(0));
        if (counter.incrementAndGet() > maxQuota) {
            return new CheckResult(false, true, false, null, "Daily AI moderation quota reached.");
        }

        try {
            String prompt = buildPrompt(config, messages, inWatchWindow);
            Map<String, Object> body = Map.of(
                    "contents", List.of(Map.of(
                            "role", "user",
                            "parts", List.of(Map.of("text", prompt))
                    )),
                    "generationConfig", Map.of(
                            "temperature", 0.1,
                            "responseMimeType", "application/json",
                            "maxOutputTokens", 400
                    )
            );

            String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                    + model + ":generateContent?key=" + apiKey;

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(20))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.warn("[AI_MOD] Gemini API error {}: {}", response.statusCode(), truncate(response.body(), 300));
                return new CheckResult(false, false, false, null, "Gemini API HTTP " + response.statusCode());
            }

            JsonNode root = objectMapper.readTree(response.body());
            String rawText = root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText("");
            if (rawText.isBlank()) {
                return new CheckResult(true, false, false, null, null);
            }

            JsonNode verdictJson = parseJsonSafely(rawText);
            if (verdictJson == null) {
                return new CheckResult(true, false, false, null, null);
            }

            boolean flagged = verdictJson.path("flagged").asBoolean(false);
            int confidence = clamp(verdictJson.path("confidence").asInt(0), 0, 100);
            String riskLevel = verdictJson.path("riskLevel").asText("EARLY_WARNING").toUpperCase();
            if (!riskLevel.equals("HIGH_RISK")) {
                riskLevel = "EARLY_WARNING";
            }

            // Threshold sesuai sensitivitas
            int minConfidence = switch (config.getSensitivity() == null ? "medium" : config.getSensitivity().toLowerCase()) {
                case "high" -> 50;
                case "low" -> 80;
                default -> 65;
            };
            if (inWatchWindow) {
                minConfidence = Math.max(40, minConfidence - 10);
            }

            if (!flagged || confidence < minConfidence) {
                return new CheckResult(true, false, false, null, null);
            }

            String category = verdictJson.path("category").asText("general").toLowerCase().trim();
            String summary = truncate(verdictJson.path("summary").asText("Detected potentially sensitive conversation."), 500);
            ConversationMessage lastMsg = messages.get(messages.size() - 1);
            String rawTargetUserId = verdictJson.path("targetUserId").asText("").trim();
            final String targetUserId = rawTargetUserId.isBlank() ? lastMsg.userId() : rawTargetUserId;

            String targetUsername = messages.stream()
                    .filter(m -> m.userId().equals(targetUserId))
                    .map(ConversationMessage::username)
                    .findFirst()
                    .orElse(lastMsg.username());

            String rawOtherUserId = verdictJson.path("otherUserId").asText("").trim();
            final String otherUserId = rawOtherUserId.equals(targetUserId) ? "" : rawOtherUserId;
            String otherUsername = otherUserId.isBlank() ? null : messages.stream()
                    .filter(m -> m.userId().equals(otherUserId))
                    .map(ConversationMessage::username)
                    .findFirst()
                    .orElse(null);

            ModerationVerdict verdict = new ModerationVerdict(
                    true,
                    riskLevel,
                    category,
                    confidence,
                    summary,
                    targetUserId,
                    targetUsername,
                    otherUserId.isBlank() ? null : otherUserId,
                    otherUsername
            );
            return new CheckResult(true, false, false, verdict, null);
        } catch (Exception e) {
            log.warn("[AI_MOD] Failed to analyze conversation: {}", e.getMessage());
            return new CheckResult(false, false, false, null, e.getMessage());
        }
    }

    private String buildPrompt(AiModerationConfig config, List<ConversationMessage> messages, boolean inWatchWindow) {
        StringBuilder sb = new StringBuilder();
        sb.append("You are an AI safety assistant for a Discord moderation team.\n");
        sb.append("Analyze the recent conversation messages below and determine whether the conversation shows signs of heading toward sensitive/harmful behavior.\n");
        sb.append("Return ONLY valid JSON with these exact keys:\n");
        sb.append("{\n");
        sb.append("  \"flagged\": boolean,\n");
        sb.append("  \"riskLevel\": \"EARLY_WARNING\" or \"HIGH_RISK\",\n");
        sb.append("  \"category\": one of the monitored categories,\n");
        sb.append("  \"confidence\": integer 0-100,\n");
        sb.append("  \"summary\": concise 1-2 sentence explanation in Indonesian (why this was flagged, no explicit/graphic quotes),\n");
        sb.append("  \"targetUserId\": string (Discord userId of primary user exhibiting risk),\n");
        sb.append("  \"otherUserId\": string (optional Discord userId of the other participant, empty if none)\n");
        sb.append("}\n\n");

        sb.append("Monitored categories: ").append(nullSafe(config.getCategories(), "child_safety,harassment,self_harm,scam,toxic")).append("\n");
        sb.append("Sensitivity level: ").append(nullSafe(config.getSensitivity(), "medium")).append("\n");
        if (inWatchWindow) {
            sb.append("NOTE: A participant in this conversation recently triggered an early warning that was previously dismissed by a moderator. Pay closer attention to whether the conversation is escalating.\n");
        }

        if (hasText(config.getGuidelines())) {
            sb.append("\nAdmin policy & initial guidelines:\n").append(truncate(config.getGuidelines(), 2000)).append("\n");
        }
        if (hasText(config.getSafeExamples())) {
            sb.append("\nSafe examples (do NOT flag harmless context like these):\n").append(truncate(config.getSafeExamples(), 1000)).append("\n");
        }
        if (hasText(config.getSuspiciousExamples())) {
            sb.append("\nSuspicious examples (flag patterns like these):\n").append(truncate(config.getSuspiciousExamples(), 1000)).append("\n");
        }
        if (hasText(config.getWatchedKeywords())) {
            sb.append("\nLocal keywords/slang to pay extra attention to: ").append(truncate(config.getWatchedKeywords(), 500)).append("\n");
        }

        sb.append("\nGuidelines for riskLevel:\n");
        sb.append("- Use EARLY_WARNING when conversation hints at or drifts toward sensitive topics (ambiguous grooming signals, boundary pushing, escalating hostility).\n");
        sb.append("- Use HIGH_RISK when there is clear, explicit, or strong evidence of harm, grooming/child exploitation, self-harm encouragement, or dangerous scams.\n");
        sb.append("- Do NOT flag harmless jokes, news discussions, or clearly benign chats.\n\n");

        sb.append("Conversation transcript (oldest to newest):\n");
        for (ConversationMessage m : messages) {
            sb.append("[userId=").append(m.userId())
                    .append(" name=").append(truncate(nullSafe(m.username(), "User"), 40))
                    .append("]: ").append(truncate(nullSafe(m.content(), ""), 500)).append("\n");
        }
        return sb.toString();
    }

    private JsonNode parseJsonSafely(String raw) {
        try {
            String trimmed = raw.trim();
            if (trimmed.startsWith("```")) {
                int firstNewline = trimmed.indexOf('\n');
                if (firstNewline > 0) trimmed = trimmed.substring(firstNewline + 1);
                int lastFence = trimmed.lastIndexOf("```");
                if (lastFence > 0) trimmed = trimmed.substring(0, lastFence);
                trimmed = trimmed.trim();
            }
            return objectMapper.readTree(trimmed);
        } catch (Exception e) {
            return null;
        }
    }

    private static boolean hasText(String s) {
        return s != null && !s.isBlank();
    }

    private static String nullSafe(String s, String fallback) {
        return (s == null || s.isBlank()) ? fallback : s.trim();
    }

    private static String truncate(String s, int max) {
        if (s == null) return "";
        return s.length() <= max ? s : s.substring(0, max);
    }

    private static int clamp(int value, int min, int max) {
        return Math.max(min, Math.min(max, value));
    }
}
