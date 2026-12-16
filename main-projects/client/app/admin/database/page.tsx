import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api, getSessionToken } from "@/lib/api";

import Component from "@/components/admin/database/Component";

import logo from "@/assets/logo.png";
import favicon from "@/assets/favicon.ico";
import favicon_16 from "@/assets/favicon-16x16.png";
import favicon_32 from "@/assets/favicon-32x32.png";
import appleIcon from "@/assets/apple-touch-icon.png";

const originDomain = process.env.NEXT_PUBLIC_DOMAIN;

export const metadata: Metadata = {
    title: "Database - Admin - Glitchtrap",
    description: "Discord Bot that based on Five Nights at Freddy's character.",
    keywords: ["discord bot", "dashboard", "glitchtrap"],
    openGraph: {
        title: "Database - Admin - Glitchtrap",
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
        title: "Admin - Glitchtrap",
        description: "Discord Bot that based on Five Nights at Freddy's character.",
        images: [logo.src],
    },
    icons: {
        icon: [favicon.src, favicon_16.src, favicon_32.src],
        shortcut: [favicon.src, favicon_16.src, favicon_32.src],
        apple: [appleIcon.src]
    }
};

export default async function AdminDatabase() {
    const cookieStore = await cookies();
    const currentLang = (cookieStore.get("NEXT_LOCALE")?.value as "en" | "id") || "en";
    const token = await getSessionToken();

    let user = null;
    if(token) {
        const [userResult] = await Promise.allSettled([
            api.getUser(token)
        ]);
        user = userResult.status === "fulfilled" ? userResult.value : null;
    }
    if(!user) {
        redirect("/auth");
    }

    // Kalau bukan owner/admin, endpoint /admin/database/tables bakal nolak
    // (403) - daripada nge-hit endpoint yang emang bakal gagal, langsung
    // tendang balik ke /admin (halaman itu sendiri yang nampilin pesan
    // "akses ditolak" kalau perlu).
    const isOwner = user.id === "452264675099541505";
    const isAdmin = user.role === "admin";
    if (!isOwner && !isAdmin) {
        redirect("/admin");
    }

    let initialTables: any[] = [];
    if (token) {
        try {
            initialTables = await api.getDatabaseTables(token);
        } catch {
            initialTables = [];
        }
    }

    return <Component user={user} initialLang={currentLang} initialTables={initialTables} />;
}
