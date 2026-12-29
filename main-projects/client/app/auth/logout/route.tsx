import { NextRequest, NextResponse } from "next/server";
import { api, getSessionToken } from "@/lib/api";

export async function GET(request: NextRequest) {
    const token = await getSessionToken();
    // Hapus juga sesi di server, bukan cuma cookie di browser.
    if (token) await api.logout(token).catch((error) => console.error("[GET /auth/logout]", error));

    const response = NextResponse.redirect(new URL("/", request.url));
    response.cookies.delete("session_token");
    response.cookies.delete("fallback_target");
    return response;
}
