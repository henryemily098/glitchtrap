"use client";

import { BsTerminal } from "react-icons/bs";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/dashboard/[id]/Sidebar"; 
import ServerInfo from "@/components/dashboard/[id]/ServerInfo";
import Configuration from "@/components/dashboard/[id]/Configuration";
import { useState } from "react";

interface ConfigData {
    guild: any,
    prefix: string;
    nickname: string;
    moderator_roles: string[];
    language: string;
    moderation_enabled: boolean;
    music_enabled: boolean;
    leveling_enabled: boolean;
    minigames_enabled: boolean;
    notifications_enabled: boolean; // Tambahan field Notifikasi
    starboard_enabled: boolean;
    welcome_enabled: boolean;
}

interface ConfigClientProps {
    user: any;
    serverId: string;
    initialLang: "en" | "id";
    initialData: ConfigData;
}

const content = {
    en: {
        nodeTitle: "SYSTEM_SETTINGS_NODE",
        mainTitle: "Core Configuration",
        subTitle: "Configure basic interactions of the Glitchtrap entity within this server."
    },
    id: {
        nodeTitle: "SIMPUL_PENGATURAN_SISTEM",
        mainTitle: "Konfigurasi Inti",
        subTitle: "Mengatur interaksi dasar entitas Glitchtrap di dalam server ini."
    }
};

export default function Component({ user, serverId, initialData, initialLang }: ConfigClientProps) {
    const [lang, setLang] = useState<"en"|"id">(initialLang);
    const t = content[lang];

    const onLanguageChange = (selectedLang: "en" | "id") => {
        setLang(selectedLang);
        document.cookie = `NEXT_LOCALE=${selectedLang}; path=/; max-age=31536000; SameSite=Lax`;
    };
    return (
        <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-purple-500 selection:text-black">
            <Navbar 
                user={user} 
                currentLang={lang} 
                changeLang={onLanguageChange}
            />

            {/* 1. PENYESUAIAN WADAH UTAMA: 
                Menggunakan h-auto md:h-[calc(100vh)] dan overflow-y-auto md:overflow-hidden w-full 
                agar halaman bisa di-scroll secara natural di layar HP dan memenuhi lebar desktop */}
            <div className="flex pt-20 h-auto md:h-[calc(100vh)] overflow-y-auto md:overflow-hidden w-full">
                <Sidebar serverId={serverId} serverData={initialData.guild.info} lang={lang} />
                
                {/* 2. PENYESUAIAN PANEL UTAMA:
                    Menggunakan w-full md:flex-1 agar membesar penuh, serta memberikan jarak bawah pb-24 
                    khusus mobile supaya tombol 'SIMPAN KONFIGURASI' tidak tertutup tombol menu sidebar */}
                <main className="w-full md:flex-1 md:overflow-y-auto p-6 md:p-8 bg-[#09070c] pb-24 md:pb-8">
                    {/* 3. METODE RATA KIRI DAN LEBAR PENUH:
                        Mengubah max-w-5xl menjadi max-w-none untuk membuang batas lebar, 
                        serta memastikan tidak ada mx-auto agar layout mepet rata ke sisi kiri */}
                    <div className="w-full max-w-none space-y-8 font-mono text-xs text-gray-300">
                        <div className="space-y-2">
                            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 text-[10px] text-purple-400 bg-purple-950/40 border border-purple-500/30 rounded-full">
                                <BsTerminal className="w-3 h-3 text-green-400 animate-pulse" /> {t.nodeTitle}
                            </div>
                            <h1 className="text-2xl font-bold tracking-tight text-white">{t.mainTitle}</h1>
                            <p className="text-[11px] text-gray-400 font-sans">{t.subTitle}</p>
                        </div>
                        <ServerInfo serverId={serverId} initialData={initialData} lang={lang} />
                        <Configuration initialData={initialData} lang={lang} />
                    </div>
                </main>
            </div>
        </div>
    );
}