import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api, getSessionToken } from "@/lib/api";

import Component from "@/components/articles/[id]/Component";

import logo from "@/assets/logo.png";
import favicon from "@/assets/favicon.ico";
import favicon_16 from "@/assets/favicon-16x16.png";
import favicon_32 from "@/assets/favicon-32x32.png";
import appleIcon from "@/assets/apple-touch-icon.png";

const originDomain = process.env.NEXT_PUBLIC_DOMAIN;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
    const { id } = await params;

    let article = await api.getPublicArticle(id).catch(() => null);
    let title = article ? article.title.en : "Articles - Glitchtrap";
    let description = article?.summary.en || "Discord Bot that based on Five Nights at Freddy's character.";

    return {
        title,
        description,
        keywords: ["discord bot", "dashboard", "glitchtrap"],
        openGraph: {
            title,
            description,
            url: `${originDomain}/articles/${id}`,
            siteName: "Glitchtrap",
            images: [
                {
                    url: article?.bannerImage || logo.src,
                    width: article?.bannerImage ? 1280 : logo.width,
                    height: article?.bannerImage ? 720 : logo.height,
                },
            ],
            locale: "id_ID",
            type: "website",
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: [article?.bannerImage || logo.src],
        },
        icons: {
            icon: [favicon.src, favicon_16.src, favicon_32.src],
            shortcut: [favicon.src, favicon_16.src, favicon_32.src],
            apple: [appleIcon.src]
        }
    };
}

export default async function Article({ params }: { params: Promise<{ id: string }> }) {
    const cookieStore = await cookies();
    const currentLang = (cookieStore.get("NEXT_LOCALE")?.value as "en" | "id") || "en";
    const token = await getSessionToken();
    const { id } = await params;

    let user = null;
    const article = await api.getPublicArticle(id).catch(() => null);
    if(token) {
        const [userResult] = await Promise.allSettled([
            api.getUser(token)
        ]);
        user = userResult.status === "fulfilled" ? userResult.value : null;
    }
    if(!article) {
        redirect("/articles");
    }
    return <Component user={user} initialLang={currentLang} article={article} />;
}