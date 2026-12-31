package org.glitchtrap.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.glitchtrap.dto.AutoRoleUpdateRequest;
import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.model.WelcomeConfig;
import org.glitchtrap.security.DiscordAuthenticationToken;
import org.glitchtrap.service.DiscordService;
import org.glitchtrap.service.MinioService;
import org.glitchtrap.service.WelcomeService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.multipart.MultipartHttpServletRequest;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Endpoint dashboard buat Welcome & Goodbye. 3 endpoint save TERPISAH
 * (welcome/goodbye/autorole) karena 3 tab-nya di frontend memang save
 * independen - masing-masing cuma MERGE key miliknya sendiri lewat
 * WelcomeService.mergeSettings(), nggak nimpa punya tab lain.
 */
@RestController
@RequestMapping("api/v1/welcome")
public class WelcomeController {

    /**
     * file field (di FormData) -> settings key tujuan. Dulu Welcome pakai
     * nama field FILE yang beda dari nama field TEKS-nya (mis. "cardBg" vs
     * "welcomeCardBg"), tapi frontend-nya sekarang SUDAH diubah biar
     * konsisten sama pola Goodbye - dua-duanya pakai nama field yang SAMA
     * PERSIS buat bagian teks (blob: URL preview) maupun bagian file
     * (File object asli), lihat MediaInput di welcome/Component.tsx
     * (fieldKey="welcomeCardBg" dst) - makanya mapping di sini juga identity
     * sekarang, SAMA kayak GOODBYE_UPLOAD_TARGETS di bawah.
     * <p>
     * PENTING: kalau mapping di sini nggak sinkron sama fieldKey yang
     * dikirim frontend, request.getFile(entry.getKey()) di applyUploads()
     * bakal selalu return null (nggak ketemu file part-nya) - akibatnya
     * value TEKS aslinya (blob: URL lokal browser) yang malah ke-save ke
     * database, BUKAN object key hasil upload MinIO. Ini persis bug yang
     * sempat kejadian pas Welcome dulu masih pakai short-key ("cardBg") tapi
     * frontend-nya sudah kadung pindah ke long-key ("welcomeCardBg").
     */
    private static final Map<String, String> WELCOME_UPLOAD_TARGETS = Map.of(
            "welcomeCardBg", "welcomeCardBg",
            "welcomeEmbedAuthorIcon", "welcomeEmbedAuthorIcon",
            "welcomeEmbedThumbnail", "welcomeEmbedThumbnail",
            "welcomeEmbedImage", "welcomeEmbedImage",
            "welcomeEmbedFooterIcon", "welcomeEmbedFooterIcon"
    );

    private static final Map<String, String> GOODBYE_UPLOAD_TARGETS = Map.of(
            "goodbyeCardBg", "goodbyeCardBg",
            "goodbyeEmbedAuthorIcon", "goodbyeEmbedAuthorIcon",
            "goodbyeEmbedThumbnail", "goodbyeEmbedThumbnail",
            "goodbyeEmbedImage", "goodbyeEmbedImage",
            "goodbyeEmbedFooterIcon", "goodbyeEmbedFooterIcon"
    );

    private final DiscordService discordService;
    private final WelcomeService welcomeService;
    private final MinioService minioService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public WelcomeController(DiscordService discordService, WelcomeService welcomeService, MinioService minioService) {
        this.discordService = discordService;
        this.welcomeService = welcomeService;
        this.minioService = minioService;
    }

