import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { api } from "@/lib/api";

export async function GET(request: NextRequest) {
    const sourceUrl = new URL(request.url);
    const code = sourceUrl.searchParams.get("code");
    const guildId = sourceUrl.searchParams.get("guild_id");

    if (!code) {
        const cookieStore = await cookies();
        const fallbackTarget = request.cookies.get("fallback_target")?.value;
        cookieStore.delete("fallback_target");
        return NextResponse.redirect(new URL(fallbackTarget || "/", request.url));
    }

    try {
        const { token } = await api.exchangeCode(code);
        const destinationPath = "/dashboard" + (guildId ? `/${guildId}` : "");
        const response = NextResponse.redirect(new URL(destinationPath, request.url));
        response.cookies.set("session_token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            path: "/",
            maxAge: 60 * 60 * 24,
            sameSite: "lax"
        });
        return response;
    } catch (error) {
        // Bug sebelumnya: NextResponse.redirect("/") pakai string relatif - API ini
        // butuh URL absolut, jadi baris itu akan throw, bukan fallback dengan aman.
        console.error("[GET /auth/callback] Gagal menukar kode otorisasi:", error);
        return NextResponse.redirect(new URL("/", request.url));
    }
}