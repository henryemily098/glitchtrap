"use client";

import { useState, useRef } from "react";
import { BsShieldShaded, BsHash, BsSliders, BsPeople, BsCpu } from "react-icons/bs";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/dashboard/[id]/Sidebar";
import Configuration from "@/components/dashboard/[id]/moderation/Configuration";
import Badwords from "@/components/dashboard/[id]/moderation/Badwords";
import WarningsAndBans from "@/components/dashboard/[id]/moderation/WarningsAndBans";
import AiModeration from "@/components/dashboard/[id]/moderation/AiModeration";

interface PunishmentRule {
    id: string;
    warningCount: number;
    action: "Timeout" | "Kick" | "Ban";
    duration: number; // Detik
}

interface Settings {
    profanity_filter: boolean;
    anti_links: boolean;
    anti_spam: boolean;
    max_caps_percentage: number;
    log_channel_id: string;
    protected_channels: string[];
    protected_roles: string[];
}

interface Config {
    guildId: string;
    settings: Settings;
}

interface DiscordRole {
    id: string;
    name: string;
    color?: string;
}

interface ModerationConfig {
    guild: {
        info: any;
        channels: any[];
        roles: DiscordRole[];
    };
    config: Config;
    punishments: PunishmentRule[];
    badwords: string[];
}

interface ModerationClientProps {
    user: any;
    serverId: string;
    initialLang: "en" | "id";
    initialData: ModerationConfig;
}

const content = {
    en: {
        nodeTitle: "MODERATION_CONTROL_NODE",
        mainTitle: "Moderation Settings",
        subTitle: "Configure the defense matrix, auto-moderation protocols, AI early-warning detection, or manage warnings and bans for this server.",
        tabConfig: "Configuration",
        tabAi: "AI Moderation",
        tabRecords: "Warnings & Bans"
    },
    id: {
        nodeTitle: "SIMPUL_KONTROL_MODERASI",
        mainTitle: "Pengaturan Moderasi",
        subTitle: "Konfigurasikan matriks pertahanan, moderasi otomatis, peringatan dini AI, atau kelola daftar warning dan ban server ini.",
        tabConfig: "Konfigurasi",
        tabAi: "AI Moderation",
        tabRecords: "Warning & Ban"
    }
};

export default function Component({ user, serverId, initialData, initialLang }: ModerationClientProps) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const [activeView, setActiveView] = useState<"config" | "ai" | "records">("config");
    const t = content[lang];

    const configSectionRef = useRef<HTMLDivElement>(null);
    const badwordSectionRef = useRef<HTMLDivElement>(null);

    const scrollToSection = (elementRef: React.RefObject<HTMLDivElement | null>) => {
        elementRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const onLanguageChange = (selectedLang: "en" | "id") => {
        setLang(selectedLang);
        document.cookie = `NEXT_LOCALE=${selectedLang}; path=/; max-age=31536000; SameSite=Lax`;
    };

    return (
        <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-red-500 selection:text-black">
            <Navbar user={user} currentLang={lang} changeLang={onLanguageChange} />

            <style jsx global>{`
                @keyframes slideIn { from { transform: translateY(1rem); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
                @keyframes progress { from { width: 100%; } to { width: 0%; } }
            `}</style>

            <div className="flex pt-20 h-auto md:h-[calc(100vh)] overflow-y-auto md:overflow-hidden w-full">
                <Sidebar serverId={serverId} serverData={initialData.guild.info} lang={lang} />
                
                <main className="w-full md:flex-1 md:overflow-y-auto p-6 md:p-8 bg-[#09070c] scroll-smooth pb-24 md:pb-8">
                    <div className="w-full max-w-none space-y-10 font-mono text-xs text-gray-300">
                        
                        {/* HEADLINE SECTION */}
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <div className="inline-flex items-center gap-2 px-2.5 py-0.5 text-[10px] text-red-400 bg-red-950/40 border border-red-500/30 rounded-full">
                                    <BsShieldShaded className="w-3 h-3 text-red-400 animate-pulse" /> {t.nodeTitle}
                                </div>
                                <h1 className="text-2xl font-bold tracking-tight text-white">{t.mainTitle}</h1>
                                <p className="text-[11px] text-gray-400 font-sans">{t.subTitle}</p>
                            </div>

                            {/* VIEW SWITCHER */}
                            <div className="flex flex-wrap items-center gap-2 border-b border-neutral-800 pb-4">
                                <button
                                    type="button"
                                    onClick={() => setActiveView("config")}
                                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[11px] font-bold uppercase transition-all cursor-pointer border ${
                                        activeView === "config"
                                            ? "bg-red-600/15 border-red-500/40 text-red-300"
                                            : "bg-neutral-900 border-neutral-800 text-gray-400 hover:text-white"
                                    }`}
                                >
                                    <BsSliders /> {t.tabConfig}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveView("ai")}
                                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[11px] font-bold uppercase transition-all cursor-pointer border ${
                                        activeView === "ai"
                                            ? "bg-red-600/15 border-red-500/40 text-red-300"
                                            : "bg-neutral-900 border-neutral-800 text-gray-400 hover:text-white"
                                    }`}
                                >
                                    <BsCpu /> {t.tabAi}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveView("records")}
                                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[11px] font-bold uppercase transition-all cursor-pointer border ${
                                        activeView === "records"
                                            ? "bg-red-600/15 border-red-500/40 text-red-300"
                                            : "bg-neutral-900 border-neutral-800 text-gray-400 hover:text-white"
                                    }`}
                                >
                                    <BsPeople /> {t.tabRecords}
                                </button>
                            </div>

                            {activeView === "config" && (
                                <div className="flex flex-wrap gap-3 pt-1">
                                    <button 
                                        onClick={() => scrollToSection(configSectionRef)}
                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-900 border border-neutral-800 hover:border-neutral-700 text-gray-400 hover:text-white rounded-lg transition-all text-[10px] uppercase font-bold cursor-pointer"
                                    >
                                        <BsHash className="w-3.5 h-3.5 text-red-500" /> Core Config
                                    </button>
                                    <button 
                                        onClick={() => scrollToSection(badwordSectionRef)}
                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-900 border border-neutral-800 hover:border-neutral-700 text-gray-400 hover:text-white rounded-lg transition-all text-[10px] uppercase font-bold cursor-pointer relative"
                                    >
                                        <BsHash className="w-3.5 h-3.5 text-red-500" /> Badword Database
                                        <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full animate-ping" />
                                        <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-600 rounded-full" />
                                    </button>
                                </div>
                            )}
                        </div>

                        {activeView === "config" ? (
                            <>
                                <div ref={configSectionRef} className="scroll-mt-24 space-y-6">
                                    <Configuration serverId={serverId} initialData={initialData} initialLang={lang} />
                                </div>
                                <div ref={badwordSectionRef} className="scroll-mt-24">
                                    <Badwords serverId={serverId} initialBadwords={initialData.badwords} lang={lang} />
                                </div>
                            </>
                        ) : activeView === "ai" ? (
                            <AiModeration
                                serverId={serverId}
                                channels={initialData.guild.channels || []}
                                roles={initialData.guild.roles || []}
                                lang={lang}
                                actorName={user?.username}
                            />
                        ) : (
                            <WarningsAndBans serverId={serverId} lang={lang} />
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
}
