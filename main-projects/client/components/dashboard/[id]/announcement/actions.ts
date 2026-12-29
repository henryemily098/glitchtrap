"use server";

import { api, getSessionToken } from "@/lib/api";

export async function sendAnnouncementAction(guildId: string, formData: FormData) {
    const token = await getSessionToken();
    if (!token) {
        return { ok: false, error: "Sesi login telah berakhir. Silakan login kembali." };
    }

    try {
        const data = await api.sendAnnouncement(token, guildId, formData);
        return { ok: true, data };
    } catch (err: any) {
        return { ok: false, error: err?.message || "Gagal mengirim pengumuman ke Discord." };
    }
}

export async function getAnnouncementHistoryAction(guildId: string, page = 0, size = 10) {
    const token = await getSessionToken();
    if (!token) {
        return { ok: false, error: "Sesi login telah berakhir. Silakan login kembali." };
    }

    try {
        const data = await api.getAnnouncementHistory(token, guildId, page, size);
        return { ok: true, data };
    } catch (err: any) {
        return { ok: false, error: err?.message || "Gagal memuat riwayat pengumuman." };
    }
}

export async function getAnnouncementMessageAction(guildId: string, announcementId: number) {
    const token = await getSessionToken();
    if (!token) {
        return { ok: false, error: "Sesi login telah berakhir. Silakan login kembali." };
    }

    try {
        const data = await api.getAnnouncementMessage(token, guildId, announcementId);
        return { ok: true, data };
    } catch (err: any) {
        return { ok: false, error: err?.message || "Gagal memuat isi pesan dari Discord." };
    }
}

export async function deleteAnnouncementAction(guildId: string, announcementId: number) {
    const token = await getSessionToken();
    if (!token) {
        return { ok: false, error: "Sesi login telah berakhir. Silakan login kembali." };
    }

    try {
        await api.deleteAnnouncement(token, guildId, announcementId);
        return { ok: true };
    } catch (err: any) {
        return { ok: false, error: err?.message || "Gagal menghapus pengumuman." };
    }
}
