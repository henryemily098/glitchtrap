package org.glitchtrap.controller;

import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.security.DiscordAuthenticationToken;
import org.glitchtrap.service.AdminAccessService;
import org.glitchtrap.service.DiscordService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("api/v1/user")
public class UserController {

    private final DiscordService discordService;
    private final AdminAccessService adminAccessService;

    public UserController(DiscordService discordService, AdminAccessService adminAccessService) {
        this.discordService = discordService;
        this.adminAccessService = adminAccessService;
    }

    @GetMapping
    public ResponseEntity<?> user(Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        Map<String, Object> user = discordService.getUser(auth.getDiscordUserId(), auth.getDiscordAccessToken());

        // Sisipin role Admin dashboard (owner/admin/developer/dst, atau null
        // kalau bukan staff sama sekali) - dipakai frontend admin/Component.tsx
        // buat nentuin hasAdminAccess. Ini SATU-SATUNYA tempat role ini
        // dikirim ke client; enforcement SEBENARNYA tetap terjadi di
        // masing-masing endpoint admin (lihat AdminController), field ini
        // cuma buat kontrol tampilan UI di frontend.
        if (user != null) {
            Map<String, Object> withRole = new HashMap<>(user);
            withRole.put("role", adminAccessService.resolveRole(auth.getDiscordUserId()));
            user = withRole;
        }

        return ResponseEntity.status(HttpStatus.OK).body(user);
    }

    /** Server yang dipakai bot DAN dikelola oleh user ini (bukan semua server bot). */
    @GetMapping("guilds-client")
    public ResponseEntity<?> guildsClient(Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        Set<String> managed = discordService.getUserGuilds(auth.getDiscordUserId(), auth.getDiscordAccessToken()).stream()
                .map(guild -> String.valueOf(guild.get("id")))
                .collect(Collectors.toSet());
        List<Map<String, Object>> guilds = discordService.getBotGuilds().stream()
                .filter(guild -> managed.contains(String.valueOf(guild.get("id"))))
                .toList();
        return ResponseEntity.status(HttpStatus.OK).body(guilds);
    }

    @GetMapping("guilds")
    public ResponseEntity<?> guilds(Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        List<Map<String, Object>> guilds = discordService.getUserGuilds(auth.getDiscordUserId(), auth.getDiscordAccessToken());
        return ResponseEntity.status(HttpStatus.OK).body(guilds);
    }

    @GetMapping("guilds/{id}")
    public ResponseEntity<?> guild(Authentication authentication, @PathVariable("id") String guildId) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;

        if (!discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        Map<String, Object> guild = discordService.getGuild(guildId);
        return ResponseEntity
                .status(guild == null ? HttpStatus.NOT_FOUND : HttpStatus.OK)
                .body(guild == null ? new FailureResponse(HttpStatus.NOT_FOUND, "Cannot found the server in your data!") : guild);
    }
}
