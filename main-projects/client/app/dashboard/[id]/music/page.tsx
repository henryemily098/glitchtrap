import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api, getSessionToken, getGuildCached } from "@/lib/api";
import Component from "@/components/dashboard/[id]/music/Component";

import logo from "@/assets/logo.png";
import favicon from "@/assets/favicon.ico";
import favicon_16 from "@/assets/favicon-16x16.png";
import favicon_32 from "@/assets/favicon-32x32.png";
import appleIcon from "@/assets/apple-touch-icon.png";

const originDomain = process.env.NEXT_PUBLIC_DOMAIN;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
    const { id } = await params;
    const token = await getSessionToken();

    let guildName = "Dashboard"; // fallback kalau belum login / gagal fetch

    if (token) {
        try {
            const guild = await getGuildCached(token, id);
            guildName = guild?.info?.name || guildName;
        } catch (error) {
            console.error(`[Dashboard/${id}] Gagal mengambil nama guild buat metadata:`, error);
        }
    }

    const title = `${guildName} - Glitchtrap`;
    const description = "Discord Bot that based on Five Nights at Freddy's character.";

    return {
        title,
        description,
        keywords: ["discord bot", "dashboard", "glitchtrap"],
        openGraph: {
            title,
            description,
            url: `${originDomain}/dashboard/${id}`,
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
            title,
            description,
            images: [logo.src],
        },
        icons: {
            icon: [favicon.src, favicon_16.src, favicon_32.src],
            shortcut: [favicon.src, favicon_16.src, favicon_32.src],
            apple: [appleIcon.src]
        }
    };
}

export default async function MusicPage({ params }: { params: Promise<{ id: string }> }) {
    const cookieStore = await cookies();
    const token = await getSessionToken();
    const { id } = await params;
    const lang = (cookieStore.get("NEXT_LOCALE")?.value as "en" | "id") || "en";

    if (!token) redirect("/auth");

    const [userResult, guildResult] = await Promise.allSettled([
        api.getUser(token),
        getGuildCached(token, id)
    ]);

    if (!guildResult) redirect("/dashboard");
    // WS_PUBLIC_URL: alamat backend yang bisa dijangkau BROWSER (mis. wss://api.domain.com),
    // isi kalau API_DOMAIN adalah alamat internal Docker.
    const wsBase = (process.env.WS_PUBLIC_URL || process.env.API_DOMAIN || "").replace(/^http/, "ws").replace(/\/+$/, "");

    return (
        <Component 
            user={userResult} 
            serverId={id} 
            initialLang={lang} 
            guildInfo={guildResult}
            wsBase={wsBase}
        />
    );
}