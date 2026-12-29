import type { Metadata } from "next";
import { cookies } from "next/headers";
import { api, getSessionToken } from "@/lib/api";
import Component from "@/components/terms/Component";

export const metadata: Metadata = {
    title: "Terms of Service - Glitchtrap",
    description: "Terms of Service governing the use of the Glitchtrap Discord bot and web dashboard."
};

export default async function TermsPage() {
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
