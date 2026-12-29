import type { Metadata } from "next";
import { cookies } from "next/headers";
import { api, getSessionToken } from "@/lib/api";

import Component from "@/components/articles/Component";

import logo from "@/assets/logo.png";
import favicon from "@/assets/favicon.ico";
import favicon_16 from "@/assets/favicon-16x16.png";
import favicon_32 from "@/assets/favicon-32x32.png";
import appleIcon from "@/assets/apple-touch-icon.png";

const originDomain = process.env.NEXT_PUBLIC_DOMAIN;

export const metadata: Metadata = {
    title: "Articles - Glitchtrap",
    description: "Discord Bot that based on Five Nights at Freddy's character.",
    keywords: ["discord bot", "dashboard", "glitchtrap"],
    openGraph: {
        title: "Articles - Glitchtrap",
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
        title: "Articles - Glitchtrap",
        description: "Discord Bot that based on Five Nights at Freddy's character.",
        images: [logo.src],
    },
    icons: {
        icon: [favicon.src, favicon_16.src, favicon_32.src],
        shortcut: [favicon.src, favicon_16.src, favicon_32.src],
        apple: [appleIcon.src]
    }
};

export default async function Articles() {
    const cookieStore = await cookies();
    const currentLang = (cookieStore.get("NEXT_LOCALE")?.value as "en" | "id") || "en";
    const token = await getSessionToken();

    let user = null;
    if(token) {
        const [userResult] = await Promise.all([
            api.getUser(token)
        ]);
        user = userResult;
    }

    // size=100 - ngambil semua artikel sekaligus (bukan server-side
    // pagination) supaya UX search/filter kategori di Component.tsx (yang
    // sebelumnya nyaring DUMMY_ARTICLES di client) tetap kerja PERSIS sama
    // tanpa perlu didesain ulang jadi server-driven - desainnya nggak
    // berubah, cuma sumber datanya yang ganti dari dummy ke API asli.
    let initialArticles: any[] = [];
    try {
        const result = await api.getPublicArticles(undefined, undefined, 0, 100);
        initialArticles = result?.content ?? [];
    } catch {
        initialArticles = [];
    }

    return <Component user={user} initialLang={currentLang} initialArticles={initialArticles} />;
}