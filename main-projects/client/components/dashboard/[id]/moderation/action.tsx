"use server"

import { api, getSessionToken } from "@/lib/api";

export async function saveConfiguration(guildId: string, body: any) {
    const token = await getSessionToken();
    if (!token) throw new Error("Sesi tidak ditemukan, silakan login ulang.");
    await api.saveModeration(token, guildId, body);
}

export async function saveBadwords(guildId: string, badwords: string[]) {
    const token = await getSessionToken();
    if (!token) throw new Error("Sesi tidak ditemukan, silakan login ulang.");
    await api.saveModerationBadwords(token, guildId, badwords);
}