"use client";

import { useState } from "react";
import { BsBell, BsYoutube, BsTwitch } from "react-icons/bs";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/dashboard/[id]/Sidebar";
import NotificationForm from "@/components/dashboard/[id]/notification/NotificationForm";
import NotificationFeeds from "@/components/dashboard/[id]/notification/NotificationFeeds";

// Eksport tipe data dinamis untuk konsumsi sub-komponen
export interface StreamFeed {
    id: number;
    platform: "youtube" | "twitch";
    channelId: string;
    channelName: string;
    channelUrl: string;
    discordChannelId: string;
    customMessage: string;
    messageType: "plain" | "embed";
}

interface DiscordChannel {
    id: string;
    name: string;
    type: number;
}

interface NotificationData {
    guild: {
        info: any;
        channels: DiscordChannel[];
    };
    feeds: StreamFeed[];
}

interface NotificationClientProps {
    user: any;
    serverId: string;
    initialLang: "en" | "id";
    initialData: NotificationData;
    platform?: "youtube" | "twitch";
}

const content = {
    en: {
        all: {
            nodeTitle: "LIVE_STREAM_BROADCAST_NODE",
            mainTitle: "Stream Integrator Pipeline",
            subTitle: "Link dynamic telemetry vectors (YouTube, Twitch, etc.) to automatically transmit alerts inside Discord."
        },
        youtube: {
            nodeTitle: "YOUTUBE_FEED_NODE",
            mainTitle: "YouTube Notifications",
            subTitle: "Connect YouTube channels to automatically send upload and livestream alerts to Discord."
        },
        twitch: {
            nodeTitle: "TWITCH_STREAM_NODE",
            mainTitle: "Twitch Notifications",
            subTitle: "Connect Twitch streamers to automatically announce live broadcasts inside Discord."
        }
    },
    id: {
        all: {
            nodeTitle: "SIMPUL_SIARAN_LANGSUNG",
            mainTitle: "Saluran Pipa Integrator Aliran",
            subTitle: "Hubungkan vektor telemetri dinamis (YouTube, Twitch, dll.) untuk mengirimkan peringatan otomatis di Discord."
        },
        youtube: {
            nodeTitle: "SIMPUL_FEED_YOUTUBE",
            mainTitle: "Notifikasi YouTube",
            subTitle: "Hubungkan channel YouTube untuk mengirim notifikasi upload dan livestream otomatis ke Discord."
        },
        twitch: {
            nodeTitle: "SIMPUL_STREAM_TWITCH",
            mainTitle: "Notifikasi Twitch",
            subTitle: "Hubungkan streamer Twitch untuk mengumumkan siaran langsung otomatis di Discord."
        }
    }
};

export default function NotificationComponent({ user, serverId, initialLang, initialData, platform }: NotificationClientProps) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const [feeds, setFeeds] = useState<StreamFeed[]>(initialData.feeds);
    const t = content[lang][platform || "all"];

    const visibleFeeds = platform ? feeds.filter((f) => f.platform === platform) : feeds;

    const badgeStyle =
        platform === "youtube"
            ? "text-red-400 bg-red-950/40 border-red-500/30"
            : "text-purple-400 bg-purple-950/40 border-purple-500/30";

    const BadgeIcon = platform === "youtube" ? BsYoutube : platform === "twitch" ? BsTwitch : BsBell;

    const onLanguageChange = (selectedLang: "en" | "id") => {
        setLang(selectedLang);
        document.cookie = `NEXT_LOCALE=${selectedLang}; path=/; max-age=31536000; SameSite=Lax`;
    };

    return (
        <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-purple-500 selection:text-black">
            <Navbar user={user} currentLang={lang} changeLang={onLanguageChange} />

            {/* STRUKTUR TATA LETAK UTAMA (Rata Kiri Penuh + Aman Mobile) */}
            <div className="flex pt-20 h-auto md:h-[calc(100vh)] overflow-y-auto md:overflow-hidden w-full">
                <Sidebar serverId={serverId} serverData={initialData.guild.info} lang={lang} />

                {/* PANEL UTAMA: Lebar penuh 'max-w-none' menempel ke sidebar */}
                <main className="w-full md:flex-1 md:overflow-y-auto p-4 md:p-8 bg-[#09070c] scroll-smooth pb-24 md:pb-8">
                    <div className="w-full max-w-none space-y-6 md:space-y-8 font-mono text-xs text-gray-300">

                        {/* HEADLINE MATRIX */}
                        <div className="space-y-2">
                            <div className={`inline-flex items-center gap-2 px-2.5 py-0.5 text-[10px] border rounded-full ${badgeStyle}`}>
                                <BadgeIcon className="w-3 h-3 animate-pulse" /> {t.nodeTitle}
                            </div>
                            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white">{t.mainTitle}</h1>
                            <p className="text-[11px] text-gray-400 font-sans">{t.subTitle}</p>
                        </div>

                        {/* GRID STRUKTUR IMPLEMENTASI */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8 items-start w-full">

                            {/* KOLOM KIRI: Form Pendaftaran Adaptif */}
                            <div className="lg:col-span-1">
                                <NotificationForm
                                    serverId={serverId}
                                    channels={initialData.guild.channels}
                                    lang={lang}
                                    lockedPlatform={platform}
                                    currentCount={{
                                        youtube: feeds.filter(f => f.platform === "youtube").length,
                                        twitch: feeds.filter(f => f.platform === "twitch").length
                                    }}
                                    onFeedAdded={(newFeed) => setFeeds([newFeed, ...feeds])}
                                />
                            </div>

                            {/* KOLOM KANAN: Monitoring Grid & Hapus Feed */}
                            <div className="lg:col-span-2 w-full flex flex-col">
                                <NotificationFeeds
                                    serverId={serverId}
                                    feeds={visibleFeeds}
                                    channels={initialData.guild.channels}
                                    lang={lang}
                                    onFeedDeleted={(id) => setFeeds(feeds.filter(f => f.id !== id))}
                                />
                            </div>

                        </div>

                    </div>
                </main>
            </div>
        </div>
    );
}
