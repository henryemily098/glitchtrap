"use server"

import { api, getSessionToken } from "@/lib/api";

export async function sendMusicAction(guildId: string, action: string, payload?: unknown) {
    const token = await getSessionToken();
    if (!token) throw new Error("Sesi tidak ditemukan, silakan login ulang.");
    await api.sendMusicAction(token, guildId, action, payload);
}

export async function searchMusic(guildId: string, query: string) {
    const token = await getSessionToken();
    if (!token) throw new Error("Sesi tidak ditemukan, silakan login ulang.");
    return api.searchMusic(token, guildId, query);
}

export async function fetchPlayableVoiceChannels(guildId: string) {
    const token = await getSessionToken();
    if (!token) throw new Error("Sesi tidak ditemukan, silakan login ulang.");
    return api.getPlayableVoiceChannels(token, guildId);
}

export async function fetchPlayableTextChannels(guildId: string) {
    const token = await getSessionToken();
    if (!token) throw new Error("Sesi tidak ditemukan, silakan login ulang.");
    return api.getPlayableTextChannels(token, guildId);
}
