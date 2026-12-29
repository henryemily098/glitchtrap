import { NextRequest, NextResponse } from "next/server";
import { api, ApiError, getSessionToken } from "@/lib/api";

/** Menukar cookie sesi (httpOnly) dengan tiket WebSocket sekali pakai. */
export async function POST(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
    const token = await getSessionToken();
    if (!token) return NextResponse.json({ message: "Sesi tidak ditemukan." }, { status: 401 });

    const { id } = await context.params;
    if (!/^\d+$/.test(id)) return NextResponse.json({ message: "ID server tidak valid." }, { status: 400 });

    try {
        const { ticket } = await api.createMusicTicket(token, id);
        return NextResponse.json({ ticket });
    } catch (error) {
        const status = error instanceof ApiError ? error.status : 502;
        return NextResponse.json({ message: "Gagal membuat tiket." }, { status });
    }
}
