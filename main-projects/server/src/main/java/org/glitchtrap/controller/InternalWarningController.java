package org.glitchtrap.controller;

import org.glitchtrap.dto.WarningDto;
import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.model.Warning;
import org.glitchtrap.service.WarningService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Endpoint khusus dipanggil BOT DISCORD (bukan dashboard/browser), makanya
 * auth-nya beda dari controller lain: bot nggak punya JWT user (nggak pernah
 * login lewat OAuth Discord seperti pengguna dashboard), jadi dia autentikasi
 * pakai shared secret token di header X-Internal-Token, dicek manual di sini
 * (bukan lewat JwtAuthenticationFilter). Path ini di-permitAll di
 * SecurityConfig justru karena proteksinya penuh ada di method ini.
 */
@RestController
@RequestMapping("api/v1/internal/warnings")
public class InternalWarningController {

    private final WarningService warningService;
    private final String internalApiToken;

    public InternalWarningController(WarningService warningService,
                                     @Value("${internal.api.token}") String internalApiToken) {
        this.warningService = warningService;
        this.internalApiToken = internalApiToken;
    }

    private boolean isAuthorized(String token) {
        // Perbandingan waktu-konstan supaya token tidak bisa ditebak lewat timing.
        return token != null && !internalApiToken.isBlank() && java.security.MessageDigest.isEqual(
                token.getBytes(java.nio.charset.StandardCharsets.UTF_8),
                internalApiToken.getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }

    @GetMapping("{guildId}/{userId}")
    public ResponseEntity<?> getWarnings(@PathVariable String guildId, @PathVariable String userId,
                                         @RequestHeader(value = "X-Internal-Token", required = false) String token) {
        if (!isAuthorized(token)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new FailureResponse(HttpStatus.UNAUTHORIZED, "Invalid internal service token."));
        }

        List<WarningDto> warnings = warningService.getWarnings(guildId, userId).stream()
                .map(WarningDto::from)
                .collect(Collectors.toList());
        return ResponseEntity.ok(warnings);
    }

    @PostMapping("{guildId}/{userId}")
    public ResponseEntity<?> addWarning(@PathVariable String guildId, @PathVariable String userId,
                                        @RequestBody Map<String, String> body,
                                        @RequestHeader(value = "X-Internal-Token", required = false) String token) {
        if (!isAuthorized(token)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new FailureResponse(HttpStatus.UNAUTHORIZED, "Invalid internal service token."));
        }

        String moderatorId = body.get("moderatorId");
        String reason = body.get("reason");
        if (moderatorId == null || moderatorId.isBlank() || reason == null || reason.isBlank()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new FailureResponse(HttpStatus.BAD_REQUEST, "moderatorId dan reason wajib diisi."));
        }

        List<WarningDto> warnings = warningService.addWarning(guildId, userId, moderatorId, reason).stream()
                .map(WarningDto::from)
                .collect(Collectors.toList());
        return ResponseEntity.status(HttpStatus.CREATED).body(warnings);
    }

    @DeleteMapping("{guildId}/{userId}/{warningId}")
    public ResponseEntity<?> removeWarning(@PathVariable String guildId, @PathVariable String userId,
                                           @PathVariable Long warningId,
                                           @RequestHeader(value = "X-Internal-Token", required = false) String token) {
        if (!isAuthorized(token)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new FailureResponse(HttpStatus.UNAUTHORIZED, "Invalid internal service token."));
        }

        Warning removed = warningService.removeWarning(guildId, userId, warningId);
        if (removed == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new FailureResponse(HttpStatus.NOT_FOUND, "Warning tidak ditemukan."));
        }
        return ResponseEntity.ok(WarningDto.from(removed));
    }
}
