import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api, getSessionToken, getGuildCached } from "@/lib/api";
import Component from "@/components/dashboard/[id]/moderation/Component";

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

export default async function Moderation({ params }: { params: Promise<{ id: string }> }) {
    const cookieStore = await cookies();
    const { id } = await params;
    const initialLang = (cookieStore.get("NEXT_LOCALE")?.value as "en" | "id") || "en";
    const token = await getSessionToken();

    if (!token) redirect("/auth");

    let initialData: any = {
        guild: null,
        config: {
            guildId: "",
            settings: {
                profanity_filter: false,
                anti_links: false,
                anti_spam: false,
                caps_filter: false,
                max_caps_percentage: 50,
                log_channel_id: '',
                protected_channels: [],
                protected_roles: []
            }
        },
        punishments: [],
        badwords: []
    };
    
    const [moderationResult, userResult, guildResult] = await Promise.allSettled([
        api.getModeration(token, id),
        api.getUser(token),
        getGuildCached(token, id)
    ]);

    if (moderationResult.status === "fulfilled") {
        const { guildId, settings, punishments, badwords } = moderationResult.value;
        initialData = { ...initialData, config: { guildId, settings }, punishments, badwords };
    } else {
        console.error(`[Moderation/${id}] Gagal mengambil moderation config:`, moderationResult.reason);
    }

    const user = userResult.status === "fulfilled" ? userResult.value : null;
    if (userResult.status === "rejected") {
        console.error(`[Moderation/${id}] Gagal mengambil user:`, userResult.reason);
    }

    if (guildResult.status === "fulfilled") {
        initialData.guild = guildResult.value;
    } else {
        console.error(`[Moderation/${id}] Gagal mengambil guild:`, guildResult.reason);
    }

    return (
        <Component
            user={user}
            serverId={id}
            initialData={initialData}
            initialLang={initialLang}
        />
    );
}