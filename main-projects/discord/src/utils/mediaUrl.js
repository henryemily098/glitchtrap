/**
 * Duplikat RINGAN dari MinioService.resolvePublicUrl() di backend (Java) -
 * backend adalah satu-satunya yang benar-benar KONEK ke MinIO buat
 * upload/hapus file, tapi nilai path yang di-cache ke Redis itu OBJECT KEY
 * mentah (bukan URL penuh) - jadi bot juga perlu ngerakit URL publiknya
 * sendiri sebelum dipakai di embed Welcome/Goodbye.
 *
 * CDN_DOMAIN & MINIO_BUCKET HARUS sama persis dengan cdn.domain/minio.bucket
 * di application.properties backend.
 */
const CDN_DOMAIN = process.env.CDN_DOMAIN || "http://localhost:8081";
const MINIO_BUCKET = process.env.MINIO_BUCKET || "glitchtrap-cdn";

function resolveMediaUrl(storedValue) {
    if (!storedValue || typeof storedValue !== "string") return null;
    if (storedValue.startsWith("http://") || storedValue.startsWith("https://")) return storedValue;
    return `${CDN_DOMAIN}/${MINIO_BUCKET}/${storedValue}`;
}

module.exports = { resolveMediaUrl };
