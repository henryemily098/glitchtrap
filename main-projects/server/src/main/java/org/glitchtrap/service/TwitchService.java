package org.glitchtrap.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Client Twitch Helix API. Twitch TIDAK punya RSS gratis buat status live
 * (beda dari YouTube), jadi wajib pakai Helix resmi - butuh App Access Token
 * (client-credentials flow) yang di-cache di memory & di-refresh otomatis
 * kalau kedaluwarsa/kosong.
 *
 * Batch users/streams sengaja dipisah jadi method tersendiri (bukan 1
 * request per channel) - Helix mendukung sampai 100 login/user_id dalam 1
 * request, dipakai NotificationCheckScheduler buat ngecek banyak feed Twitch
 * sekaligus dalam 1-2 request saja per siklus, bukan N request.
 */
@Service
public class TwitchService {

    private static final Logger log = LoggerFactory.getLogger(TwitchService.class);
    private static final Duration CALL_TIMEOUT = Duration.ofSeconds(10);
    private static final Pattern USERNAME_PATTERN = Pattern.compile("^[a-zA-Z0-9_]{2,25}$");
    private static final int MAX_BATCH = 100;

    private final WebClient twitchWebClient;
    private final WebClient twitchAuthWebClient;

    @Value("${twitch.client_id}")
    private String clientId;

    @Value("${twitch.client_secret}")
    private String clientSecret;

    private volatile String cachedAccessToken;
    private volatile Instant tokenExpiresAt = Instant.EPOCH;

    public TwitchService(WebClient twitchWebClient, WebClient twitchAuthWebClient) {
        this.twitchWebClient = twitchWebClient;
        this.twitchAuthWebClient = twitchAuthWebClient;
    }

    public record ChannelInfo(String userId, String login, String displayName, String url) {}
    public record TwitchStream(String streamId, String userId, String title, Instant startedAt) {}

    /** Ekstrak username dari input mentah (bisa polos atau URL twitch.tv/username). */
    public Optional<String> extractLogin(String rawInput) {
        if (rawInput == null || rawInput.isBlank()) return Optional.empty();
        String trimmed = rawInput.trim();

        String candidate = trimmed;
        int idx = trimmed.toLowerCase().indexOf("twitch.tv/");
        if (idx >= 0) {
            candidate = trimmed.substring(idx + "twitch.tv/".length());
            int slashIdx = candidate.indexOf('/');
            if (slashIdx >= 0) candidate = candidate.substring(0, slashIdx);
            int queryIdx = candidate.indexOf('?');
            if (queryIdx >= 0) candidate = candidate.substring(0, queryIdx);
        }

        candidate = candidate.toLowerCase();
        return USERNAME_PATTERN.matcher(candidate).matches() ? Optional.of(candidate) : Optional.empty();
    }

    /** Validasi + ambil info channel - dipakai saat user nambah feed baru dari dashboard. */
    public Optional<ChannelInfo> resolveChannel(String rawInput) {
        Optional<String> login = extractLogin(rawInput);
        if (login.isEmpty()) return Optional.empty();

        Map<String, Map<String, Object>> users = batchGetUsersByLogin(List.of(login.get()));
        Map<String, Object> user = users.get(login.get());
        if (user == null) return Optional.empty();

        String userId = String.valueOf(user.get("id"));
        String displayName = String.valueOf(user.get("display_name"));
        return Optional.of(new ChannelInfo(userId, login.get(), displayName, "https://twitch.tv/" + login.get()));
    }

    /**
     * Ambil data user buat banyak login sekaligus (existence check + refresh
     * nama tampilan). Key hasil map = login (lowercase), value = raw JSON
     * object dari Twitch (berisi id, login, display_name, dll).
     */
    public Map<String, Map<String, Object>> batchGetUsersByLogin(List<String> logins) {
        Map<String, Map<String, Object>> result = new HashMap<>();
        if (logins == null || logins.isEmpty()) return result;

        String token = getAccessToken();
        if (token == null) return result;

        for (List<String> chunk : chunk(logins, MAX_BATCH)) {
            try {
                Map<String, Object> response = twitchWebClient.get()
                        .uri(uriBuilder -> {
                            var builder = uriBuilder.path("/users");
                            chunk.forEach(login -> builder.queryParam("login", login));
                            return builder.build();
                        })
                        .header("Client-Id", clientId)
                        .header("Authorization", "Bearer " + token)
                        .retrieve()
                        .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                        .block(CALL_TIMEOUT);

                extractDataList(response).forEach(user -> {
                    String login = String.valueOf(user.get("login")).toLowerCase();
                    result.put(login, user);
                });
            } catch (Exception e) {
                log.warn("Gagal mengambil batch user Twitch: {}", e.getMessage());
            }
        }
        return result;
    }

