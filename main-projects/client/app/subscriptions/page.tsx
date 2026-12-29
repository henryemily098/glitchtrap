import type { Metadata } from "next";
import { cookies } from "next/headers";
import { api, getSessionToken } from "@/lib/api";

import Component from "@/components/subscriptions/Component";

export const metadata: Metadata = {
    title: "Subscriptions - Glitchtrap",
    description: "Explore the Glitchtrap subscription plan."
};

export default async function SubscriptionsPage() {
    const cookieStore = await cookies();
    const currentLang = (cookieStore.get("NEXT_LOCALE")?.value as "en" | "id") || "id";
    const token = await getSessionToken();

    let user = null;
    if (token) {
        const [userResult] = await Promise.allSettled([api.getUser(token)]);
        user = userResult.status === "fulfilled" ? userResult.value : null;
    }

    return <Component user={user} initialLang={currentLang} />;
}
