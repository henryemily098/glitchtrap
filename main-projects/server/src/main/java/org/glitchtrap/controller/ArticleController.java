package org.glitchtrap.controller;

import org.glitchtrap.dto.ArticleDto;
import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.security.DiscordAuthenticationToken;
import org.glitchtrap.service.AdminAccessService;
import org.glitchtrap.service.ArticleService;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartHttpServletRequest;

import java.util.Set;
import java.util.UUID;

/**
 * CRUD Article buat /admin/articles (list, create, edit, delete) - BEDA dari
 * PublicArticleController (read-only, permitAll, buat halaman publik
 * /articles). Semua endpoint di sini WAJIB login (lewat JwtAuthenticationFilter
 * biasa, /api/v1/admin/** TIDAK di-permitAll di SecurityConfig) DAN role-nya
 * di-enforce ULANG di sini (bukan cuma dipercaya dari UI frontend) - siapa
 * pun bisa saja manggil endpoint ini langsung tanpa lewat dashboard.
 * <p>
 * Role yang boleh CREATE/UPDATE: owner, admin, content_writer.
 * Role yang boleh DELETE: owner, admin SAJA (content_writer TIDAK BOLEH
 * hapus - sama persis pembatasan tombol Delete di quick list admin/Component.tsx).
 */
@RestController
@RequestMapping("api/v1/admin/articles")
public class ArticleController {

    private static final Set<String> CAN_WRITE = Set.of("owner", "admin", "content_writer");
    private static final Set<String> CAN_DELETE = Set.of("owner", "admin");

    private final ArticleService articleService;
    private final AdminAccessService adminAccessService;

    public ArticleController(ArticleService articleService, AdminAccessService adminAccessService) {
        this.articleService = articleService;
        this.adminAccessService = adminAccessService;
    }

    @GetMapping
    public ResponseEntity<?> list(Authentication authentication,
                                   @RequestParam(required = false) String category,
                                   @RequestParam(required = false) String search,
                                   @RequestParam(defaultValue = "0") int page,
                                   @RequestParam(defaultValue = "20") int size) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!adminAccessService.hasAdminAccess(auth.getDiscordUserId())) {
            return forbidden();
        }
        Page<ArticleDto> result = articleService.search(category, search, page, size);
        return ResponseEntity.ok(result);
    }

    @GetMapping("{id}")
    public ResponseEntity<?> getOne(Authentication authentication, @PathVariable("id") String id) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!adminAccessService.hasAdminAccess(auth.getDiscordUserId())) {
            return forbidden();
        }

        ArticleDto article = fetchById(id);
        if (article == null) return notFound();
        return ResponseEntity.ok(article);
    }

    @PostMapping(consumes = "multipart/form-data")
    public ResponseEntity<?> create(Authentication authentication, MultipartHttpServletRequest request) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        String role = adminAccessService.resolveRole(auth.getDiscordUserId());
        if (role == null || !CAN_WRITE.contains(role)) return forbidden();

        try {
            UUID id = articleService.create(request, auth.getDiscordUserId());
            return ResponseEntity.status(HttpStatus.CREATED).body(articleService.getById(id));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        }
    }

    @PostMapping(value = "{id}", consumes = "multipart/form-data")
    public ResponseEntity<?> update(Authentication authentication, @PathVariable("id") String id, MultipartHttpServletRequest request) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        String role = adminAccessService.resolveRole(auth.getDiscordUserId());
        if (role == null || !CAN_WRITE.contains(role)) return forbidden();

        UUID uuid = parseId(id);
        if (uuid == null) return notFound();

        try {
            boolean updated = articleService.update(uuid, request);
            if (!updated) return notFound();
            return ResponseEntity.ok(articleService.getById(uuid));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        }
    }

    @DeleteMapping("{id}")
    public ResponseEntity<?> delete(Authentication authentication, @PathVariable("id") String id) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        String role = adminAccessService.resolveRole(auth.getDiscordUserId());
        if (role == null || !CAN_DELETE.contains(role)) return forbidden();

        UUID uuid = parseId(id);
        if (uuid == null) return notFound();

        boolean deleted = articleService.delete(uuid);
        if (!deleted) return notFound();
        return ResponseEntity.noContent().build();
    }

    private ArticleDto fetchById(String id) {
        UUID uuid = parseId(id);
        return uuid != null ? articleService.getById(uuid) : null;
    }

    private UUID parseId(String id) {
        try {
            return UUID.fromString(id);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private ResponseEntity<?> forbidden() {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
    }

    private ResponseEntity<?> notFound() {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new FailureResponse(HttpStatus.NOT_FOUND, "Artikel tidak ditemukan."));
    }
}
