"use server";

import { api, getSessionToken } from "@/lib/api";

export async function fetchTableRowsAction(tableName: string, page: number, size: number) {
    const token = await getSessionToken();
    if (!token) return { success: false, message: "Sesi tidak ditemukan, silakan login ulang." };

    try {
        const result = await api.getDatabaseTableRows(token, tableName, page, size);
        return { success: true, result };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : "Gagal memuat data tabel." };
    }
}
