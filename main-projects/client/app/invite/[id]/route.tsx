import { NextRequest, NextResponse } from "next/server";
import { api, getSessionToken } from "@/lib/api";

export async function GET(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    const token = await getSessionToken();
    const { id } = await context.params;
    try {
        const inviteUrl = await api.getInviteUrl(id);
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
        console.error(`[GET /invite/${id}] Gagal mengambil invite URL:`, error);
        return NextResponse.redirect(new URL("/", request.url));
    }
}