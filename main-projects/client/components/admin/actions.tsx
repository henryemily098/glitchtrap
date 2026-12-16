"use server";

import { api, getSessionToken } from "@/lib/api";

export async function assignStaffAction(discordId: string, username: string, role: string) {
    const token = await getSessionToken();
    if (!token) return { success: false, message: "Sesi tidak ditemukan, silakan login ulang." };

    try {
        const staff = await api.assignAdminStaff(token, { discordId, username, role });
        return { success: true, staff };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : "Gagal memberikan role." };
    }
}

export async function revokeStaffAction(discordId: string) {
    const token = await getSessionToken();
    if (!token) return { success: false, message: "Sesi tidak ditemukan, silakan login ulang." };

    try {
        await api.revokeAdminStaff(token, discordId);
        return { success: true };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : "Gagal mencabut role." };
    }
}

export async function createArticleAction(formData: FormData) {
    const token = await getSessionToken();
    if (!token) return { success: false, message: "Sesi tidak ditemukan, silakan login ulang." };

    try {
        const article = await api.createArticle(token, formData);
        return { success: true, article };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : "Gagal membuat artikel." };
    }
}

export async function updateArticleAction(id: string, formData: FormData) {
    const token = await getSessionToken();
    if (!token) return { success: false, message: "Sesi tidak ditemukan, silakan login ulang." };

    try {
        const article = await api.updateArticle(token, id, formData);
        return { success: true, article };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : "Gagal memperbarui artikel." };
    }
}

export async function deleteArticleAction(id: string) {
    const token = await getSessionToken();
    if (!token) return { success: false, message: "Sesi tidak ditemukan, silakan login ulang." };

    try {
        await api.deleteArticle(token, id);
        return { success: true };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : "Gagal menghapus artikel." };
    }
}
