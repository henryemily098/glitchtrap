"use server"

import { api, getSessionToken, ApiError } from "@/lib/api";

export type CreateFeedResult =
    | { success: true; feed: any }
    | { success: false; errorCode: "INVALID" | "NOT_FOUND" | "LIMIT_OR_DUPLICATE" | "UNKNOWN"; message?: string };

export async function addNotificationFeed(guildId: string, payload: {
    platform: "youtube" | "twitch";
    channelInput: string;
    discordChannelId: string;
    customMessage: string;
    messageType: "plain" | "embed";
}): Promise<CreateFeedResult> {
    const token = await getSessionToken();
    if (!token) return { success: false, errorCode: "UNKNOWN" };

    try {
        const feed = await api.createNotificationFeed(token, guildId, payload);
        return { success: true, feed };
    } catch (error) {
        if (error instanceof ApiError) {
            if (error.status === 400) return { success: false, errorCode: "INVALID", message: error.message };
            if (error.status === 404) return { success: false, errorCode: "NOT_FOUND", message: error.message };
            if (error.status === 409) return { success: false, errorCode: "LIMIT_OR_DUPLICATE", message: error.message };
        }
        console.error(`[Notification/${guildId}] Gagal menambah feed:`, error);
        return { success: false, errorCode: "UNKNOWN" };
    }
}

export async function removeNotificationFeed(guildId: string, feedId: number): Promise<boolean> {
    const token = await getSessionToken();
    if (!token) return false;

    try {
        await api.deleteNotificationFeed(token, guildId, feedId);
        return true;
    } catch (error) {
        console.error(`[Notification/${guildId}] Gagal menghapus feed ${feedId}:`, error);
        return false;
    }
}
