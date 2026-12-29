import type { Metadata } from "next";
import { cookies } from "next/headers";
import { api, getSessionToken } from "@/lib/api";
import Component from "@/components/guides/Component";

export const metadata: Metadata = {
    title: "Documentation - Glitchtrap",
    description: "Complete documentation, command reference, and setup guide for the Glitchtrap Discord bot."
};

export default async function GuidesPage() {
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
