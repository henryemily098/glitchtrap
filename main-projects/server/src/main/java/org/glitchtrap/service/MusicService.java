package org.glitchtrap.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.glitchtrap.exception.DiscordApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.*;

@Service
public class MusicService {

    private static final Logger log = LoggerFactory.getLogger(MusicService.class);
    private static final Duration CALL_TIMEOUT = Duration.ofSeconds(8);

    /**
     * Whitelist aksi yang boleh dipicu dari dashboard. Validasi di sini
     * penting - jangan sampai payload sembarangan dari client langsung
     * diteruskan mentah-mentah ke bot lewat Redis (defense in depth,
     * meskipun bot juga akan validasi ulang saat eksekusi).
     */
    private static final Set<String> ALLOWED_ACTIONS = Set.of(
            "PAUSE", "RESUME", "SKIP", "STOP", "LEAVE",
            "SET_VOLUME", "SHUFFLE", "LOOP", "REMOVE_TRACK", "ADD_TRACK",
            "REORDER_TRACK", "SKIP_TO", "SET_FILTER"
    );

    private final WebClient lavalinkWebClient;
    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;

    public MusicService(WebClient lavalinkWebClient, StringRedisTemplate redisTemplate, ObjectMapper objectMapper) {
        this.lavalinkWebClient = lavalinkWebClient;
        this.redisTemplate = redisTemplate;
        this.objectMapper = objectMapper;
    }

    public boolean isAllowedAction(String action) {
        return action != null && ALLOWED_ACTIONS.contains(action.toUpperCase(Locale.ROOT));
    }

    /**
     * Publish command ke channel Redis "music:command:{guildId}". Setiap
     * proses shard bot subscribe ke pattern ini dan HANYA shard yang benar-
     * benar memegang guild tsb yang akan mengeksekusi - lihat
     * musicCommandListener.js di sisi bot untuk detail desainnya.
     */
    public void publishAction(String guildId, String action, Map<String, Object> payload, String actingUserId, String actingUsername) {
        Map<String, Object> enrichedPayload = payload != null ? new HashMap<>(payload) : new HashMap<>();
        enrichedPayload.put("requestedBy", Map.of("id", actingUserId, "username", actingUsername));

        Map<String, Object> body = Map.of(
                "action", action.toUpperCase(Locale.ROOT),
                "payload", enrichedPayload
        );

        try {
            String json = objectMapper.writeValueAsString(body);
            redisTemplate.convertAndSend("music:command:" + guildId, json);
        } catch (Exception e) {
            log.error("Gagal publish command musik {} ke guild {}", action, guildId, e);
            throw new DiscordApiException("Gagal mengirim perintah ke bot.");
        }
    }

    /** Baca snapshot state terakhir (di-cache oleh bot saat broadcast) - dipakai saat WebSocket baru handshake. */
    public String getLastKnownState(String guildId) {
        return redisTemplate.opsForValue().get("music:state:last:" + guildId);
    }

    /**
     * Search langsung ke node Lavalink/NodeLink via REST v4 loadtracks -
     * TIDAK lewat bot, karena search stateless (tidak butuh voice
     * connection), jadi lebih ringan & tidak menunggu shard mana pun.
     */
    public List<Map<String, Object>> search(String query) {
        // Sama seperti logic di command /play Discord: kalau user paste URL
        // langsung, jangan di-prefix "ytsearch:" - itu bikin Lavalink nyari
        // teks literal "ytsearch:https://..." alih-alih resolve URL-nya.
        if (query.matches("^(?i)https?://.*")) {
            if (!isPublicUrl(query)) return List.of();
            return toTracks(load(query));
        }
        // Kalau YouTube memblokir/gagal, coba SoundCloud.
        List<Map<String, Object>> results = toTracks(load("ytsearch:" + query));
        return results.isEmpty() ? toTracks(load("scsearch:" + query)) : results;
    }

    private Map<String, Object> load(String identifier) {
        try {
            return lavalinkWebClient.get()
                    .uri("/v4/loadtracks?identifier={identifier}", identifier)
                    .retrieve()
                    .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                    .block(CALL_TIMEOUT);
        } catch (Exception e) {
            log.error("Gagal memuat '{}' dari Lavalink", identifier, e);
            return null;
        }
    }

    /** Cegah Lavalink disuruh mengakses alamat jaringan internal (SSRF). */
    private boolean isPublicUrl(String url) {
        try {
            String host = java.net.URI.create(url).getHost();
            if (host == null || !host.contains(".") && !host.contains(":")) return false;
            for (java.net.InetAddress address : java.net.InetAddress.getAllByName(host)) {
                byte[] bytes = address.getAddress();
                boolean uniqueLocalV6 = bytes.length == 16 && (bytes[0] & 0xfe) == 0xfc;
                if (address.isAnyLocalAddress() || address.isLoopbackAddress() || address.isLinkLocalAddress()
                        || address.isSiteLocalAddress() || address.isMulticastAddress() || uniqueLocalV6) {
                    return false;
                }
            }
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> toTracks(Map<String, Object> response) {
        if (response == null) return List.of();

        String loadType = String.valueOf(response.get("loadType"));
        List<Map<String, Object>> rawTracks;

        if ("search".equals(loadType) || "track".equals(loadType)) {
            Object data = response.get("data");
            rawTracks = "track".equals(loadType)
                    ? List.of((Map<String, Object>) data)
                    : (List<Map<String, Object>>) data;
        } else if ("playlist".equals(loadType)) {
            // Playlist dari URL langsung - ambil daftar tracknya.
            Map<String, Object> data = (Map<String, Object>) response.get("data");
            rawTracks = (List<Map<String, Object>>) data.get("tracks");
        } else {
            return List.of();
        }

        List<Map<String, Object>> results = new ArrayList<>();
        for (Map<String, Object> raw : rawTracks) {
            Map<String, Object> info = (Map<String, Object>) raw.get("info");
            if (info == null) continue;

            Map<String, Object> track = new HashMap<>();
            track.put("id", raw.get("encoded"));
            track.put("title", info.get("title"));
            track.put("artist", info.get("author"));
            track.put("duration", info.get("length"));
            track.put("thumbnail", info.get("artworkUrl"));
            track.put("uri", info.get("uri"));
            results.add(track);
            if (results.size() >= 10) break;
        }
        return results;
    }
}
