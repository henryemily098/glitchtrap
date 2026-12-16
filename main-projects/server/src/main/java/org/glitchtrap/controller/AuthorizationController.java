package org.glitchtrap.controller;

import org.glitchtrap.model.AuthResponse;
import org.glitchtrap.service.DiscordService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("api/v1/auth")
public class AuthorizationController {

    private final DiscordService discordService;

    public AuthorizationController(DiscordService discordService) {
        this.discordService = discordService;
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
