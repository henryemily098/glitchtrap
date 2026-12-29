"use server"

import { api, getSessionToken, ApiError } from "@/lib/api";

/**
 * SENGAJA tidak throw error ke luar - Next.js Server Actions bisa
 * me-redact pesan error asli di production (demi keamanan, defaultnya
 * cuma ngasih pesan generik ke client). Supaya pesan spesifik dari backend
 * (mis. "Music Entity tidak bisa dimatikan selagi ada yang mendengarkan
 * lagu") tetap sampai ke UI, kita tangkap error di sini & kembalikan
 * sebagai data biasa.
 */
export async function saveConfiguration(guildId: string, body: any): Promise<{ success: true } | { success: false; message: string }> {
    const token = await getSessionToken();
    if (!token) return { success: false, message: "Sesi tidak ditemukan, silakan login ulang." };

    try {
        await api.saveConfiguration(token, guildId, body);
        return { success: true };
    } catch (error) {
        const message = error instanceof ApiError ? error.message : "Gagal mengirimkan konfigurasi ke sistem inti.";
        console.error(`[Configuration/${guildId}] Gagal menyimpan:`, error);
        return { success: false, message };
    }
}
