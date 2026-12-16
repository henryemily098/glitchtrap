package org.glitchtrap.repository;

import org.glitchtrap.model.Article;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.UUID;

public interface ArticleRepository extends JpaRepository<Article, UUID> {

    /**
     * Filter kategori (opsional - null = semua) DIGABUNG pencarian teks
     * (opsional - null/kosong = tidak difilter) di title/summary EN & ID
     * sekaligus, biar 1 query aja yang perlu dipakai controller buat semua
     * kombinasi filter halaman /articles publik (bukan bikin query terpisah
     * per kombinasi kemungkinan filter).
     */
    @Query("""
            SELECT a FROM Article a
            WHERE (:category IS NULL OR a.category = :category)
            AND (
                :search IS NULL OR :search = ''
                OR LOWER(a.titleEn) LIKE LOWER(CONCAT('%', :search, '%'))
                OR LOWER(a.titleId) LIKE LOWER(CONCAT('%', :search, '%'))
                OR LOWER(a.summaryEn) LIKE LOWER(CONCAT('%', :search, '%'))
                OR LOWER(a.summaryId) LIKE LOWER(CONCAT('%', :search, '%'))
            )
            ORDER BY a.publishedAt DESC
            """)
    Page<Article> search(@Param("category") String category, @Param("search") String search, Pageable pageable);

    long countByFeaturedTrue();
}
