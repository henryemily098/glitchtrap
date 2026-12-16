import type { Metadata } from "next";
import { api, getSessionToken } from "@/lib/api";
import { cookies } from "next/headers";

import Component from "@/components/home/Component";

import logo from "@/assets/logo.png";
import favicon from "@/assets/favicon.ico";
import favicon_16 from "@/assets/favicon-16x16.png";
import favicon_32 from "@/assets/favicon-32x32.png";
import appleIcon from "@/assets/apple-touch-icon.png";
const originDomain = process.env.NEXT_PUBLIC_DOMAIN;

export const metadata: Metadata = {
  title: "Home - Glitchtrap",
  description: "Discord Bot that based on Five Nights at Freddy's character.",
  keywords: ["discord bot", "dashboard", "glitchtrap"],
  openGraph: {
    title: "Home - Glitchtrap",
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
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Home - Glitchtrap",
    description: "Discord Bot that based on Five Nights at Freddy's character.",
    images: [logo.src],
  },
  icons: {
    icon: [favicon.src, favicon_16.src, favicon_32.src],
    shortcut: [favicon.src, favicon_16.src, favicon_32.src],
    apple: [appleIcon.src]
  }
};

export default async function Home() {
  const cookieStore = await cookies();
  const initialLang = (cookieStore.get("NEXT_LOCALE")?.value as "en" | "id") || "en";
  const token = await getSessionToken();

  let user = null;
  if (token) {
    try {
      user = await api.getUser(token);
    } catch (error) {
      console.error("[Home] Gagal mengambil data user:", error);
    }
  }

  return <Component user={user} initialLang={initialLang} />;
}