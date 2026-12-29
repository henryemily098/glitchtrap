import type { Metadata } from "next";
import { cookies } from "next/headers";
import { api, getSessionToken } from "@/lib/api";
import Component from "@/components/privacy/Component";

export const metadata: Metadata = {
    title: "Privacy Protocol - Glitchtrap",
    description: "Privacy Policy explaining what data Glitchtrap collects, stores, and how you can manage or delete it."
};

export default async function PrivacyPage() {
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