    /** Ambil status live buat banyak user_id sekaligus. Key hasil map = user_id, value = data stream mentah. */
    public Map<String, Map<String, Object>> batchGetStreamsByUserId(List<String> userIds) {
        Map<String, Map<String, Object>> result = new HashMap<>();
        if (userIds == null || userIds.isEmpty()) return result;

        String token = getAccessToken();
        if (token == null) return result;

        for (List<String> chunk : chunk(userIds, MAX_BATCH)) {
            try {
                Map<String, Object> response = twitchWebClient.get()
                        .uri(uriBuilder -> {
                            var builder = uriBuilder.path("/streams");
                            chunk.forEach(id -> builder.queryParam("user_id", id));
                            builder.queryParam("first", chunk.size());
                            return builder.build();
                        })
                        .header("Client-Id", clientId)
                        .header("Authorization", "Bearer " + token)
                        .retrieve()
                        .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                        .block(CALL_TIMEOUT);

                extractDataList(response).forEach(stream -> {
                    String userId = String.valueOf(stream.get("user_id"));
                    result.put(userId, stream);
                });
            } catch (Exception e) {
                log.warn("Gagal mengambil batch stream Twitch: {}", e.getMessage());
            }
        }
        return result;
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> extractDataList(Map<String, Object> response) {
        if (response == null) return List.of();
        Object data = response.get("data");
        if (!(data instanceof List<?> list)) return List.of();
        return list.stream().map(item -> (Map<String, Object>) item).collect(Collectors.toList());
    }

    /**
     * App Access Token (client-credentials) - dicache di memory, di-refresh
     * otomatis kalau belum ada/hampir kedaluwarsa (buffer 60 detik). Token
     * Twitch biasanya berlaku ~60 hari, jadi refresh ini jarang kejadian.
     */
    private synchronized String getAccessToken() {
        if (cachedAccessToken != null && Instant.now().isBefore(tokenExpiresAt.minusSeconds(60))) {
            return cachedAccessToken;
        }

        if (clientId == null || clientId.isBlank() || clientSecret == null || clientSecret.isBlank()) {
            log.warn("TWITCH_CLIENT_ID/TWITCH_CLIENT_SECRET belum diset - fitur notifikasi Twitch tidak akan berfungsi.");
            return null;
        }

        try {
            MultiValueMap<String, String> formData = new LinkedMultiValueMap<>();
            formData.add("client_id", clientId);
            formData.add("client_secret", clientSecret);
            formData.add("grant_type", "client_credentials");

            Map<String, Object> response = twitchAuthWebClient.post()
                    .uri("/oauth2/token")
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .bodyValue(formData)
                    .retrieve()
                    .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                    .block(CALL_TIMEOUT);

            if (response == null || response.get("access_token") == null) {
                log.error("Gagal mendapatkan Twitch App Access Token - response kosong.");
                return null;
            }

            cachedAccessToken = String.valueOf(response.get("access_token"));
            long expiresInSeconds = ((Number) response.getOrDefault("expires_in", 3600)).longValue();
            tokenExpiresAt = Instant.now().plusSeconds(expiresInSeconds);
            return cachedAccessToken;
        } catch (Exception e) {
            log.error("Gagal mendapatkan Twitch App Access Token", e);
            return null;
        }
    }

    private static List<List<String>> chunk(List<String> items, int size) {
        List<List<String>> chunks = new ArrayList<>();
        for (int i = 0; i < items.size(); i += size) {
            chunks.add(items.subList(i, Math.min(i + size, items.size())));
        }
        return chunks;
    }
}
