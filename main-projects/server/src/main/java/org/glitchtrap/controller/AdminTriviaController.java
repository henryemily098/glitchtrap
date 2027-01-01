package org.glitchtrap.controller;

import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.security.DiscordAuthenticationToken;
import org.glitchtrap.service.AdminAccessService;
import org.glitchtrap.service.TriviaService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("api/v1/admin/trivia")
public class AdminTriviaController {

    private final AdminAccessService adminAccessService;
    private final TriviaService triviaService;

    public AdminTriviaController(AdminAccessService adminAccessService, TriviaService triviaService) {
        this.adminAccessService = adminAccessService;
        this.triviaService = triviaService;
    }

    private ResponseEntity<FailureResponse> forbidden() {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(new FailureResponse(HttpStatus.FORBIDDEN, "Admin access required."));
    }

    @GetMapping
    public ResponseEntity<?> list(@RequestParam(required = false) String status, Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!adminAccessService.hasAdminAccess(auth.getDiscordUserId())) return forbidden();
        return ResponseEntity.ok(Map.of(
                "questions", triviaService.listAdminQuestions(status),
                "stats", triviaService.getStats()
        ));
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Map<String, Object> body, Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!adminAccessService.hasAdminAccess(auth.getDiscordUserId())) return forbidden();
        String adminName = body.get("reviewedByName") != null ? body.get("reviewedByName").toString() : "Admin";
        try {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(triviaService.createAdminQuestion(body, auth.getDiscordUserId(), adminName));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        }
    }

    @PutMapping("{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Map<String, Object> body, Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!adminAccessService.hasAdminAccess(auth.getDiscordUserId())) return forbidden();
        try {
            return ResponseEntity.ok(triviaService.updateAdminQuestion(id, body));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        }
    }

    @PostMapping("{id}/approve")
    public ResponseEntity<?> approve(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body, Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!adminAccessService.hasAdminAccess(auth.getDiscordUserId())) return forbidden();
        String adminName = body != null && body.get("reviewedByName") != null ? body.get("reviewedByName").toString() : "Admin";
        try {
            return ResponseEntity.ok(triviaService.reviewQuestion(id, "APPROVED", auth.getDiscordUserId(), adminName));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        }
    }

    @PostMapping("{id}/reject")
    public ResponseEntity<?> reject(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body, Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!adminAccessService.hasAdminAccess(auth.getDiscordUserId())) return forbidden();
        String adminName = body != null && body.get("reviewedByName") != null ? body.get("reviewedByName").toString() : "Admin";
        try {
            return ResponseEntity.ok(triviaService.reviewQuestion(id, "REJECTED", auth.getDiscordUserId(), adminName));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        }
    }

    @DeleteMapping("{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!adminAccessService.hasAdminAccess(auth.getDiscordUserId())) return forbidden();
        try {
            triviaService.deleteQuestion(id);
            return ResponseEntity.ok(Map.of("deleted", true));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        }
    }
}
