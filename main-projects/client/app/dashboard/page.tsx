import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api, getSessionToken } from "@/lib/api";

import Component from "@/components/dashboard/Component";

import logo from "@/assets/logo.png";
import favicon from "@/assets/favicon.ico";
import favicon_16 from "@/assets/favicon-16x16.png";
import favicon_32 from "@/assets/favicon-32x32.png";
import appleIcon from "@/assets/apple-touch-icon.png";

const originDomain = process.env.NEXT_PUBLIC_DOMAIN;

export const metadata: Metadata = {
    title: "Dashboard - Glitchtrap",
    description: "Discord Bot that based on Five Nights at Freddy's character.",
    keywords: ["discord bot", "dashboard", "glitchtrap"],
    openGraph: {
        title: "Dashboard - Glitchtrap",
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
        title: "Dashboard - Glitchtrap",
        description: "Discord Bot that based on Five Nights at Freddy's character.",
        images: [logo.src],
    },
    icons: {
        icon: [favicon.src, favicon_16.src, favicon_32.src],
        shortcut: [favicon.src, favicon_16.src, favicon_32.src],
        apple: [appleIcon.src]
    }
};

interface DiscordGuild {
  id: string;
  name: string;
  icon: string | null;
  owner: boolean;
  permissions: string; // API mengembalikan string desimal
  features: string[];
}

export default async function Dashboard() {
    const cookieStore = await cookies();
    const currentLang = (cookieStore.get("NEXT_LOCALE")?.value as "en" | "id") || "en";
    const token = await getSessionToken();

    if (!token) redirect("/auth");
    
    const [user, guilds, clientGuilds] = await Promise.all([
        api.getUser(token),
        api.getUserGuilds(token),
        api.getBotGuilds(token),
    ]);

    const clientGuildIds = new Set(clientGuilds.map((guild: DiscordGuild) => guild.id));
    const filteredUserGuilds = guilds.map((guild: DiscordGuild) => ({
        ...guild,
        botJoined: clientGuildIds.has(guild.id),
    }));

    return <Component user={user} initialServers={filteredUserGuilds} initialLang={currentLang} />;
}