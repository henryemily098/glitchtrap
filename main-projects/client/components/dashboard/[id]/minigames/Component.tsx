"use client";

import { useState, useRef } from "react";
import { BsController, BsHash } from "react-icons/bs";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/dashboard/[id]/Sidebar";
import Configuration from "@/components/dashboard/[id]/minigames/Configuration";

// Definisi blueprint data game yang kokoh
export interface HardcodedGame {
    id: string;
    name: string;
    type: "web" | "discord";
    platforms?: ("web" | "discord")[];
    description: string;
    icon: string;    // Jalur ke file gambar ikon
    banner: string;  // Jalur ke file gambar banner
    enabled: boolean;
}

interface MiniGamesConfig {
    guild: {
        info: any;
        channels: any[];
    };
    settings: {
        guildId: string;
        games: HardcodedGame[];
    };
}

interface MiniGamesClientProps {
    user: any;
    serverId: string;
    initialLang: "en" | "id";
    initialData: MiniGamesConfig;
}

const content = {
    en: {
        nodeTitle: "ARCADE_INTERFACE_ESTABLISHMENT",
        mainTitle: "Server Arcade Deployment",
        subTitle: "Authorize and toggle active entertainment modules for your guild members.",
    },
    id: {
        nodeTitle: "PEMBENTUKAN_ANTARMUKA_ARKADE",
        mainTitle: "Penyebaran Arkade Server",
        subTitle: "Otorisasi dan alihkan modul hiburan yang aktif untuk anggota server Anda.",
    }
};

export default function Component({ user, serverId, initialData, initialLang }: MiniGamesClientProps) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const t = content[lang];

    const configSectionRef = useRef<HTMLDivElement>(null);

    const scrollToSection = (elementRef: React.RefObject<HTMLDivElement | null>) => {
        elementRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const onLanguageChange = (selectedLang: "en" | "id") => {
        setLang(selectedLang);
        document.cookie = `NEXT_LOCALE=${selectedLang}; path=/; max-age=31536000; SameSite=Lax`;
    };

    return (
        <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-purple-500 selection:text-black">
            <Navbar user={user} currentLang={lang} changeLang={onLanguageChange} />

            <style jsx global>{`
                @keyframes slideIn { from { transform: translateY(1rem); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
                @keyframes progress { from { width: 100%; } to { width: 0%; } }
            `}</style>

            <div className="flex pt-20 h-auto md:h-[calc(100vh)] overflow-y-auto md:overflow-hidden w-full">
                <Sidebar serverId={serverId} serverData={initialData.guild.info} lang={lang} />
                
                <main className="w-full md:flex-1 md:overflow-y-auto p-6 md:p-8 bg-[#09070c] scroll-smooth pb-24 md:pb-8">
                    <div className="w-full max-w-none space-y-12 font-mono text-xs text-gray-300">
                        
                        {/* PANEL HEADLINE */}
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <div className="inline-flex items-center gap-2 px-2.5 py-0.5 text-[10px] text-purple-400 bg-purple-950/40 border border-purple-500/30 rounded-full">
                                    <BsController className="w-3 h-3 text-purple-400 animate-pulse" /> {t.nodeTitle}
                                </div>
                                <h1 className="text-2xl font-bold tracking-tight text-white">{t.mainTitle}</h1>
                                <p className="text-[11px] text-gray-400 font-sans">{t.subTitle}</p>
                            </div>

                            <div className="flex flex-wrap gap-3 pt-1">
                                <button 
                                    onClick={() => scrollToSection(configSectionRef)}
                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-900 border border-neutral-800 hover:border-neutral-700 text-gray-400 hover:text-white rounded-lg transition-all text-[10px] uppercase font-bold cursor-pointer"
                                >
                                    <BsHash className="w-3.5 h-3.5 text-purple-500" /> Module Registry
                                </button>
                            </div>
                        </div>

                        {/* SUB-KOMPONEN CONFIGURATION */}
                        <div ref={configSectionRef} className="scroll-mt-24 space-y-6">
                            <Configuration serverId={serverId} initialData={initialData} initialLang={lang} />
                        </div>

                    </div>
                </main>
            </div>
        </div>
    );
}