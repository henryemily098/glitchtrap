"use server"

import { api, getSessionToken } from "@/lib/api";

export async function saveLevelingConfiguration(guildId: string, body: any) {
    const token = await getSessionToken();
    if (!token) throw new Error("Sesi tidak ditemukan, silakan login ulang.");
    await api.saveLeveling(token, guildId, body);
}
