"use server";

import { api, getSessionToken } from "@/lib/api";

export async function giveSubscriptionAction(payload: {
    targetType: "GUILD" | "USER";
    targetId: string;
    plan: string;
    source?: string;
    durationDays?: number;
    lifetime?: boolean;
    expiresAt?: string;
    note?: string;
}) {
    const token = await getSessionToken();
    if (!token) return { success: false, message: "Sesi tidak ditemukan, silakan login ulang." };

    try {
        const subscription = await api.createAdminSubscription(token, payload);
        const summary = await api.getAdminSubscriptionSummary(token);
        return { success: true, subscription, summary };
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error ? error.message : "Gagal memberikan subscription."
        };
    }
}

export async function updateSubscriptionAction(id: number, payload: {
    plan?: string;
    status?: string;
    source?: string;
    extendDays?: number;
    lifetime?: boolean;
    expiresAt?: string;
    note?: string;
}) {
    const token = await getSessionToken();
    if (!token) return { success: false, message: "Sesi tidak ditemukan, silakan login ulang." };

    try {
        const subscription = await api.updateAdminSubscription(token, id, payload);
        const summary = await api.getAdminSubscriptionSummary(token);
        return { success: true, subscription, summary };
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error ? error.message : "Gagal memperbarui subscription."
        };
    }
}

export async function deleteSubscriptionAction(id: number) {
    const token = await getSessionToken();
    if (!token) return { success: false, message: "Sesi tidak ditemukan, silakan login ulang." };

    try {
        await api.deleteAdminSubscription(token, id);
        const summary = await api.getAdminSubscriptionSummary(token);
        return { success: true, summary };
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error ? error.message : "Gagal menghapus subscription."
        };
    }
}

export async function fetchSubscriptionsAction(params?: {
    status?: string;
    targetType?: string;
    search?: string;
}) {
    const token = await getSessionToken();
    if (!token) return { success: false, message: "Sesi tidak ditemukan, silakan login ulang." };

    try {
        const [subscriptions, summary] = await Promise.all([
            api.getAdminSubscriptions(token, params),
            api.getAdminSubscriptionSummary(token)
        ]);
        return { success: true, subscriptions, summary };
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error ? error.message : "Gagal memuat daftar subscription."
        };
    }
}
