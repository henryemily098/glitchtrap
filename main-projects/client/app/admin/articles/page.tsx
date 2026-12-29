import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation"
import { api, getSessionToken } from "@/lib/api";

import Component from "@/components/admin/articles/Component";

import logo from "@/assets/logo.png";
import favicon from "@/assets/favicon.ico";
import favicon_16 from "@/assets/favicon-16x16.png";
import favicon_32 from "@/assets/favicon-32x32.png";
import appleIcon from "@/assets/apple-touch-icon.png";

const originDomain = process.env.NEXT_PUBLIC_DOMAIN;

export const metadata: Metadata = {
    title: "Articles - Admin - Glitchtrap",
    description: "Discord Bot that based on Five Nights at Freddy's character.",
    keywords: ["discord bot", "dashboard", "glitchtrap"],
    openGraph: {
        title: "Articles - Admin - Glitchtrap",
        description: "Discord Bot that based on Five Nights at Freddy's character.",
        url: originDomain,
        siteName: "Glitchtrap",
        images: [
        {
            url: logo.src,
            width: logo.width,
            height: logo.height,
        },
        ],
        locale: "id_ID",
        type: "website",
    },
    twitter: {
        card: "summary_large_image",
        title: "Articles - Admin - Glitchtrap",
        description: "Discord Bot that based on Five Nights at Freddy's character.",
        images: [logo.src],
    },
    icons: {
        icon: [favicon.src, favicon_16.src, favicon_32.src],
        shortcut: [favicon.src, favicon_16.src, favicon_32.src],
        apple: [appleIcon.src]
    }
};

export default async function AdminArticles() {
    const cookieStore = await cookies();
    const currentLang = (cookieStore.get("NEXT_LOCALE")?.value as "en" | "id") || "en";
    const token = await getSessionToken();

    let user = null;
    if(token) {
        const [userResult] = await Promise.allSettled([
            api.getUser(token)
        ]);
        user = userResult.status === "fulfilled" ? userResult.value : null;
    }
    if(!user) {
        redirect("/auth");
    }

    let initialArticles: any[] = [];
    if (token) {
        try {
            const result = await api.getAdminArticles(token, undefined, undefined, 0, 100);
            initialArticles = result?.content ?? [];
        } catch {
            initialArticles = [];
        }
    }

    return <Component user={user} initialLang={currentLang} initialArticles={initialArticles} />;
}