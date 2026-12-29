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

export async function fetchWarnings(guildId: string, params?: { page?: number; size?: number; search?: string }) {
    const token = await getSessionToken();
    if (!token) {
        return {
            success: false,
            message: "Sesi tidak ditemukan, silakan login ulang.",
            warnings: [],
            page: 0,
            size: 10,
            totalItems: 0,
            totalPages: 1
        };
    }
    try {
        const data = await api.getModerationWarnings(token, guildId, params);
        return {
            success: true,
            warnings: data?.items ?? [],
            page: data?.page ?? 0,
            size: data?.size ?? 10,
            totalItems: data?.totalItems ?? 0,
            totalPages: data?.totalPages ?? 1
        };
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error ? error.message : "Gagal memuat daftar warning.",
            warnings: [],
            page: 0,
            size: 10,
            totalItems: 0,
            totalPages: 1
        };
    }
}

export async function removeWarning(guildId: string, warningId: number) {
    const token = await getSessionToken();
    if (!token) return { success: false, message: "Sesi tidak ditemukan, silakan login ulang." };
    try {
        await api.deleteModerationWarning(token, guildId, warningId);
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error ? error.message : "Gagal menghapus warning."
        };
    }
}

export async function fetchBans(guildId: string, params?: { page?: number; size?: number; search?: string }) {
    const token = await getSessionToken();
    if (!token) {
        return {
            success: false,
            message: "Sesi tidak ditemukan, silakan login ulang.",
            bans: [],
            auditLogAvailable: false,
            page: 0,
            size: 10,
            totalItems: 0,
            totalPages: 1
        };
    }
    try {
        const data = await api.getModerationBans(token, guildId, params);
        return {
            success: true,
            bans: data?.bans ?? [],
            auditLogAvailable: Boolean(data?.auditLogAvailable),
            page: data?.page ?? 0,
            size: data?.size ?? 10,
            totalItems: data?.totalItems ?? 0,
            totalPages: data?.totalPages ?? 1
        };
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error ? error.message : "Gagal memuat daftar ban dari Discord.",
            bans: [],
            auditLogAvailable: false,
            page: 0,
            size: 10,
            totalItems: 0,
            totalPages: 1
        };
    }
}

export async function unbanMember(guildId: string, userId: string) {
    const token = await getSessionToken();
    if (!token) return { success: false, message: "Sesi tidak ditemukan, silakan login ulang." };
    try {
        await api.unbanModerationMember(token, guildId, userId);
        return { success: true };
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error ? error.message : "Gagal mencabut ban di Discord."
        };
    }
}
