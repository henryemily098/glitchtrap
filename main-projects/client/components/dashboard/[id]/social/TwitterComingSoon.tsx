"use client";

import { useState } from "react";
import { BsTwitterX, BsLock, BsHash, BsBell, BsArrowRepeat, BsChatSquareQuote } from "react-icons/bs";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/dashboard/[id]/Sidebar";

interface TwitterComingSoonProps {
    user: any;
    serverId: string;
    initialLang: "en" | "id";
    guildInfo: any;
}

const content = {
    en: {
        nodeTitle: "X_TWITTER_FEED_NODE",
        mainTitle: "X / Twitter Notifications",
        subTitle: "Automatically mirror posts, threads, and updates from X / Twitter accounts straight into your Discord server.",
        bannerBadge: "COMING SOON",
        bannerTitle: "Planned for a Future Update",
        bannerDesc: "X / Twitter post notifications are currently locked while we evaluate sustainable API access. Meanwhile, YouTube and Twitch notifications are already live and free to use.",
        formTitle: "// ADD_X_ACCOUNT",
        handleLabel: "ACCOUNT HANDLE",
        handlePlaceholder: "@glitchtrapbot",
        channelLabel: "TARGET DISCORD CHANNEL",
        channelPlaceholder: "#social-updates",
        filtersLabel: "POST FILTERS",
        includeReposts: "Include reposts (retweets)",
        includeReplies: "Include replies",
        includeQuotes: "Include quote posts",
        messageLabel: "CUSTOM MESSAGE TEMPLATE",
        messagePlaceholder: "New post from {author} (@{handle}): {link}",
        submitBtn: "LINK ACCOUNT",
        previewTitle: "// EMBED_PREVIEW",
        previewAuthor: "Glitchtrap Bot",
        previewHandle: "@glitchtrapbot",
        previewBody: "System update deployed! New dashboard improvements and audio filters are now live.",
        previewFooter: "X / Twitter • Preview"
    },
    id: {
        nodeTitle: "SIMPUL_FEED_X_TWITTER",
        mainTitle: "Notifikasi X / Twitter",
        subTitle: "Teruskan postingan, thread, dan update terbaru dari akun X / Twitter secara otomatis ke server Discord kamu.",
        bannerBadge: "SEGERA HADIR",
        bannerTitle: "Dijadwalkan untuk Update Mendatang",
        bannerDesc: "Fitur notifikasi X / Twitter saat ini masih dikunci sambil menyiapkan integrasi API yang stabil dan terjangkau. Sementara itu, notifikasi YouTube dan Twitch sudah aktif dan bisa langsung dipakai gratis.",
        formTitle: "// TAMBAH_AKUN_X",
        handleLabel: "HANDLE AKUN",
        handlePlaceholder: "@glitchtrapbot",
        channelLabel: "TARGET CHANNEL DISCORD",
        channelPlaceholder: "#social-updates",
        filtersLabel: "FILTER POSTINGAN",
        includeReposts: "Sertakan repost (retweet)",
        includeReplies: "Sertakan balasan (reply)",
        includeQuotes: "Sertakan kutipan (quote post)",
        messageLabel: "TEMPLATE PESAN KUSTOM",
        messagePlaceholder: "Postingan baru dari {author} (@{handle}): {link}",
        submitBtn: "HUBUNGKAN AKUN",
        previewTitle: "// PRATINJAU_EMBED",
        previewAuthor: "Glitchtrap Bot",
        previewHandle: "@glitchtrapbot",
        previewBody: "Pembaruan sistem sudah aktif! Peningkatan dashboard dan filter audio baru sekarang bisa langsung dicoba.",
        previewFooter: "X / Twitter • Pratinjau"
    }
};

