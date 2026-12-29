package org.glitchtrap.controller;

import org.glitchtrap.dto.CreateSubscriptionRequest;
import org.glitchtrap.dto.SubscriptionDto;
import org.glitchtrap.dto.UpdateSubscriptionRequest;
import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.security.DiscordAuthenticationToken;
import org.glitchtrap.service.AdminAccessService;
import org.glitchtrap.service.SubscriptionService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Endpoint manajemen langganan (subscriptions) untuk dashboard Admin.
 * Khusus owner & admin (sama seperti manajemen staff/database).
 */
@RestController
@RequestMapping("api/v1/admin/subscriptions")
public class AdminSubscriptionController {

    private final AdminAccessService adminAccessService;
    private final SubscriptionService subscriptionService;

    public AdminSubscriptionController(AdminAccessService adminAccessService,
                                       SubscriptionService subscriptionService) {
        this.adminAccessService = adminAccessService;
        this.subscriptionService = subscriptionService;
    }

    @GetMapping
    public ResponseEntity<?> list(
            Authentication authentication,
            @RequestParam(name = "status", required = false) String status,
            @RequestParam(name = "targetType", required = false) String targetType,
            @RequestParam(name = "search", required = false) String search
    ) {
        if (!hasAccess(authentication)) return forbidden();
        List<SubscriptionDto> items = subscriptionService.listAll(status, targetType, search);
        return ResponseEntity.ok(items);
    }

    @GetMapping("summary")
    public ResponseEntity<?> summary(Authentication authentication) {
        if (!hasAccess(authentication)) return forbidden();
        Map<String, Long> data = subscriptionService.getSummary();
        return ResponseEntity.ok(data);
    }

    @PostMapping
    public ResponseEntity<?> create(Authentication authentication, @RequestBody CreateSubscriptionRequest body) {
        if (!hasAccess(authentication)) return forbidden();
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        try {
            SubscriptionDto created = subscriptionService.giveSubscription(body, auth.getDiscordUserId());
            return ResponseEntity.status(HttpStatus.CREATED).body(created);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        }
    }

    @PatchMapping("{id}")
    public ResponseEntity<?> update(
            Authentication authentication,
            @PathVariable("id") Long id,
            @RequestBody UpdateSubscriptionRequest body
    ) {
        if (!hasAccess(authentication)) return forbidden();
        try {
            Optional<SubscriptionDto> updated = subscriptionService.updateSubscription(id, body);
            if (updated.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(new FailureResponse(HttpStatus.NOT_FOUND, "Subscription tidak ditemukan."));
            }
            return ResponseEntity.ok(updated.get());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        }
    }

    @DeleteMapping("{id}")
    public ResponseEntity<?> delete(Authentication authentication, @PathVariable("id") Long id) {
        if (!hasAccess(authentication)) return forbidden();
        if (!subscriptionService.deleteSubscription(id)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new FailureResponse(HttpStatus.NOT_FOUND, "Subscription tidak ditemukan."));
        }
        return ResponseEntity.noContent().build();
    }

    private boolean hasAccess(Authentication authentication) {
        if (!(authentication instanceof DiscordAuthenticationToken auth)) return false;
        String role = adminAccessService.resolveRole(auth.getDiscordUserId());
        return role != null && adminAccessService.canManageStaff(role);
    }

    private ResponseEntity<?> forbidden() {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
    }
}
