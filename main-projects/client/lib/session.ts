/**
 * Cek bentuk & masa berlaku token di cookie. BUKAN verifikasi (itu tugas
 * backend) - hanya supaya token lama/kedaluwarsa langsung diarahkan login ulang.
 */
export function isUsableSession(token?: string): boolean {
    if (!token) return false;
    try {
        const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
        return typeof payload.sid === "string" && payload.exp * 1000 > Date.now();
    } catch {
        return false;
    }
}
