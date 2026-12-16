import { NextRequest, NextResponse } from "next/server";
import { api, getSessionToken } from "@/lib/api";

export async function GET(request: NextRequest) {
    const token = await getSessionToken();
    try {
        const inviteUrl = await api.getInviteUrl();
        const response = NextResponse.redirect(new URL(inviteUrl));
        response.cookies.set("fallback_target", token ? "/dashboard" : "/", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            path: "/",
            maxAge: 60 * 60 * 24,
            sameSite: "lax"
        });
        return response;
    } catch (error) {
        console.error("[GET /invite] Gagal mengambil invite URL:", error);
        return NextResponse.redirect(new URL("/", request.url));
    }
}