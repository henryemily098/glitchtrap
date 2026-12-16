package org.glitchtrap.controller;

import org.glitchtrap.dto.ArticleDto;
import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.service.ArticleService;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

/**
 * Halaman /articles & /articles/[id] PUBLIK - bisa diakses siapapun tanpa
 * login (mounted di bawah api/v1/public, sudah permitAll di SecurityConfig -
 * pola yang sama kayak PublicLevelingController). Read-only total, tidak ada
 * create/update/delete di sini sama sekali (itu semua di ArticleController,
 * yang wajib login + role admin).
 */
@RestController
@RequestMapping("api/v1/public/articles")
public class PublicArticleController {

    private final ArticleService articleService;

    public PublicArticleController(ArticleService articleService) {
        this.articleService = articleService;
    }

    @GetMapping
    public ResponseEntity<?> list(@RequestParam(required = false) String category,
                                   @RequestParam(required = false) String search,
                                   @RequestParam(defaultValue = "0") int page,
                                   @RequestParam(defaultValue = "12") int size) {
        Page<ArticleDto> result = articleService.search(category, search, page, size);
        return ResponseEntity.ok(result);
    }

    @GetMapping("{id}")
    public ResponseEntity<?> getOne(@PathVariable("id") String id) {
        UUID uuid;
        try {
            uuid = UUID.fromString(id);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new FailureResponse(HttpStatus.NOT_FOUND, "Artikel tidak ditemukan."));
        }

        ArticleDto article = articleService.getById(uuid);
        if (article == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new FailureResponse(HttpStatus.NOT_FOUND, "Artikel tidak ditemukan."));
        }
        return ResponseEntity.ok(article);
    }
}
