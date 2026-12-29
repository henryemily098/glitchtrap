package org.glitchtrap.controller;

import org.glitchtrap.model.AuthResponse;
import org.glitchtrap.security.DiscordAuthenticationToken;
import org.glitchtrap.service.DiscordService;
import org.glitchtrap.service.SessionService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("api/v1/auth")
public class AuthorizationController {

    private final DiscordService discordService;

    private final SessionService sessionService;

    public AuthorizationController(DiscordService discordService, SessionService sessionService) {
        this.discordService = discordService;
        this.sessionService = sessionService;
    }

    @PostMapping("logout")
    public ResponseEntity<Void> logout(Authentication authentication) {
        if (authentication instanceof DiscordAuthenticationToken auth) {
            sessionService.deleteSession(auth.getSessionId());
        }
        return ResponseEntity.noContent().build();
    }

    @GetMapping
    public ResponseEntity<String> login() {
        return ResponseEntity.status(HttpStatus.OK).body(discordService.createAuthorizeUrl(false, null));
    }

    @PostMapping("callback")
    public ResponseEntity<AuthResponse> loginCallback(@RequestBody Map<String, String> body) {
        // Exception (mis. kode tidak valid) sekarang ditangani terpusat oleh GlobalExceptionHandler,
        // bukan di-catch di sini lalu dikembalikan mentah-mentah sebagai body response.
        String code = body.get("code");
        AuthResponse authResponse = discordService.processDiscordAuthorization(code);
        return ResponseEntity.status(HttpStatus.OK).body(authResponse);
    }

    @GetMapping("invite")
    public ResponseEntity<String> invite() {
        return ResponseEntity.status(HttpStatus.OK).body(discordService.createAuthorizeUrl(true, null));
    }

    @GetMapping("invite/{id}")
    public ResponseEntity<String> inviteGuild(@PathVariable("id") String guildId) {
        return ResponseEntity.status(HttpStatus.OK).body(discordService.createAuthorizeUrl(true, guildId));
    }
}
