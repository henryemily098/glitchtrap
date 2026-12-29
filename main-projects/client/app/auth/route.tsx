import { NextRequest, NextResponse } from "next/server";
import { api, getSessionToken } from "@/lib/api";
import { redirectToDiscord } from "@/lib/oauth";
import { isUsableSession } from "@/lib/session";
import { redirectTo } from "@/lib/redirect";

export async function GET(request: NextRequest) {
    const token = await getSessionToken();
    if (token && isUsableSession(token)) {
        // Sesi bisa sudah dihapus di server (logout/Redis di-reset) - pastikan dulu.
        try {
            await api.getUser(token);
            return redirectTo("/dashboard", request);
        } catch {
            // lanjut login ulang
        }
    }

    try {
        const response = redirectToDiscord(await api.getAuthorizeUrl(), "/", request);
        response.cookies.delete("session_token");
        return response;
    } catch (error) {
        console.error("[GET /auth] Gagal mengambil authorize URL:", error);
        return redirectTo("/", request);
    }
}
