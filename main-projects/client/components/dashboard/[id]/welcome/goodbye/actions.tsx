"use server";

import { api, getSessionToken, ApiError } from "@/lib/api";

export async function saveGoodbyeAction(serverId: string, formData: FormData) {
    const token = await getSessionToken();
    if (!token) return { success: false, message: "Sesi tidak ditemukan, silakan login ulang." };

    try {
        await api.saveGoodbyeTab(token, serverId, formData);
        return { success: true, message: "Goodbye settings saved!" };
    } catch (error) {
        const message = error instanceof ApiError ? error.message : "Failed to save Goodbye settings.";
        console.error(`[Goodbye/${serverId}] Gagal menyimpan:`, error);
        return { success: false, message };
    }
}
