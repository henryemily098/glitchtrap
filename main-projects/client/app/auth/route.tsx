import { NextRequest, NextResponse } from "next/server";
import { api, getSessionToken } from "@/lib/api";

export async function GET(request: NextRequest) {
    const token = await getSessionToken();
    if (token) return NextResponse.redirect(new URL("/dashboard", request.url));

    try {
        const authorizeUrl = await api.getAuthorizeUrl();
        const response = NextResponse.redirect(new URL(authorizeUrl));
        response.cookies.set("fallback_target", "/", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            path: "/",
            maxAge: 60 * 60 * 24,
            sameSite: "lax"
        });
        return response;
    } catch (error) {
        console.error("[GET /auth] Gagal mengambil authorize URL:", error);
        return NextResponse.redirect(new URL("/", request.url));
    }
}