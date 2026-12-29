import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api, getSessionToken } from "@/lib/api";

import Component from "@/components/admin/subscriptions/Component";

export const metadata: Metadata = {
    title: "Subscriptions - Admin Glitchtrap",
    description: "Manage all Glitchtrap subscriptions and grant plans to guilds or users."
};

export default async function AdminSubscriptionsPage() {
    const cookieStore = await cookies();
    const currentLang = (cookieStore.get("NEXT_LOCALE")?.value as "en" | "id") || "id";
    const token = await getSessionToken();

    let user = null;
    if (token) {
        const [userResult] = await Promise.allSettled([api.getUser(token)]);
        user = userResult.status === "fulfilled" ? userResult.value : null;
    }
    if (!user) {
        redirect("/auth");
    }

    const isOwner = user.id === "452264675099541505";
    const canManage = isOwner || user.role === "owner" || user.role === "admin";

    let initialSubscriptions: any[] = [];
    let initialSummary = { total: 0, active: 0, lifetime: 0, expired: 0, revoked: 0 };

    if (canManage && token) {
        const [listRes, summaryRes] = await Promise.allSettled([
            api.getAdminSubscriptions(token),
            api.getAdminSubscriptionSummary(token)
        ]);
        initialSubscriptions = listRes.status === "fulfilled" ? listRes.value : [];
        initialSummary = summaryRes.status === "fulfilled" ? summaryRes.value : initialSummary;
    }

    return (
        <Component
            user={user}
            initialLang={currentLang}
            initialSubscriptions={initialSubscriptions}
            initialSummary={initialSummary}
        />
    );
}
