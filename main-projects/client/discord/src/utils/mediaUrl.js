const CDN_DOMAIN = (process.env.CDN_DOMAIN || "http://localhost:8081").replace(/\/+$/, "");
const MINIO_BUCKET = process.env.MINIO_BUCKET || "glitchtrap-cdn";
// Alamat object storage dari DALAM jaringan Docker (CDN_DOMAIN publik sering
// tidak bisa diakses dari container bot, misalnya http://localhost:8081).
const MINIO_INTERNAL_URL = (process.env.MINIO_INTERNAL_URL || "http://object-storage:9000").replace(/\/+$/, "");

const OBJECT_KEY = /^(welcome|goodbye)\/\d+\/[\w.-]+$/;

/** Object key milik storage kita, baik tersimpan sebagai key maupun URL penuh (data lama). */
function toObjectKey(storedValue) {
    if (!storedValue || typeof storedValue !== "string") return null;
    if (!/^https?:\/\//i.test(storedValue)) return OBJECT_KEY.test(storedValue) ? storedValue : null;
    try {
        const path = new URL(storedValue).pathname;
        const prefix = `/${MINIO_BUCKET}/`;
        const key = path.startsWith(prefix) ? path.slice(prefix.length) : "";
        return OBJECT_KEY.test(key) ? key : null;
    } catch {
        return null;
    }
}

/** URL publik, dipakai di embed (yang mengambil gambarnya adalah Discord). */
function resolveMediaUrl(storedValue) {
    const key = toObjectKey(storedValue);
    if (key) return `${CDN_DOMAIN}/${MINIO_BUCKET}/${key}`;
    return /^https?:\/\//i.test(storedValue || "") ? storedValue : null;
}

/** Sumber gambar yang diunduh BOT sendiri (background welcome card). */
function resolveImageSource(storedValue) {
    const key = toObjectKey(storedValue);
    if (key) return { url: `${MINIO_INTERNAL_URL}/${MINIO_BUCKET}/${key}`, internal: true };
    const url = resolveMediaUrl(storedValue);
    return url ? { url, internal: false } : null;
}

module.exports = { resolveMediaUrl, resolveImageSource, toObjectKey };
