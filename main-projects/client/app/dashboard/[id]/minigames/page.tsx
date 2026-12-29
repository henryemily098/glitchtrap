import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api, getSessionToken, getGuildCached } from "@/lib/api";
import { minigameList } from "@/data/minigames";
import Component from "@/components/dashboard/[id]/minigames/Component";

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

export default async function MiniGamesPage({ params }: { params: Promise<{ id: string }> }) {
    const cookieStore = await cookies();
    const { id } = await params;
    const initialLang = (cookieStore.get("NEXT_LOCALE")?.value as "en" | "id") || "en";
    const token = await getSessionToken();

    if (!token) redirect("/auth");

    // Mengambil data user, guild, DAN status per-guild minigame (disabled
    // list) dari API internal secara paralel.
    const [userResult, guildResult, minigamesResult] = await Promise.allSettled([
        api.getUser(token),
        getGuildCached(token, id),
        api.getMinigames(token, id),
    ]);
    if(userResult.status === "rejected" || guildResult.status === "rejected") {
        redirect(`/dashboard/${id}`);
    }

    // Gagal ambil status per-guild (misal backend baru deploy & belum ada
    // config buat guild ini) - fail-open ke "belum ada yang di-disable",
    // bukan bikin seluruh halaman gagal load.
    const disabledGames: string[] = minigamesResult.status === "fulfilled"
        ? (minigamesResult.value?.disabledGames || [])
        : [];

    // Cuma tampilkan game yang memang sudah "dirilis" secara global
    // (`enabled: true` di katalog hardcode). Game yang belum dirilis nggak
    // ditampilkan sebagai opsi yang bisa di-toggle admin server, karena
    // status itu dikontrol dari kode/deploy, bukan dari dashboard.
    const games = minigameList
        .filter((game) => game.enabled)
        .map((game) => ({ ...game, enabled: !disabledGames.includes(game.id) }));

    let initialData = {
        guild: {
            info: guildResult.value,
            channels: guildResult.value?.channels || []
        },
        settings: {
            guildId: id,
            games
        },
    };

    return (
        <Component
            user={userResult.status === "fulfilled" ? userResult.value : null}
            serverId={id}
            initialData={initialData}
            initialLang={initialLang}
        />
    );
}