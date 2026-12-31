import type { Metadata } from "next";
import { cookies } from "next/headers";
import { api, getSessionToken } from "@/lib/api";
import Component from "@/components/player/[id]/Component";

import logo from "@/assets/logo.png";
import favicon from "@/assets/favicon.ico";
import favicon_16 from "@/assets/favicon-16x16.png";
import favicon_32 from "@/assets/favicon-32x32.png";
import appleIcon from "@/assets/apple-touch-icon.png";

const originDomain = process.env.NEXT_PUBLIC_DOMAIN;

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
    const { id } = await params;

    let data = null;
    let guildName = "Server";
    try {
        data = await api.getPublicMusic(id);
        guildName = data?.guildName || guildName;
    } catch {
        // Halaman tetap dirender agar pesan "not found" tampil rapi.
    }

    const title = `${guildName} Player & Queue - Glitchtrap`;
    const description = `Lihat lagu yang sedang diputar dan antrean musik ${guildName} di Glitchtrap.`;

    return {
        title,
        description,
        keywords: ["discord bot", "music player", "queue", "glitchtrap"],
        openGraph: {
            title,
            description,
            url: `${originDomain}/player/${id}`,
            siteName: "Glitchtrap",
            images: [
                {
                    url: data?.guildIcon || logo.src,
                    width: data?.guildIcon ? 1024 : logo.width,
                    height: data?.guildIcon ? 1024 : logo.height,
                },
            ],
            locale: "id_ID",
            type: "website",
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: [data?.guildIcon || logo.src],
        },
        icons: {
            icon: [favicon.src, favicon_16.src, favicon_32.src],
            shortcut: [favicon.src, favicon_16.src, favicon_32.src],
            apple: [appleIcon.src]
        }
    };
}

export default async function PublicPlayerPage({
    params
}: {
    params: Promise<{ id: string }>;
}) {
    const cookieStore = await cookies();
    const { id } = await params;
    const initialLang = (cookieStore.get("NEXT_LOCALE")?.value as "en" | "id") || "en";

    let initialData: any = null;
    let user: any = null;
    let errored = false;

    try {
        const token = await getSessionToken();
        if (!token) {
            initialData = await api.getPublicMusic(id);
        } else {
            const [initialDataResult, userResult] = await Promise.allSettled([
                api.getPublicMusic(id),
                api.getUser(token)
            ]);
            initialData = initialDataResult.status === "fulfilled" ? initialDataResult.value : null;
            user = userResult.status === "fulfilled" ? userResult.value : null;
            if (initialDataResult.status === "rejected") errored = true;
        }
    } catch (error) {
        console.error(`[PublicPlayer/${id}] Gagal mengambil data musik publik:`, error);
        errored = true;
    }

    const wsBase = (process.env.WS_PUBLIC_URL || process.env.API_DOMAIN || "").replace(/^http/, "ws").replace(/\/+$/, "");

    return (
        <Component
            user={user}
            serverId={id}
            initialLang={initialLang}
            initialData={initialData}
            errored={errored}
            wsBase={wsBase}
        />
    );
}
