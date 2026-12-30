import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { minigameList } from "@/data/minigames";
import { api } from "@/lib/api";
import Component from "@/components/minigames/[id]/[gameId]/Component";

import logo from "@/assets/logo.png";
import favicon from "@/assets/favicon.ico";
import favicon_16 from "@/assets/favicon-16x16.png";
import favicon_32 from "@/assets/favicon-32x32.png";
import appleIcon from "@/assets/apple-touch-icon.png";

const originDomain = process.env.NEXT_PUBLIC_DOMAIN;

type MinigameItem = typeof minigameList[number];
export const metadata: Metadata = {
    title: "Minigames - Glitchtrap",
    description: "Discord Bot that based on Five Nights at Freddy's character.",
    keywords: ["discord bot", "dashboard", "glitchtrap"],
    openGraph: {
        title: "Minigames - Glitchtrap",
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
        title: "Minigames - Glitchtrap",
        description: "Discord Bot that based on Five Nights at Freddy's character.",
        images: [logo.src],
    },
    icons: {
        icon: [favicon.src, favicon_16.src, favicon_32.src],
        shortcut: [favicon.src, favicon_16.src, favicon_32.src],
        apple: [appleIcon.src]
    }
};

export default async function Leveling({ params }: { params: Promise<{ id: string, gameId: string }> }) {
    const cookieStore = await cookies();
    const { id, gameId } = await params;
    const initialLang = (cookieStore.get("NEXT_LOCALE")?.value as "en" | "id") || "en";

    const minigameMap = new Map<string, MinigameItem>(
        minigameList.map(item => [item.id, item])
    );
    const game = minigameMap.get(gameId);
    // Nggak ada di katalog SAMA SEKALI, atau memang belum dirilis secara
    // global (`enabled: false` di data/minigames.ts) - dua-duanya diperlakukan
    // sama seperti sebelumnya: redirect, bukan cuma soal per-guild.
    if(!game || !game.enabled) {
        redirect("/");
    }

    // Endpoint publik ini boleh gagal (misal backend lagi down) - fail-open
    // supaya minigame tetap bisa dimainkan daripada nge-block semua orang
    // gara-gara satu request status gagal. redirect() Next.js melempar
    // exception khusus (NEXT_REDIRECT) buat kerja - makanya dipanggil DI LUAR
    // try/catch, biar nggak ketangkep sebagai "error" biasa dan malah gagal redirect.
    let disabledGames: string[] = [];
    let minigamesEnabled = true;
    try {
        const status = await api.getPublicMinigames(id);
        disabledGames = status?.disabledGames || [];
        if (typeof status?.minigamesEnabled === "boolean") {
            minigamesEnabled = status.minigamesEnabled;
        }
    } catch (error) {
        console.error(`[Minigames/${id}/${gameId}] Gagal ambil status per-guild, fail-open:`, error);
    }

    const blockedReason: "module_disabled" | "game_disabled" | null = !minigamesEnabled
        ? "module_disabled"
        : disabledGames.includes(gameId)
        ? "game_disabled"
        : null;

    return (
        <Component
            guildId={id}
            gameId={gameId}
            initialLang={initialLang}
            blockedReason={blockedReason}
        />
    );
}