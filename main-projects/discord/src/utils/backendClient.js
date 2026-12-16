const BACKEND_INTERNAL_URL = process.env.BACKEND_INTERNAL_URL || "http://localhost:3001";
const INTERNAL_API_TOKEN = process.env.INTERNAL_API_TOKEN;

/**
 * Client kecil buat manggil endpoint /api/v1/internal/** di backend.
 * Beda dari jalur Redis (musicCommandListener dkk) yang fire-and-forget -
 * ini dipakai kalau bot BENERAN butuh response sinkron dari Postgres
 * (contoh: /warn butuh tau jumlah warning terbaru buat cek eskalasi).
 *
 * Auth pakai shared secret (X-Internal-Token), bukan JWT user - bot nggak
 * punya sesi OAuth dashboard. Token ini HARUS sama persis dengan
 * `internal.api.token` di application.properties backend.
 */
async function internalRequest(path, { method = "GET", body } = {}) {
    if (!INTERNAL_API_TOKEN) {
        throw new Error("[BACKEND] INTERNAL_API_TOKEN belum di-set di .env - cek .env.example.");
    }

    const res = await fetch(`${BACKEND_INTERNAL_URL}${path}`, {
        method,
        headers: {
            "Content-Type": "application/json",
            "X-Internal-Token": INTERNAL_API_TOKEN
        },
        body: body ? JSON.stringify(body) : undefined
    });

    if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`[BACKEND] ${method} ${path} gagal (${res.status}): ${text}`);
    }

    if (res.status === 204) return null;
    const text = await res.text();
    return text ? JSON.parse(text) : null;
}

module.exports = { internalRequest };
