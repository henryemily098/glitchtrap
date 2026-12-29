import { NextRequest, NextResponse } from "next/server";
import { api, getSessionToken } from "@/lib/api";
import { redirectToDiscord } from "@/lib/oauth";
import { redirectTo } from "@/lib/redirect";

export async function GET(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    const token = await getSessionToken();
    const { id } = await context.params;
    if (!/^\d+$/.test(id)) return redirectTo("/", request);
    try {
        return redirectToDiscord(await api.getInviteUrl(id), token ? "/dashboard" : "/", request);
    } catch (error) {
        console.error(`[GET /invite/${id}] Gagal mengambil invite URL:`, error);
        return redirectTo("/", request);
    }
}
