import type { Metadata } from "next";
import { cookies } from "next/headers";
import { api, getSessionToken } from "@/lib/api";
import Component from "@/components/leaderboard/[id]/Component";

import logo from "@/assets/logo.png";
import favicon from "@/assets/favicon.ico";
import favicon_16 from "@/assets/favicon-16x16.png";
import favicon_32 from "@/assets/favicon-32x32.png";
import appleIcon from "@/assets/apple-touch-icon.png";

const originDomain = process.env.NEXT_PUBLIC_DOMAIN;
const PAGE_SIZE = 10;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
    const { id } = await params;

    let data = null;
    let guildName = "Server";
    try {
        data = await api.getPublicLeaderboard(id, 0, PAGE_SIZE);
        guildName = data?.guildName || guildName;
    } catch {
        // Halaman tetap dirender walau server tidak ditemukan - Component
        // yang akan menampilkan pesan "not found"-nya ke pengunjung.
    }

    const title = `${guildName} Leaderboard - Glitchtrap`;
    const description = `Lihat papan peringkat leveling ${guildName} di Glitchtrap.`;

    return {
        title,
        description,
        keywords: ["discord bot", "leaderboard", "leveling", "glitchtrap"],
        openGraph: {
            title,
            description,
            url: `${originDomain}/leaderboard/${id}`,
            siteName: "Glitchtrap",
            images: [
                {
                    url: data ? data.guildIcon : logo.src,
                    width: data ? 1024 : logo.width,
                    height: data ? 1024 : logo.height,
                },
            ],
            locale: "id_ID",
            type: "website",
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: [
                data ? data.guildIcon : logo.src
            ],
        },
        icons: {
            icon: [favicon.src, favicon_16.src, favicon_32.src],
            shortcut: [favicon.src, favicon_16.src, favicon_32.src],
            apple: [appleIcon.src]
        }
    };
}

export default async function PublicLeaderboard({
    params,
    searchParams
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ page?: string; user?: string }>;
}) {
    const cookieStore = await cookies();
    const { id } = await params;
    const { page: pageParam, user: userParam } = await searchParams;
    const initialLang = (cookieStore.get("NEXT_LOCALE")?.value as "en" | "id") || "en";

    const page = Math.max(Number(pageParam) || 0, 0);

    let initialData: any = null;
    let user = null;
    let errored = false;

    try {
        const token = await getSessionToken();
        if(!token) initialData = await api.getPublicLeaderboard(id, page, PAGE_SIZE, userParam);
        else {
            const [initialDataResult, userResult] = await Promise.allSettled([
                api.getPublicLeaderboard(id, page, PAGE_SIZE, userParam),
                api.getUser(token)
            ]);
            initialData = initialDataResult.status === "fulfilled" ? initialDataResult.value : null;
            user = userResult.status === "fulfilled" ? userResult.value : null;
        }
    } catch (error) {
        console.error(`[PublicLeaderboard/${id}] Gagal mengambil leaderboard:`, error);
        errored = true;
    }

    return (
        <Component
            user={user}
            serverId={id}
            initialLang={initialLang}
            initialPage={page}
            initialData={initialData}
            errored={errored}
        />
    );
}