    private boolean notEligible(DiscordAuthenticationToken auth, String guildId) {
        return !discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken());
    }

    @GetMapping("{id}")
    public ResponseEntity<?> getConfig(@PathVariable("id") String guildId, Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (notEligible(auth, guildId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }
        return ResponseEntity.ok(welcomeService.getSettingsForDashboard(guildId));
    }

    @PostMapping(value = "{id}/welcome", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> saveWelcomeTab(@PathVariable("id") String guildId, Authentication authentication, MultipartHttpServletRequest request) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (notEligible(auth, guildId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        try {
            Map<String, Object> updates = collectTextFields(request, "welcome", guildId, WELCOME_UPLOAD_TARGETS.keySet());
            Map<String, Object> currentSettings = welcomeService.getRawSettings(guildId);
            List<String> staleObjectKeys = applyUploads(request, updates, WELCOME_UPLOAD_TARGETS, "welcome", guildId, currentSettings);
            parseFieldsJson(updates, "welcomeEmbedFields");
            parseBoolean(updates, "enableDM");
            parseBoolean(updates, "welcomeEnabled");

            welcomeService.mergeSettings(guildId, updates);
            // Hapus gambar LAMA dari MinIO cuma SETELAH settings baru sukses
            // ke-save - urutan ini sengaja, supaya kalau mergeSettings gagal
            // (exception di tengah), object lama TIDAK ikut kehapus padahal
            // DB masih nunjuk ke situ. Tanpa cleanup ini, tiap kali ganti
            // gambar, object lamanya jadi sampah yang numpuk selamanya di bucket.
            staleObjectKeys.forEach(minioService::deleteQuietly);
            return ResponseEntity.ok(welcomeService.getSettingsForDashboard(guildId));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        }
    }

    @PostMapping(value = "{id}/goodbye", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> saveGoodbyeTab(@PathVariable("id") String guildId, Authentication authentication, MultipartHttpServletRequest request) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (notEligible(auth, guildId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        try {
            Map<String, Object> updates = collectTextFields(request, "goodbye", guildId, GOODBYE_UPLOAD_TARGETS.keySet());
            Map<String, Object> currentSettings = welcomeService.getRawSettings(guildId);
            List<String> staleObjectKeys = applyUploads(request, updates, GOODBYE_UPLOAD_TARGETS, "goodbye", guildId, currentSettings);
            parseFieldsJson(updates, "goodbyeEmbedFields");
            parseBoolean(updates, "goodbyeEnabled");

            welcomeService.mergeSettings(guildId, updates);
            staleObjectKeys.forEach(minioService::deleteQuietly);
            return ResponseEntity.ok(welcomeService.getSettingsForDashboard(guildId));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        }
    }

    @PostMapping("{id}/autorole")
    public ResponseEntity<?> saveAutoRoles(@PathVariable("id") String guildId, Authentication authentication, @RequestBody AutoRoleUpdateRequest body) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (notEligible(auth, guildId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        Map<String, Object> updates = new HashMap<>();
        updates.put("autoRoles", body != null && body.autoRoles() != null
                ? body.autoRoles().stream().filter(id -> id != null && id.matches("\\d{15,25}")).distinct().limit(20).toList()
                : List.of());
        if (body != null && body.roleAssignEnabled() != null) {
            updates.put("roleAssignEnabled", body.roleAssignEnabled());
        }
        welcomeService.mergeSettings(guildId, updates);
        return ResponseEntity.noContent().build();
    }


    private static final List<String> TEXT_SUFFIXES = List.of(
            "ChannelId", "MessageType", "Content", "Enabled", "Text", "Subtext", "TextColor", "SubtextColor",
            "EmbedColor", "EmbedAuthorName", "EmbedAuthorUrl", "EmbedTitle", "EmbedDesc", "EmbedFooterText", "EmbedFields");

    /**
     * Hanya field yang dikenal yang boleh disimpan. Field gambar hanya menerima:
     * kosong, object key di folder server INI, atau URL http(s) eksternal.
     */
    private Map<String, Object> collectTextFields(MultipartHttpServletRequest request, String folder,
                                                  String guildId, Set<String> mediaKeys) {
        Map<String, Object> result = new HashMap<>();
        request.getParameterMap().forEach((key, values) -> {
            if (values == null || values.length == 0) return;
            String value = values[0];
            if (value.length() > 8000) throw new IllegalArgumentException("Field " + key + " terlalu panjang.");

            if (mediaKeys.contains(key)) {
                String objectKey = minioService.toObjectKey(value);
                if (value.isBlank()) result.put(key, "");
                else if (objectKey != null) {
                    // Object milik server lain diabaikan (nilai lama dipertahankan).
                    if (objectKey.startsWith(folder + "/" + guildId + "/")) result.put(key, objectKey);
                } else if (value.startsWith("http://") || value.startsWith("https://")) {
                    result.put(key, value);
                }
            } else if ((folder.equals("welcome") && key.equals("enableDM"))
                    || (key.startsWith(folder) && TEXT_SUFFIXES.contains(key.substring(folder.length())))) {
                result.put(key, value);
            }
        });
        return result;
    }

    private List<String> applyUploads(MultipartHttpServletRequest request, Map<String, Object> updates,
                                      Map<String, String> uploadTargets, String folder, String guildId,
                                      Map<String, Object> currentSettings) {
        List<String> staleObjectKeys = new ArrayList<>();
        for (Map.Entry<String, String> entry : uploadTargets.entrySet()) {
            String key = entry.getValue();
            String old = currentSettings.get(key) instanceof String value
                    ? minioService.toObjectKey(value) : null;
            boolean ownsOld = old != null && old.startsWith(folder + "/" + guildId + "/");

            MultipartFile file = request.getFile(entry.getKey());
            if (file != null && !file.isEmpty()) {
                String objectKey = minioService.upload(file, folder, guildId, key);
                updates.put(key, objectKey);
                // Hanya file milik server ini yang boleh dihapus.
                if (ownsOld) staleObjectKeys.add(old);
            } else if (ownsOld && updates.containsKey(key) && "".equals(updates.get(key))) {
                // User menghapus gambar yang sebelumnya tersimpan di MinIO.
                staleObjectKeys.add(old);
            }
        }
        return staleObjectKeys;
    }

    @SuppressWarnings("unchecked")
    private void parseFieldsJson(Map<String, Object> updates, String key) {
        Object raw = updates.get(key);
        if (raw instanceof String s && !s.isBlank()) {
            try {
                updates.put(key, objectMapper.readValue(s, List.class));
            } catch (Exception e) {
                updates.put(key, List.of());
            }
        }
    }

    private void parseBoolean(Map<String, Object> updates, String key) {
        Object raw = updates.get(key);
        if (raw instanceof String s) {
            updates.put(key, Boolean.parseBoolean(s));
        }
    }
}
