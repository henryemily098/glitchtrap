package org.glitchtrap.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.service.DiscordService;
import org.glitchtrap.service.MusicService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Halaman player & queue PUBLIK (/player/:id di frontend).
 * Path /api/v1/public/** sudah di-permitAll di SecurityConfig.
 * Hanya mengembalikan info guild publik (nama & icon) serta state playback
 * terakhir dari Redis — tidak ada konfigurasi internal atau kontrol tulis.
 */
@RestController
@RequestMapping("api/v1/public/music")
public class PublicMusicController {

    private final DiscordService discordService;
    private final MusicService musicService;
    private final ObjectMapper objectMapper;

    public PublicMusicController(DiscordService discordService,
                                 MusicService musicService,
                                 ObjectMapper objectMapper) {
        this.discordService = discordService;
        this.musicService = musicService;
        this.objectMapper = objectMapper;
    }

    @SuppressWarnings("unchecked")
    @GetMapping("{id}")
    public ResponseEntity<?> getPublicPlayer(@PathVariable("id") String guildId) {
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

        Map<String, Object> playerState = defaultPlayerState();
        String rawState = musicService.getLastKnownState(guildId);
        if (rawState != null && !rawState.isBlank()) {
            try {
                Map<String, Object> parsed = objectMapper.readValue(rawState, Map.class);
                if (parsed != null) {
                    playerState.put("isPlaying", Boolean.TRUE.equals(parsed.get("isPlaying")));
                    playerState.put("currentTrack", parsed.get("currentTrack"));
                    playerState.put("activeDj", parsed.get("activeDj"));
                    playerState.put("voiceChannel", parsed.get("voiceChannel"));
                    if (parsed.get("volume") instanceof Number num) {
                        playerState.put("volume", num.intValue());
                    }
                    Object loopObj = parsed.get("loopMode");
                    if (loopObj instanceof String loopStr &&
                            (loopStr.equals("off") || loopStr.equals("queue") || loopStr.equals("track"))) {
                        playerState.put("loopMode", loopStr);
                    }
                    if (parsed.get("filter") instanceof String filterStr && !filterStr.isBlank()) {
                        playerState.put("filter", filterStr);
                    }
                    if (parsed.get("playbackRate") instanceof Number rateNum) {
                        playerState.put("playbackRate", rateNum.doubleValue());
                    }
                    if (parsed.get("queue") != null) {
                        playerState.put("queue", parsed.get("queue"));
                    }
                    if (parsed.get("updatedAt") instanceof Number updated) {
                        playerState.put("updatedAt", updated.longValue());
                    }
                }
            } catch (Exception ignored) {
                // Gunakan default idle state bila cache Redis rusak/tidak valid
            }
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("guildId", guildId);
        response.put("guildName", guildName);
        response.put("guildIcon", guildIcon);
        response.put("player", playerState);

        return ResponseEntity.ok(response);
    }

    private Map<String, Object> defaultPlayerState() {
        Map<String, Object> state = new LinkedHashMap<>();
        state.put("isPlaying", false);
        state.put("currentTrack", null);
        state.put("activeDj", null);
        state.put("voiceChannel", null);
        state.put("volume", 100);
        state.put("loopMode", "off");
        state.put("queue", Collections.emptyList());
        state.put("updatedAt", System.currentTimeMillis());
        return state;
    }
}
