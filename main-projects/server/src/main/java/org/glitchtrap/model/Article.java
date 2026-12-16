package org.glitchtrap.model;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Artikel/patch notes - dipakai halaman publik /articles (list+detail) DAN
 * CRUD di /admin/articles. Strukturnya SENGAJA disamakan persis dengan
 * dummy data lama (client/data/dummy_articles.ts, file itu TETAP ada
 * sebagai referensi/contoh, cuma nggak dipakai lagi buat nyuplai data
 * beneran) - title/summary bilingual (en wajib, id opsional), contentBlocks
 * modular (array heading/paragraph/image), tags array.
 * <p>
 * bannerImage & tiap block bertipe "image" nyimpen NILAI APA ADANYA - bisa
 * URL penuh (kalau admin pilih "paste link") ATAU object key MinIO (kalau
 * admin upload file), dibedakan prefix http(s):// pas di-resolve - pola yang
 * SAMA PERSIS kayak Welcome/Goodbye (lihat MinioService#resolvePublicUrl).
 */
@Entity
@Table(name = "article")
public class Article {

    @Id
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "title_en", nullable = false, length = 500)
    private String titleEn;

    @Column(name = "title_id", length = 500)
    private String titleId;

    @Column(name = "summary_en", nullable = false, columnDefinition = "TEXT")
    private String summaryEn;

    @Column(name = "summary_id", columnDefinition = "TEXT")
    private String summaryId;

    @Column(name = "category", nullable = false, length = 20)
    private String category;

    @Column(name = "author_name", nullable = false, length = 255)
    private String authorName;

    @Column(name = "author_avatar", columnDefinition = "TEXT")
    private String authorAvatar;

    @Column(name = "author_role", length = 255)
    private String authorRole;

    @Column(name = "read_time_en", length = 50)
    private String readTimeEn;

    @Column(name = "read_time_id", length = 50)
    private String readTimeId;

    /** URL penuh ATAU object key MinIO - lihat javadoc kelas. */
    @Column(name = "banner_image", columnDefinition = "TEXT")
    private String bannerImage;

    @Column(name = "version_badge", length = 50)
    private String versionBadge;

    @Column(name = "featured", nullable = false)
    private boolean featured = false;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "tags", columnDefinition = "jsonb", nullable = false)
    private List<String> tags = List.of();

    /** Array of { id, type: "heading"|"paragraph"|"image", valueEn, valueId?, imageSourceType?: "url"|"upload" }. */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "content_blocks", columnDefinition = "jsonb", nullable = false)
    private List<Map<String, Object>> contentBlocks = List.of();

    @Column(name = "created_by", length = 50)
    private String createdBy;

    @Column(name = "published_at", nullable = false)
    private LocalDateTime publishedAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    public Article() {}

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public String getTitleEn() { return titleEn; }
    public void setTitleEn(String titleEn) { this.titleEn = titleEn; }

    public String getTitleId() { return titleId; }
    public void setTitleId(String titleId) { this.titleId = titleId; }

    public String getSummaryEn() { return summaryEn; }
    public void setSummaryEn(String summaryEn) { this.summaryEn = summaryEn; }

    public String getSummaryId() { return summaryId; }
    public void setSummaryId(String summaryId) { this.summaryId = summaryId; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getAuthorName() { return authorName; }
    public void setAuthorName(String authorName) { this.authorName = authorName; }

    public String getAuthorAvatar() { return authorAvatar; }
    public void setAuthorAvatar(String authorAvatar) { this.authorAvatar = authorAvatar; }

    public String getAuthorRole() { return authorRole; }
    public void setAuthorRole(String authorRole) { this.authorRole = authorRole; }

    public String getReadTimeEn() { return readTimeEn; }
    public void setReadTimeEn(String readTimeEn) { this.readTimeEn = readTimeEn; }

    public String getReadTimeId() { return readTimeId; }
    public void setReadTimeId(String readTimeId) { this.readTimeId = readTimeId; }

    public String getBannerImage() { return bannerImage; }
    public void setBannerImage(String bannerImage) { this.bannerImage = bannerImage; }

    public String getVersionBadge() { return versionBadge; }
    public void setVersionBadge(String versionBadge) { this.versionBadge = versionBadge; }

    public boolean isFeatured() { return featured; }
    public void setFeatured(boolean featured) { this.featured = featured; }

    public List<String> getTags() { return tags; }
    public void setTags(List<String> tags) { this.tags = tags != null ? tags : List.of(); }

    public List<Map<String, Object>> getContentBlocks() { return contentBlocks; }
    public void setContentBlocks(List<Map<String, Object>> contentBlocks) { this.contentBlocks = contentBlocks != null ? contentBlocks : List.of(); }

    public String getCreatedBy() { return createdBy; }
    public void setCreatedBy(String createdBy) { this.createdBy = createdBy; }

    public LocalDateTime getPublishedAt() { return publishedAt; }
    public void setPublishedAt(LocalDateTime publishedAt) { this.publishedAt = publishedAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
