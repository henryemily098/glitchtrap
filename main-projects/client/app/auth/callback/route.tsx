import { NextRequest } from "next/server";
import { api } from "@/lib/api";
import { STATE_COOKIE } from "@/lib/oauth";
import { browserOrigin, isHttps, redirectTo } from "@/lib/redirect";
import { isUsableSession } from "@/lib/session";

export async function GET(request: NextRequest) {
    const sourceUrl = new URL(request.url);
    const code = sourceUrl.searchParams.get("code");
    const state = sourceUrl.searchParams.get("state");
    const rawGuildId = sourceUrl.searchParams.get("guild_id");
    const guildId = rawGuildId && /^\d+$/.test(rawGuildId) ? rawGuildId : null;

    const finish = (path: string) => {
        const response = redirectTo(path, request);
        response.cookies.delete(STATE_COOKIE);
        response.cookies.delete("fallback_target");
        return response;
    };
    // PENTING: kegagalan TIDAK boleh langsung memulai login lagi - hasilnya loop
    // tanpa henti di halaman authorize Discord tanpa pesan apa pun.
    const fail = (reason: "state" | "backend" | "exchange") => finish(`/auth/error?reason=${reason}`);

    if (!code) return finish(request.cookies.get("fallback_target")?.value || "/");

    // Alur yang dimulai di luar dashboard (mis. link invite dari Discord) tidak
    // punya state: mulai login biasa satu kali.
    if (!state) return finish("/auth");

    // Kode hanya diterima kalau alurnya dimulai dari browser ini.
    const expected = request.cookies.get(STATE_COOKIE)?.value;
    if (state !== expected) {
        console.error(`[auth] state tidak cocok (cookie ${expected ? "ada" : "TIDAK ADA"}, host ${browserOrigin(request).host})`);
        return fail("state");
    }

    try {
        const { token } = await api.exchangeCode(code);
        if (!isUsableSession(token)) {
            console.error("[auth] Backend mengirim token format lama. Build ulang main-projects/server.");
            return fail("backend");
        }
        const response = finish("/dashboard" + (guildId ? `/${guildId}` : ""));
        response.cookies.set("session_token", token, {
            httpOnly: true,
            secure: isHttps(request),
            path: "/",
            maxAge: 60 * 60 * 24,
            sameSite: "lax"
        });
        return response;
    } catch (error) {
        console.error("[GET /auth/callback] Gagal menukar kode otorisasi:", error);
        return fail("exchange");
    }
}