export default function TwitterComingSoon({ user, serverId, initialLang, guildInfo }: TwitterComingSoonProps) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const t = content[lang];

    const onLanguageChange = (selectedLang: "en" | "id") => {
        setLang(selectedLang);
        document.cookie = `NEXT_LOCALE=${selectedLang}; path=/; max-age=31536000; SameSite=Lax`;
    };

    return (
        <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-sky-500 selection:text-black">
            <Navbar user={user} currentLang={lang} changeLang={onLanguageChange} />

            <div className="flex pt-20 h-auto md:h-[calc(100vh)] overflow-y-auto md:overflow-hidden w-full">
                <Sidebar serverId={serverId} serverData={guildInfo} lang={lang} />

                <main className="w-full md:flex-1 md:overflow-y-auto p-4 md:p-8 bg-[#09070c] scroll-smooth pb-24 md:pb-8">
                    <div className="w-full max-w-none space-y-6 md:space-y-8 font-mono text-xs text-gray-300">

                        {/* HEADLINE */}
                        <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                                <div className="inline-flex items-center gap-2 px-2.5 py-0.5 text-[10px] text-sky-400 bg-sky-950/40 border border-sky-500/30 rounded-full">
                                    <BsTwitterX className="w-3 h-3" /> {t.nodeTitle}
                                </div>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold text-amber-300 bg-amber-950/40 border border-amber-500/40 rounded-full">
                                    <BsLock className="w-2.5 h-2.5" /> {t.bannerBadge}
                                </span>
                            </div>
                            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white">{t.mainTitle}</h1>
                            <p className="text-[11px] text-gray-400 font-sans">{t.subTitle}</p>
                        </div>

                        {/* BANNER COMING SOON */}
                        <div className="p-4 md:p-5 rounded-xl bg-amber-950/20 border border-amber-500/30 flex items-start gap-3.5">
                            <div className="p-2.5 rounded-lg bg-amber-950/60 border border-amber-500/40 text-amber-300 shrink-0">
                                <BsLock className="w-4 h-4" />
                            </div>
                            <div className="space-y-1">
                                <h2 className="text-sm font-bold text-amber-200 tracking-wide">{t.bannerTitle}</h2>
                                <p className="text-[12px] text-amber-100/75 font-sans leading-relaxed">{t.bannerDesc}</p>
                            </div>
                        </div>

                        {/* LOCKED PREVIEW LAYOUT */}
                        <div className="relative">
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8 items-start w-full opacity-55 pointer-events-none select-none">

                                {/* FORM PREVIEW */}
                                <div className="lg:col-span-1 p-4 md:p-6 bg-neutral-900/30 border border-neutral-900 rounded-xl space-y-5">
                                    <h3 className="text-xs font-bold text-sky-400 tracking-wider">{t.formTitle}</h3>

                                    <div className="space-y-2">
                                        <label className="text-[10px] text-gray-500 tracking-widest block">{t.handleLabel}</label>
                                        <input
                                            type="text"
                                            disabled
                                            placeholder={t.handlePlaceholder}
                                            className="w-full px-3 py-2 rounded-lg bg-neutral-950 border border-neutral-800 text-xs text-gray-400"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-[10px] text-gray-500 tracking-widest block">{t.channelLabel}</label>
                                        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-neutral-950 border border-neutral-800 text-xs text-gray-400">
                                            <BsHash className="w-3.5 h-3.5 text-gray-500" />
                                            <span>{t.channelPlaceholder}</span>
                                        </div>
                                    </div>

                                    <div className="space-y-2.5">
                                        <label className="text-[10px] text-gray-500 tracking-widest block">{t.filtersLabel}</label>
                                        <div className="space-y-2 font-sans text-[12px] text-gray-300">
                                            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-neutral-950/70 border border-neutral-900">
                                                <span className="inline-flex items-center gap-2"><BsArrowRepeat className="text-gray-500" /> {t.includeReposts}</span>
                                                <span className="w-8 h-4 rounded-full bg-neutral-800 inline-block" />
                                            </div>
                                            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-neutral-950/70 border border-neutral-900">
                                                <span className="inline-flex items-center gap-2"><BsBell className="text-gray-500" /> {t.includeReplies}</span>
                                                <span className="w-8 h-4 rounded-full bg-neutral-800 inline-block" />
                                            </div>
                                            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-neutral-950/70 border border-neutral-900">
                                                <span className="inline-flex items-center gap-2"><BsChatSquareQuote className="text-gray-500" /> {t.includeQuotes}</span>
                                                <span className="w-8 h-4 rounded-full bg-sky-600/50 inline-block" />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-[10px] text-gray-500 tracking-widest block">{t.messageLabel}</label>
                                        <textarea
                                            disabled
                                            rows={3}
                                            placeholder={t.messagePlaceholder}
                                            className="w-full px-3 py-2 rounded-lg bg-neutral-950 border border-neutral-800 text-xs text-gray-400 resize-none"
                                        />
                                    </div>

                                    <button
                                        type="button"
                                        disabled
                                        className="w-full py-2.5 rounded-lg bg-neutral-800 border border-neutral-700 text-gray-400 font-bold tracking-wider"
                                    >
                                        {t.submitBtn}
                                    </button>
                                </div>

                                {/* EMBED PREVIEW */}
                                <div className="lg:col-span-2 p-4 md:p-6 bg-neutral-900/30 border border-neutral-900 rounded-xl space-y-4">
                                    <h3 className="text-xs font-bold text-gray-400 tracking-wider">{t.previewTitle}</h3>

                                    <div className="bg-[#2b2d31] rounded-lg p-4 border-l-4 border-sky-400 space-y-2 font-sans max-w-xl">
                                        <div className="flex items-center gap-2">
                                            <div className="w-6 h-6 rounded-full bg-neutral-900 border border-neutral-700 flex items-center justify-center text-white">
                                                <BsTwitterX className="w-3 h-3" />
                                            </div>
                                            <span className="text-sm font-semibold text-white">{t.previewAuthor}</span>
                                            <span className="text-xs text-gray-400">{t.previewHandle}</span>
                                        </div>
                                        <p className="text-sm text-gray-200 leading-relaxed">{t.previewBody}</p>
                                        <div className="text-[11px] text-gray-400 pt-1">{t.previewFooter}</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                    </div>
                </main>
            </div>
        </div>
    );
}
