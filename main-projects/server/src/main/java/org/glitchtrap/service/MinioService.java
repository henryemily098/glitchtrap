package org.glitchtrap.service;

import io.minio.*;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.util.List;
import java.util.UUID;

/**
 * Wrapper MinIO SDK - satu-satunya bagian backend yang KONEK LANGSUNG ke
 * MinIO (lewat minio.endpoint, port 9000 internal Docker network), BEDA
 * dari cdn.domain (nginx-minio, cuma buat baca/serve publik). Lihat catatan
 * lengkap di application.properties.
 *
 * Backend cuma nyimpen OBJECT KEY hasil upload ini ke Postgres (bukan URL
 * penuh) - lihat WelcomeService buat gimana object key ini dirakit jadi URL
 * publik pas serve ke frontend/dipakai bot Discord.
 */
@Service
public class MinioService {

    private static final Logger log = LoggerFactory.getLogger(MinioService.class);
    private static final List<String> ALLOWED_CONTENT_TYPES = List.of("image/png", "image/jpeg", "image/gif", "image/webp");

    private final MinioClient minioClient;

    @Value("${minio.bucket}")
    private String bucket;

    @Value("${cdn.domain}")
    private String cdnDomain;

    @Value("${welcome.max-upload-bytes}")
    private long maxUploadBytes;

    public MinioService(MinioClient minioClient) {
        this.minioClient = minioClient;
    }

    /**
     * Pastikan bucket ada & public-read policy ke-apply tiap kali backend
     * start - idempotent (aman dijalanin berkali-kali), jadi kalau volume
     * MinIO ke-reset (docker compose down -v) pas development, bucket &
     * policy-nya otomatis kebentuk lagi tanpa perlu setup manual lewat
     * MinIO Console/mc CLI.
     */
    @PostConstruct
    public void ensureBucketReady() {
        try {
            boolean exists = minioClient.bucketExists(BucketExistsArgs.builder().bucket(bucket).build());
            if (!exists) {
                minioClient.makeBucket(MakeBucketArgs.builder().bucket(bucket).build());
                log.info("Bucket MinIO '{}' berhasil dibuat.", bucket);
            }

            String policyJson = """
                    {
                        "Version": "2012-10-17",
                        "Statement": [{
                            "Effect": "Allow",
                            "Principal": "*",
                            "Action": ["s3:GetObject"],
                            "Resource": ["arn:aws:s3:::%s/*"]
                        }]
                    }
                    """.formatted(bucket);
            minioClient.setBucketPolicy(SetBucketPolicyArgs.builder().bucket(bucket).config(policyJson).build());
        } catch (Exception e) {
            // Nggak fatal - biar aplikasi tetap bisa start walau MinIO lagi
            // down (fitur upload gambar aja yang nggak akan berfungsi
            // sampai MinIO-nya nyala lagi), bukan bikin seluruh backend
            // gagal start gara-gara 1 dependency opsional ini.
            log.error("Gagal menyiapkan bucket MinIO '{}' - fitur upload gambar Welcome/Goodbye mungkin tidak akan berfungsi sampai ini teratasi.", bucket, e);
        }
    }

    /**
     * Upload 1 file gambar, return OBJECT KEY-nya (bukan URL penuh).
     * @param folder     sub-folder logis, mis. "welcome" atau "goodbye"
     * @param guildId    dipakai buat namespace per-guild
     * @param fieldLabel label field (mis. "cardBg") - cuma buat readability nama file
     */
    public String upload(MultipartFile file, String folder, String guildId, String fieldLabel) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("File kosong.");
        }
        if (file.getSize() > maxUploadBytes) {
            throw new IllegalArgumentException("Ukuran file melebihi batas maksimal " + (maxUploadBytes / 1024 / 1024) + "MB.");
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase())) {
            throw new IllegalArgumentException("Tipe file tidak didukung. Hanya PNG, JPEG, GIF, atau WEBP.");
        }

        String extension = switch (contentType.toLowerCase()) {
            case "image/png" -> ".png";
            case "image/gif" -> ".gif";
            case "image/webp" -> ".webp";
            default -> ".jpg";
        };
        String objectKey = "%s/%s/%s-%s%s".formatted(folder, guildId, fieldLabel, UUID.randomUUID(), extension);

        try (InputStream inputStream = file.getInputStream()) {
            minioClient.putObject(PutObjectArgs.builder()
                    .bucket(bucket)
                    .object(objectKey)
                    .stream(inputStream, file.getSize(), -1L)
                    .contentType(contentType)
                    .build());
        } catch (Exception e) {
            throw new RuntimeException("Gagal upload file ke object storage: " + e.getMessage(), e);
        }

        return objectKey;
    }

    /** Hapus object lama - dipanggil saat gambar diganti, supaya file yatim nggak menuh-menuhin bucket. */
    public void deleteQuietly(String objectKey) {
        if (objectKey == null || objectKey.isBlank() || objectKey.startsWith("http")) return; // bukan object key kita (URL eksternal)
        try {
            minioClient.removeObject(RemoveObjectArgs.builder().bucket(bucket).object(objectKey).build());
        } catch (Exception e) {
            log.warn("Gagal menghapus object lama '{}' dari MinIO (bukan fatal, lanjut saja)", objectKey, e);
        }
    }

    /**
     * Rakit URL publik dari nilai yang tersimpan di database. Kalau nilainya
     * sudah berupa URL penuh (user paste link eksternal manual, bukan hasil
     * upload MinIO), dikembalikan apa adanya. Kalau kosong, null.
     */
    public String resolvePublicUrl(String storedValue) {
        if (storedValue == null || storedValue.isBlank()) return null;
        String objectKey = toObjectKey(storedValue);
        if (objectKey != null) return cdnDomain + "/" + bucket + "/" + objectKey;
        return storedValue; // URL eksternal
    }

    private static final java.util.regex.Pattern OBJECT_KEY =
            java.util.regex.Pattern.compile("(welcome|goodbye)/\\d+/[\\w.-]+");

    /**
     * Object key milik bucket kita - baik tersimpan sebagai key, maupun sebagai URL
     * publik penuh (data lama / nilai yang dikirim balik dashboard). Null kalau bukan.
     */
    public String toObjectKey(String value) {
        if (value == null) return null;
        String candidate = value;
        if (value.startsWith("http://") || value.startsWith("https://")) {
            try {
                String path = java.net.URI.create(value).getPath();
                String prefix = "/" + bucket + "/";
                if (path == null || !path.startsWith(prefix)) return null;
                candidate = path.substring(prefix.length());
            } catch (IllegalArgumentException e) {
                return null;
            }
        }
        return OBJECT_KEY.matcher(candidate).matches() ? candidate : null;
    }
}
