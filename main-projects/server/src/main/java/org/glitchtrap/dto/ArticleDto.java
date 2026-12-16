package org.glitchtrap.dto;

import java.util.List;
import java.util.Map;

/**
 * Bentuk response-nya SENGAJA dibuat identik sama interface `Article` di
 * client/data/dummy_articles.ts (title/summary sebagai object {en, id},
 * author sebagai object nested, dst) - biar frontend TINGGAL GANTI sumber
 * data-nya (dari DUMMY_ARTICLES ke hasil fetch API ini), tanpa perlu ubah
 * struktur/mapping apa pun di komponen yang udah ada.
 */
public record ArticleDto(
        String id,
        LocalizedTextDto title,
        LocalizedTextDto summary,
        List<Map<String, Object>> contentBlocks,
        String category,
        AuthorDto author,
        String publishedAt,
        LocalizedTextDto readTime,
        String bannerImage,
        String versionBadge,
        boolean featured,
        List<String> tags
) {
    public record LocalizedTextDto(String en, String id) {}
    public record AuthorDto(String name, String avatar, String role) {}
}
