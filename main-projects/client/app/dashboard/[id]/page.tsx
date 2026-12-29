import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api, getSessionToken, getGuildCached } from "@/lib/api";
import Component from "@/components/dashboard/[id]/Component";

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

export default async function Guild({ params }: { params: Promise<{ id: string }> }) {
    const cookieStore = await cookies();
    const initialLang = (cookieStore.get("NEXT_LOCALE")?.value as "en" | "id") || "en";
    const { id } = await params;
    const token = await getSessionToken();

    if (!token) redirect("/auth");

    let initialConfig: any = {
        guild: null,
        prefix: "g!",
        nickname: "",
        moderator_roles: [],
        language: "en",
        moderation_enabled: true,
        music_enabled: true,
        leveling_enabled: false,
        minigames_enabled: true,
        notifications_enabled: true,
        starboard_enabled: false,
        welcome_enabled: false
    };

    const [configResult, userResult, guildResult] = await Promise.allSettled([
        api.getConfiguration(token, id),
        api.getUser(token),
        getGuildCached(token, id),
    ]);

    if (configResult.status === "fulfilled") {
        initialConfig = { ...initialConfig, ...configResult.value.settings };
    } else {
        console.error(`[Dashboard/${id}] Gagal mengambil configuration:`, configResult.reason);
    }

    const user = userResult.status === "fulfilled" ? userResult.value : null;
    if (userResult.status === "rejected") {
        console.error(`[Dashboard/${id}] Gagal mengambil user:`, userResult.reason);
    }

    if (guildResult.status === "fulfilled") {
        initialConfig.guild = guildResult.value;
        initialConfig.nickname = guildResult.value?.clientMember?.nick || "";
    } else {
        console.error(`[Dashboard/${id}] Gagal mengambil guild:`, guildResult.reason);
        redirect("/dashboard");
    }

    return (
        <Component
            user={user}
            serverId={id}
            initialData={initialConfig}
            initialLang={initialLang}
        />
    );
}
