"use server";

import { api, getSessionToken, ApiError } from "@/lib/api";

export async function saveWelcomeAction(serverId: string, formData: FormData) {
    const token = await getSessionToken();
    if (!token) return { success: false, message: "Sesi tidak ditemukan, silakan login ulang." };

    try {
        await api.saveWelcomeTab(token, serverId, formData);
        return { success: true, message: "Welcome settings saved!" };
    } catch (error) {
        const message = error instanceof ApiError ? error.message : "Failed to save Welcome settings.";
        console.error(`[Welcome/${serverId}] Gagal menyimpan:`, error);
        return { success: false, message };
    }
}
