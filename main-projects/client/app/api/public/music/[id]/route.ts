import { NextResponse } from "next/server";
import { api } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(
    _req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;

    try {
        const data = await api.getPublicMusic(id);
        return NextResponse.json(data, {
            headers: { "Cache-Control": "no-store, max-age=0" }
        });
    } catch {
        return NextResponse.json(
            { error: "Server tidak ditemukan atau bot belum bergabung di server ini." },
            { status: 404 }
        );
    }
}
