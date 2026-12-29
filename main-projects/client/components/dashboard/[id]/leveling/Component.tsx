"use client";

import { useState } from "react";
import { BsBarChartLine } from "react-icons/bs";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/dashboard/[id]/Sidebar";
import LevelingConfig from "@/components/dashboard/[id]/leveling/LevelingConfig";
import LeaderboardTable from "@/components/dashboard/[id]/leveling/LeaderboardTable";

interface UserXP {
    userId: string;
    username: string;
    avatar: string;
    xp: number;
    level: number;
}

interface LevelingSettings {
    xp_rate: number;
    cooldown: number;
    announcement_channel: string;
    level_up_message: string;
    stack_roles: boolean;
    blacklisted_channels: string[];
    blacklisted_roles: string[];
}

interface LevelRoleReward {
    level: number;
    roleId: string;
}

interface LevelingData {
    guild: {
        info: any;
        channels: any[];
        roles: any[];
    };
    settings: LevelingSettings;
    roleRewards: LevelRoleReward[];
    leaderboard: UserXP[];
}

interface LevelingClientProps {
    user: any;
    serverId: string;
    initialLang: "en" | "id";
    initialData: LevelingData;
}

const content = {
    en: {
        nodeTitle: "LEVELING_METRICS_NODE",
        mainTitle: "Leveling System Pipeline",
        subTitle: "Monitor user engagement metrics, XP allocation vector, and server leaderboard matrix."
    },
    id: {
        nodeTitle: "SIMPUL_METRIK_LEVELING",
        mainTitle: "Sistem Leveling Pengguna",
        subTitle: "Pantau metrik interaksi pengguna, vektor alokasi XP, dan matriks papan peringkat server."
    }
};

export default function Component({ user, serverId, initialLang, initialData }: LevelingClientProps) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const t = content[lang];

    const onLanguageChange = (selectedLang: "en" | "id") => {
        setLang(selectedLang);
        document.cookie = `NEXT_LOCALE=${selectedLang}; path=/; max-age=31536000; SameSite=Lax`;
    };

    return (
        <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-purple-500 selection:text-black">
            <Navbar user={user} currentLang={lang} changeLang={onLanguageChange} />

            <div className="flex pt-20 h-auto md:h-[calc(100vh)] overflow-y-auto md:overflow-hidden w-full">
                <Sidebar serverId={serverId} serverData={initialData.guild.info} lang={lang} />

                <main className="w-full md:flex-1 md:overflow-y-auto p-4 md:p-8 bg-[#09070c] scroll-smooth pb-24 md:pb-8">
                    <div className="w-full max-w-none space-y-6 md:space-y-8 font-mono text-xs text-gray-300">

                        {/* HEADLINE MATRIX */}
                        <div className="space-y-2">
                            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 text-[10px] text-purple-400 bg-purple-950/40 border border-purple-500/30 rounded-full">
                                <BsBarChartLine className="w-3 h-3 text-purple-400 animate-pulse" /> {t.nodeTitle}
                            </div>
                            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white">{t.mainTitle}</h1>
                            <p className="text-[11px] text-gray-400 font-sans">{t.subTitle}</p>
                        </div>

                        {/* GRID STRUKTUR */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8 items-stretch w-full">

                            <div className="lg:col-span-1">
                                <LevelingConfig
                                    serverId={serverId}
                                    initialSettings={initialData.settings}
                                    initialRoleRewards={initialData.roleRewards}
                                    channels={initialData.guild.channels}
                                    roles={initialData.guild.roles}
                                    lang={lang}
                                />
                            </div>

                            <div className="lg:col-span-2 w-full flex flex-col">
                                <LeaderboardTable
                                    leaderboard={initialData.leaderboard}
                                    serverId={serverId}
                                    lang={lang}
                                />
                            </div>

                        </div>

                    </div>
                </main>
            </div>
        </div>
    );
}
