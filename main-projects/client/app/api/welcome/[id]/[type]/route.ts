import { NextRequest, NextResponse } from "next/server";
import { api, getSessionToken, ApiError } from "@/lib/api";

/**
 * PENTING - kenapa ini Route Handler, BUKAN Server Action (lihat
 * ./welcome/actions.tsx & ./goodbye/actions.tsx yang lama):
 *
 * Di next@16.2.10 (versi yang dipakai project ini), body Server Action
 * SELALU dipatok ke default 1 MB oleh Next.js sendiri, TIDAK PEDULI berapa
 * pun nilai `experimental.serverActions.bodySizeLimit` yang diset di
 * next.config.ts. Ini terverifikasi langsung dari source-nya:
 * `node_modules/next/dist/server/base-server.js` membangun object
 * `this.renderOpts` di constructor-nya TANPA pernah menyertakan field
 * `serverActions` dari nextConfig sama sekali - jadi pas
 * `app-render/action-handler.js` baca `renderOpts.serverActions?.bodySizeLimit`,
 * hasilnya selalu `undefined` -> jatuh ke fallback hardcoded 1 MB. Satu-satunya
 * tempat di seluruh paket yang BENERAN baca `nextConfig.experimental.serverActions`
 * itu cuma `next/dist/export/index.js` (buat `next export`), bukan buat request
 * handler server biasa yang kita pakai. Ini bug di Next.js-nya sendiri, bukan
 * salah konfigurasi kita - jadi TIDAK BISA diperbaiki lewat next.config.ts.
 *
 * Route Handler (app/api/.../route.ts) TIDAK punya limit hardcoded semacam ini -
 * `request.formData()` di sini streaming apa adanya, size cap-nya sepenuhnya
 * ditentukan backend Spring (lihat server/application.properties). Makanya
 * upload file dipindah ke sini; form Welcome/Goodbye di client sekarang fetch
 * langsung ke endpoint ini (bukan manggil Server Action lagi).
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string; type: string }> }) {
    const { id: guildId, type } = await params;

    if (type !== "welcome" && type !== "goodbye") {
        return NextResponse.json({ success: false, message: "Tipe tidak valid." }, { status: 400 });
    }

    const token = await getSessionToken();
    if (!token) {
        return NextResponse.json({ success: false, message: "Sesi tidak ditemukan, silakan login ulang." }, { status: 401 });
    }

    try {
        const formData = await request.formData();
        const saved = type === "welcome"
            ? await api.saveWelcomeTab(token, guildId, formData)
            : await api.saveGoodbyeTab(token, guildId, formData);

        return NextResponse.json({ success: true, message: `${type === "welcome" ? "Welcome" : "Goodbye"} settings saved!`, data: saved });
    } catch (error) {
        const message = error instanceof ApiError ? error.message : `Failed to save ${type === "welcome" ? "Welcome" : "Goodbye"} settings.`;
        console.error(`[${type === "welcome" ? "Welcome" : "Goodbye"}/${guildId}] Gagal menyimpan:`, error);
        return NextResponse.json({ success: false, message }, { status: error instanceof ApiError ? error.status : 500 });
    }
}
