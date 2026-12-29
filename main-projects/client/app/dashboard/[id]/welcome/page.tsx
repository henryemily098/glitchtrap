import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api, getSessionToken, getGuildCached } from "@/lib/api";
import Component from "@/components/dashboard/[id]/welcome/Component";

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

export default async function Welcome({ params }: { params: Promise<{ id: string }> }) {
    const cookieStore = await cookies();
    const { id } = await params;
    const initialLang = (cookieStore.get("NEXT_LOCALE")?.value as "en" | "id") || "en";
    const token = await getSessionToken();

    if (!token) redirect("/auth");

    const [userResult, guildResult, welcomeResult] = await Promise.allSettled([
        api.getUser(token),
        getGuildCached(token, id),
        api.getWelcome(token, id)
    ]);

    if (welcomeResult.status === "rejected") {
        console.error(`[Welcome/${id}] Gagal mengambil config:`, welcomeResult.reason);
    }

    const defaultSettings = {
            // --- WELCOME SETTINGS ---
            welcomeChannelId: null,
            welcomeMessageType: "card",
            welcomeContent: "Hey {user.mention}, welcome to the server! 👋",
            welcomeCardBg: null,
            welcomeText: "Welcome {user.username}!",
            welcomeSubtext: "You are member {count}",
            welcomeTextColor: "#ffffff",
            welcomeSubtextColor: "#c084fc",
            enableDM: false,
            welcomeEmbedColor: "#9333ea",
            welcomeEmbedAuthorName: null,
            welcomeEmbedAuthorUrl: null,
            welcomeEmbedAuthorIcon: null,
            welcomeEmbedTitle: "Welcome to the Server!",
            welcomeEmbedDesc: "Glad to have you here, {user.mention}!",
            welcomeEmbedThumbnail: null,
            welcomeEmbedImage: null,
            welcomeEmbedFooterText: null,
            welcomeEmbedFooterIcon: null,
            welcomeEmbedFields: [],

            // --- GOODBYE SETTINGS ---
            goodbyeChannelId: null,
            goodbyeMessageType: "card",
            goodbyeContent: "Goodbye {user.username}, we will miss you! 👋",
            goodbyeCardBg: null,
            goodbyeText: "Goodbye {user.username}!",
            goodbyeSubtext: "We hope to see you again.",
            goodbyeTextColor: "#ffffff",
            goodbyeSubtextColor: "#c084fc",
            goodbyeEmbedColor: "#ef4444",
            goodbyeEmbedAuthorName: null,
            goodbyeEmbedAuthorUrl: null,
            goodbyeEmbedAuthorIcon: null,
            goodbyeEmbedTitle: "Farewell!",
            goodbyeEmbedDesc: "{user.username} has left the server.",
            goodbyeEmbedThumbnail: null,
            goodbyeEmbedImage: null,
            goodbyeEmbedFooterText: null,
            goodbyeEmbedFooterIcon: null,
            goodbyeEmbedFields: [],

            // --- ROLE ASSIGN SETTINGS ---
            autoRoles: [] // Array of Role IDs
    };

    let initialData = {
        guild: guildResult.status === "fulfilled" ? guildResult.value : null,
        settings: {
            ...defaultSettings,
            ...(welcomeResult.status === "fulfilled" ? welcomeResult.value : {})
        }
    }
    return (
        <Component
            user={userResult.status === "fulfilled" ? userResult.value : null}
            serverId={id}
            initialData={initialData}
            initialLang={initialLang}
        />
    );
}
