import { NextRequest, NextResponse } from "next/server";
import { api, getSessionToken } from "@/lib/api";
import { redirectToDiscord } from "@/lib/oauth";
import { redirectTo } from "@/lib/redirect";

export async function GET(request: NextRequest) {
    const token = await getSessionToken();
    try {
        return redirectToDiscord(await api.getInviteUrl(), token ? "/dashboard" : "/", request);
    } catch (error) {
        console.error("[GET /invite] Gagal mengambil invite URL:", error);
        return redirectTo("/", request);
    }
}
