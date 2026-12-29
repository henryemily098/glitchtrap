"use server";

import { api, getSessionToken, ApiError } from "@/lib/api";

export async function saveRoleAssignAction(serverId: string, autoRoles: string[], roleAssignEnabled: boolean) {
    const token = await getSessionToken();
    if (!token) return { success: false, message: "Sesi tidak ditemukan, silakan login ulang." };

    try {
        await api.saveAutoRoles(token, serverId, autoRoles, roleAssignEnabled);
        return { success: true, message: "Auto Roles updated successfully!" };
    } catch (error) {
        const message = error instanceof ApiError ? error.message : "Failed to update Auto Roles.";
        console.error(`[RoleAssign/${serverId}] Gagal menyimpan:`, error);
        return { success: false, message };
    }
}
