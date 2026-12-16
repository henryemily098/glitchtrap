package org.glitchtrap.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.glitchtrap.dto.ArticleDto;
import org.glitchtrap.model.Article;
import org.glitchtrap.repository.ArticleRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.multipart.MultipartHttpServletRequest;

import java.time.LocalDateTime;
import java.util.*;

/**
 * CRUD Article + upload gambar. Request create/edit dikirim sebagai
 * multipart/form-data (SAMA POLA kayak WelcomeController) - field teks
 * biasa (titleEn, category, dst) + tags/contentBlocks dikirim sebagai
 * JSON string (di-parse manual di sini) + file gambar opsional.
 * <p>
 * Dukung DUA cara nyuplai gambar (banner MAUPUN tiap block bertipe
 * "image"): upload file LANGSUNG, atau paste link URL - dibedakan dari
 * ada/tidaknya file di request multipart-nya (kalau ada file utk field/block
 * itu, file yang menang & di-upload ke MinIO; kalau nggak ada file, value
 * teks yang dikirim dipakai apa adanya sebagai URL eksternal).
 * <p>
 * Pas EDIT, kalau gambar (banner atau block manapun) DIGANTI atau DIHAPUS,
 * object key LAMA-nya di MinIO ikut dihapus (fail-safe: baru dihapus SETELAH
 * DB berhasil di-update, sama persis pola stale-cleanup Welcome/Goodbye).
 */
@Service
public class ArticleService {

    private static final Set<String> VALID_CATEGORIES = Set.of("announcement", "update", "event", "guide");

    private final ArticleRepository articleRepository;
    private final MinioService minioService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public ArticleService(ArticleRepository articleRepository, MinioService minioService) {
        this.articleRepository = articleRepository;
        this.minioService = minioService;
    }

