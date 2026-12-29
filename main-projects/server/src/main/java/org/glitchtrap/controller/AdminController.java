package org.glitchtrap.controller;

import org.glitchtrap.dto.AdminStaffDto;
import org.glitchtrap.dto.AdminStatsDto;
import org.glitchtrap.dto.AssignStaffRequest;
import org.glitchtrap.model.AdminStaff;
import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.repository.AdminStaffRepository;
import org.glitchtrap.repository.ArticleRepository;
import org.glitchtrap.security.DiscordAuthenticationToken;
import org.glitchtrap.service.AdminAccessService;
import org.glitchtrap.service.BotHeartbeatService;
import org.glitchtrap.service.DiscordService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Endpoint pendukung halaman /admin (dashboard utama) - stats (server/user/
 * bot status/artikel) & staff/role management. SEMUA endpoint di sini wajib
 * login + role admin dashboard (owner atau row di admin_staff) - dicek
 * ULANG di backend (bukan cuma dipercaya dari UI), sama seperti
 * ArticleController.
 */
@RestController
@RequestMapping("api/v1/admin")
public class AdminController {

    private final AdminAccessService adminAccessService;
    private final AdminStaffRepository adminStaffRepository;
    private final ArticleRepository articleRepository;
    private final DiscordService discordService;
    private final BotHeartbeatService botHeartbeatService;

    public AdminController(AdminAccessService adminAccessService,
                            AdminStaffRepository adminStaffRepository,
                            ArticleRepository articleRepository,
                            DiscordService discordService,
                            BotHeartbeatService botHeartbeatService) {
        this.adminAccessService = adminAccessService;
        this.adminStaffRepository = adminStaffRepository;
        this.articleRepository = articleRepository;
        this.discordService = discordService;
        this.botHeartbeatService = botHeartbeatService;
    }

    @GetMapping("stats")
    public ResponseEntity<?> stats(Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!adminAccessService.hasAdminAccess(auth.getDiscordUserId())) return forbidden();

        List<Map<String, Object>> guilds = discordService.getBotGuilds();
        long totalUsers = 0;
        for (Map<String, Object> guild : guilds) {
            Object count = guild.get("approximate_member_count");
            if (count instanceof Number number) totalUsers += number.longValue();
        }

        BotHeartbeatService.BotStatus botStatus = botHeartbeatService.getStatus();

        AdminStatsDto response = new AdminStatsDto(
                guilds.size(),
                totalUsers,
                botStatus.online(),
                botStatus.averagePingMs(),
                articleRepository.count()
        );
        return ResponseEntity.ok(response);
    }

    @GetMapping("staff")
    public ResponseEntity<?> listStaff(Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        String role = adminAccessService.resolveRole(auth.getDiscordUserId());
        if (role == null) return forbidden();

        List<AdminStaffDto> staff = adminStaffRepository.findAllByOrderByAssignedAtAsc().stream()
                .map(AdminStaffDto::from)
                .collect(Collectors.toList());

        // Owner nggak punya row di admin_staff (bukan konsep yang bisa
        // di-assign/dicabut) - disisipin manual di posisi pertama biar tetap
        // kelihatan di "Assigned Staff List", SIAPA PUN yang liat (bukan
        // cuma pas owner sendiri yang login) - sama kayak INITIAL_STAFF mock
        // dulu yang selalu nyertain owner row nggak peduli siapa yang liat.
        // Kalau yang liat KEBETULAN owner-nya sendiri, kita punya akses ke
        // access token sesi dia yang masih valid - ambil username/avatar
        // live-nya. Kalau yang liat itu admin lain, backend nggak punya
        // token buat resolve identitas owner, jadi label generik "Owner".
        String ownerUsername = "Owner";
        String ownerAvatar = null;
        if ("owner".equals(role)) {
            Map<String, Object> ownerProfile = discordService.getUser(auth.getDiscordUserId(), auth.getDiscordAccessToken());
            if (ownerProfile != null) {
                ownerUsername = String.valueOf(ownerProfile.getOrDefault("username", ownerUsername));
                Object avatarHash = ownerProfile.get("avatar");
                if (avatarHash != null) {
                    ownerAvatar = "https://cdn.discordapp.com/avatars/" + auth.getDiscordUserId() + "/" + avatarHash + ".png";
                }
            }
        }
        AdminStaffDto ownerEntry = new AdminStaffDto(adminAccessService.getOwnerId(), ownerUsername, ownerAvatar, "owner", null);
        List<AdminStaffDto> withOwner = new ArrayList<>();
        withOwner.add(ownerEntry);
        withOwner.addAll(staff);
        return ResponseEntity.ok(withOwner);
    }

    @PostMapping("staff")
    public ResponseEntity<?> assignStaff(Authentication authentication, @RequestBody AssignStaffRequest body) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        String actorRole = adminAccessService.resolveRole(auth.getDiscordUserId());
        if (actorRole == null || !adminAccessService.canManageStaff(actorRole)) return forbidden();

        if (body == null || body.discordId() == null || body.discordId().isBlank() || body.username() == null || body.username().isBlank()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new FailureResponse(HttpStatus.BAD_REQUEST, "Discord ID dan username wajib diisi."));
        }
        if (!adminAccessService.canPromoteToRole(actorRole, body.role())) {
            return forbidden();
        }
        if (adminAccessService.isOwner(body.discordId().trim())) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new FailureResponse(HttpStatus.BAD_REQUEST, "Akses Owner tingkat tertinggi tidak dapat diubah."));
        }

        // Admin tidak boleh mengubah (mis. menurunkan) role sesama admin.
        AdminStaff existing = adminStaffRepository.findById(body.discordId().trim()).orElse(null);
        if (existing != null && !adminAccessService.canRevoke(actorRole, existing.getRole())) {
            return forbidden();
        }

        String avatar = (body.avatar() == null || body.avatar().isBlank())
                ? "https://api.dicebear.com/7.x/bottts/svg?seed=" + body.username()
                : body.avatar();

        AdminStaff staff = new AdminStaff(body.discordId().trim(), body.username().trim(), avatar, body.role(), auth.getDiscordUserId());
        adminStaffRepository.save(staff);
        return ResponseEntity.status(HttpStatus.CREATED).body(AdminStaffDto.from(staff));
    }

    @DeleteMapping("staff/{discordId}")
    public ResponseEntity<?> revokeStaff(Authentication authentication, @PathVariable("discordId") String discordId) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        String actorRole = adminAccessService.resolveRole(auth.getDiscordUserId());
        if (actorRole == null || !adminAccessService.canManageStaff(actorRole)) return forbidden();

        AdminStaff target = adminStaffRepository.findById(discordId).orElse(null);
        if (target == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new FailureResponse(HttpStatus.NOT_FOUND, "Staff tidak ditemukan."));
        }
        if (!adminAccessService.canRevoke(actorRole, target.getRole())) {
            return forbidden();
        }

        adminStaffRepository.deleteById(discordId);
        return ResponseEntity.noContent().build();
    }

    private ResponseEntity<?> forbidden() {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
    }
}
