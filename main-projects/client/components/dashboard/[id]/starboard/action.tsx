"use server"

import { api, getSessionToken, ApiError } from "@/lib/api";

export async function saveStarboardConfiguration(guildId: string, body: any): Promise<{ success: true } | { success: false; message: string }> {
    const token = await getSessionToken();
    if (!token) return { success: false, message: "Sesi tidak ditemukan, silakan login ulang." };

    try {
        await api.saveStarboard(token, guildId, body);
        return { success: true };
    } catch (error) {
        const message = error instanceof ApiError ? error.message : "Gagal menyimpan konfigurasi starboard.";
        console.error(`[Starboard/${guildId}] Gagal menyimpan:`, error);
        return { success: false, message };
    }
}