    @Transactional(readOnly = true)
    public Page<ArticleDto> search(String category, String search, int page, int size) {
        Page<Article> result = articleRepository.search(
                (category == null || category.isBlank()) ? null : category,
                search,
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(Sort.Direction.DESC, "publishedAt"))
        );
        return result.map(this::toDto);
    }

    @Transactional(readOnly = true)
    public ArticleDto getById(UUID id) {
        Article article = articleRepository.findById(id).orElse(null);
        return article != null ? toDto(article) : null;
    }

    @Transactional(readOnly = true)
    public long count() {
        return articleRepository.count();
    }

    /** @return ID artikel yang baru dibuat. */
    @Transactional
    public UUID create(MultipartHttpServletRequest request, String createdByDiscordId) {
        Article article = new Article();
        article.setId(UUID.randomUUID()); // digenerate duluan (bukan nunggu DB default) - dipakai buat namespace object key upload gambar di bawah
        applyTextFields(request, article);
        applyImages(request, article, null, null);
        article.setPublishedAt(LocalDateTime.now());
        article.setUpdatedAt(LocalDateTime.now());
        article.setCreatedBy(createdByDiscordId);

        articleRepository.save(article);
        return article.getId();
    }

    @Transactional
    public boolean update(UUID id, MultipartHttpServletRequest request) {
        Article article = articleRepository.findById(id).orElse(null);
        if (article == null) return false;

        String oldBanner = article.getBannerImage();
        List<Map<String, Object>> oldBlocks = article.getContentBlocks();

        applyTextFields(request, article);
        applyImages(request, article, oldBanner, oldBlocks);
        article.setUpdatedAt(LocalDateTime.now());

        articleRepository.save(article);

        // Cleanup SETELAH DB berhasil di-update - hapus object key LAMA yang
        // udah nggak dipakai lagi (banner diganti/dihapus, ATAU block image
        // lama diganti/dihapus, ATAU seluruh block-nya dihapus dari artikel).
        cleanupStaleBlockImages(oldBlocks, article.getContentBlocks());
        return true;
    }

    @Transactional
    public boolean delete(UUID id) {
        Article article = articleRepository.findById(id).orElse(null);
        if (article == null) return false;

        minioService.deleteQuietly(article.getBannerImage());
        for (Map<String, Object> block : article.getContentBlocks()) {
            if ("image".equals(block.get("type"))) {
                minioService.deleteQuietly(String.valueOf(block.getOrDefault("valueEn", "")));
            }
        }

        articleRepository.deleteById(id);
        return true;
    }

    private void applyTextFields(MultipartHttpServletRequest request, Article article) {
        String titleEn = request.getParameter("titleEn");
        String titleId = request.getParameter("titleId");
        String summaryEn = request.getParameter("summaryEn");
        String summaryId = request.getParameter("summaryId");
        String category = request.getParameter("category");
        String authorName = request.getParameter("authorName");
        String authorAvatar = request.getParameter("authorAvatar");
        String authorRole = request.getParameter("authorRole");
        String readTimeEn = request.getParameter("readTimeEn");
        String readTimeId = request.getParameter("readTimeId");
        String versionBadge = request.getParameter("versionBadge");
        String featuredRaw = request.getParameter("featured");
        String tagsRaw = request.getParameter("tags");

        if (titleEn == null || titleEn.isBlank()) throw new IllegalArgumentException("Judul (EN) wajib diisi.");
        if (summaryEn == null || summaryEn.isBlank()) throw new IllegalArgumentException("Ringkasan (EN) wajib diisi.");
        if (category == null || !VALID_CATEGORIES.contains(category)) throw new IllegalArgumentException("Kategori tidak valid.");
        if (authorName == null || authorName.isBlank()) throw new IllegalArgumentException("Nama author wajib diisi.");

        article.setTitleEn(titleEn);
        article.setTitleId(blankToNull(titleId));
        article.setSummaryEn(summaryEn);
        article.setSummaryId(blankToNull(summaryId));
        article.setCategory(category);
        article.setAuthorName(authorName);
        article.setAuthorAvatar(blankToNull(authorAvatar));
        article.setAuthorRole(blankToNull(authorRole));
        article.setReadTimeEn(blankToNull(readTimeEn));
        article.setReadTimeId(blankToNull(readTimeId));
        article.setVersionBadge(blankToNull(versionBadge));
        article.setFeatured("true".equalsIgnoreCase(featuredRaw));
        article.setTags(parseJsonList(tagsRaw, new TypeReference<List<String>>() {}));
    }

    /**
     * @param oldBannerBeforeUpdate null kalau create (belum ada banner lama sama sekali).
     * @param oldBlocksBeforeUpdate null kalau create.
     */
    private void applyImages(MultipartHttpServletRequest request, Article article, String oldBannerBeforeUpdate, List<Map<String, Object>> oldBlocksBeforeUpdate) {
        // --- BANNER ---
        String bannerText = request.getParameter("bannerImage"); // URL eksternal (mode "link") ATAU URL HASIL RESOLVE dari object key lama (kalau user nggak ganti apa2 di halaman edit - lihat referencesSameObject di bawah)
        MultipartFile bannerFile = request.getFile("bannerImageFile");
        String resolvedBanner;

        if (bannerFile != null && !bannerFile.isEmpty()) {
            resolvedBanner = minioService.upload(bannerFile, "articles", article.getId().toString(), "banner");
            if (oldBannerBeforeUpdate != null && !referencesSameObject(oldBannerBeforeUpdate, resolvedBanner)) {
                minioService.deleteQuietly(oldBannerBeforeUpdate);
            }
        } else {
            String candidateBanner = blankToNull(bannerText);
            if (oldBannerBeforeUpdate != null && referencesSameObject(oldBannerBeforeUpdate, candidateBanner)) {
                // PENTING: banner-nya SEBENARNYA nggak diubah user sama
                // sekali - frontend cuma ngirim balik URL HASIL RESOLVE dari
                // object key lama (itu emang yang ditampilin di preview-nya).
                // Pertahankan RAW object key lama-nya (BUKAN resolvedBanner) -
                // kalau nggak, object key bakal ketiban URL hasil resolve,
                // yang bikin banner ini kedepannya dianggap "asset eksternal"
                // (bukan lagi object internal MinIO yang bisa di-cleanup
                // benar), DAN parahnya bakal langsung DIANGGAP BEDA dari
                // value lama di baris di atas next time -> object aslinya
                // ke-hapus padahal masih dipakai (data loss beneran).
                resolvedBanner = oldBannerBeforeUpdate;
            } else {
                resolvedBanner = candidateBanner;
                if (oldBannerBeforeUpdate != null) minioService.deleteQuietly(oldBannerBeforeUpdate);
            }
        }
        article.setBannerImage(resolvedBanner);

        // --- CONTENT BLOCKS ---
        String contentBlocksRaw = request.getParameter("contentBlocks");
        List<Map<String, Object>> blocks = parseJsonList(contentBlocksRaw, new TypeReference<List<Map<String, Object>>>() {});
        for (Map<String, Object> block : blocks) {
            if (!"image".equals(block.get("type"))) continue;

            String blockId = String.valueOf(block.get("id"));
            MultipartFile blockFile = request.getFile("blockImage_" + blockId);

            if (blockFile != null && !blockFile.isEmpty()) {
                String objectKey = minioService.upload(blockFile, "articles", article.getId().toString(), "block-" + blockId);
                block.put("valueEn", objectKey);
                block.put("valueId", objectKey);
            } else {
                // SAMA PERSIS logic banner di atas: kalau value yang
                // dikirim balik cuma hasil resolve dari object key block
                // lama (block-nya nggak diubah user), pertahankan RAW
                // object key lama-nya - bukan URL hasil resolve.
                String oldValueForThisBlock = findOldBlockValue(oldBlocksBeforeUpdate, blockId);
                String candidateValue = String.valueOf(block.getOrDefault("valueEn", ""));
                if (oldValueForThisBlock != null && referencesSameObject(oldValueForThisBlock, candidateValue)) {
                    block.put("valueEn", oldValueForThisBlock);
                    block.put("valueId", oldValueForThisBlock);
                }
                // else: candidateValue (URL eksternal baru yang di-paste
                // user, ATAU block baru) dipakai apa adanya - nggak perlu
                // diapa-apain di sini.
            }
        }
        article.setContentBlocks(blocks);
    }

    private String findOldBlockValue(List<Map<String, Object>> oldBlocks, String blockId) {
        if (oldBlocks == null) return null;
        for (Map<String, Object> oldBlock : oldBlocks) {
            if (blockId.equals(String.valueOf(oldBlock.get("id")))) {
                return String.valueOf(oldBlock.getOrDefault("valueEn", ""));
            }
        }
        return null;
    }

    /**
     * Cek apakah 2 value nunjuk ke OBJECT YANG SAMA secara efektif - baik
     * dibandingkan mentah-mentah (identik persis), ATAU salah satunya
     * adalah hasil resolvePublicUrl() dari yang lain (kasus paling umum:
     * frontend nampilin URL yang UDAH di-resolve dari object key yang
     * tersimpan, terus ngirim balik value itu APA ADANYA pas user save
     * form tanpa ganti gambar sama sekali). TANPA pengecekan ini,
     * cleanup/banner-replace logic bakal salah nganggep "ini value baru
     * yang beda" padahal sebenarnya nunjuk ke object fisik yang SAMA PERSIS
     * di MinIO - berujung object-nya ke-hapus padahal masih dipakai.
     */
    private boolean referencesSameObject(String oldRaw, String newRaw) {
        if (Objects.equals(oldRaw, newRaw)) return true;
        if (oldRaw == null || newRaw == null) return false;
        return newRaw.equals(minioService.resolvePublicUrl(oldRaw));
    }

    /** Bandingkan block LAMA vs BARU (setelah update) - object key gambar yang udah nggak dipakai lagi (block-nya dihapus, atau image-nya diganti BENERAN) dihapus dari MinIO. */
    private void cleanupStaleBlockImages(List<Map<String, Object>> oldBlocks, List<Map<String, Object>> newBlocks) {
        List<String> newImageValues = new ArrayList<>();
        for (Map<String, Object> block : newBlocks) {
            if ("image".equals(block.get("type"))) {
                newImageValues.add(String.valueOf(block.getOrDefault("valueEn", "")));
            }
        }
        for (Map<String, Object> oldBlock : oldBlocks) {
            if (!"image".equals(oldBlock.get("type"))) continue;
            String oldValue = String.valueOf(oldBlock.getOrDefault("valueEn", ""));
            if (oldValue.isBlank()) continue;

            boolean stillReferenced = newImageValues.stream().anyMatch(newValue -> referencesSameObject(oldValue, newValue));
            if (!stillReferenced) {
                minioService.deleteQuietly(oldValue);
            }
        }
    }

    private <T> List<T> parseJsonList(String raw, TypeReference<List<T>> typeReference) {
        if (raw == null || raw.isBlank()) return new ArrayList<>();
        try {
            List<T> parsed = objectMapper.readValue(raw, typeReference);
            return parsed != null ? parsed : new ArrayList<>();
        } catch (Exception e) {
            throw new IllegalArgumentException("Format JSON tidak valid: " + e.getMessage());
        }
    }

    private String blankToNull(String value) {
        return (value == null || value.isBlank()) ? null : value;
    }

    private ArticleDto toDto(Article article) {
        List<Map<String, Object>> resolvedBlocks = new ArrayList<>();
        for (Map<String, Object> block : article.getContentBlocks()) {
            Map<String, Object> copy = new LinkedHashMap<>(block);
            if ("image".equals(block.get("type"))) {
                String resolved = minioService.resolvePublicUrl(String.valueOf(block.getOrDefault("valueEn", "")));
                copy.put("valueEn", resolved);
                copy.put("valueId", resolved);
            }
            resolvedBlocks.add(copy);
        }

        return new ArticleDto(
                article.getId().toString(),
                new ArticleDto.LocalizedTextDto(article.getTitleEn(), article.getTitleId()),
                new ArticleDto.LocalizedTextDto(article.getSummaryEn(), article.getSummaryId()),
                resolvedBlocks,
                article.getCategory(),
                new ArticleDto.AuthorDto(article.getAuthorName(), minioService.resolvePublicUrl(article.getAuthorAvatar()), article.getAuthorRole()),
                article.getPublishedAt().toString(),
                new ArticleDto.LocalizedTextDto(article.getReadTimeEn(), article.getReadTimeId()),
                minioService.resolvePublicUrl(article.getBannerImage()),
                article.getVersionBadge(),
                article.isFeatured(),
                article.getTags()
        );
    }
}
