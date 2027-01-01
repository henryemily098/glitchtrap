"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { 
    BsSliders, 
    BsShieldX, 
    BsMusicNoteBeamed, 
    BsBarChartLine, 
    BsController, 
    BsServer, 
    BsList, 
    BsX,
    BsStar,
    BsPersonPlus,
    BsMegaphone,
    BsChevronUp,
    BsChevronDown,
    BsYoutube,
    BsTwitch,
    BsTwitterX
} from "react-icons/bs";

interface SidebarServerProps {
  serverId: string;
  serverData: any;
  lang: "en" | "id";
}

interface MenuItem {
  name: string;
  path: string;
  icon: any;
  badge?: string;
}

interface MenuCategory {
  title: string;
  items: MenuItem[];
}

export default function Sidebar({ serverId, serverData, lang }: SidebarServerProps) {
    const pathname = usePathname();
    const [isOpen, setIsOpen] = useState(false);
    const [shouldRender, setShouldRender] = useState(false);
    const [animateIn, setAnimateIn] = useState(false);

    const [openCategories, setOpenCategories] = useState<number[]>([0, 1, 2, 3]);

    const menuCategories: MenuCategory[] = [
        {
            title: lang === "id" ? "PENGATURAN UTAMA" : "CORE SETTINGS",
            items: [
                { name: lang === "id" ? "Konfigurasi" : "Configuration", path: `/dashboard/${serverId}`, icon: BsSliders },
                { name: lang === "id" ? "Moderasi" : "Moderation", path: `/dashboard/${serverId}/moderation`, icon: BsShieldX },
            ]
        },
        {
            title: lang === "id" ? "ENGAGEMENT" : "ENGAGEMENT",
            items: [
                { name: lang === "id" ? "Penyambutan" : "Welcome & Goodbye", path: `/dashboard/${serverId}/welcome`, icon: BsPersonPlus },
                { name: lang === "id" ? "Sistem Level" : "Leveling System", path: `/dashboard/${serverId}/leveling`, icon: BsBarChartLine },
                { name: lang === "id" ? "Starboard" : "Starboard", path: `/dashboard/${serverId}/starboard`, icon: BsStar },
                { name: lang === "id" ? "Pengumuman" : "Announcement", path: `/dashboard/${serverId}/announcement`, icon: BsMegaphone },
            ]
        },
        {
            title: lang === "id" ? "MEDIA SOSIAL" : "SOCIAL MEDIA",
            items: [
                { name: "YouTube", path: `/dashboard/${serverId}/social/youtube`, icon: BsYoutube },
                { name: "Twitch", path: `/dashboard/${serverId}/social/twitch`, icon: BsTwitch },
                { name: "X / Twitter", path: `/dashboard/${serverId}/social/twitter`, icon: BsTwitterX, badge: "SOON" },
            ]
        },
        {
            title: lang === "id" ? "HIBURAN" : "ENTERTAINMENT",
            items: [
                { name: lang === "id" ? "Entitas Musik" : "Music Entity", path: `/dashboard/${serverId}/music`, icon: BsMusicNoteBeamed },
                { name: lang === "id" ? "Permainan Mini" : "Mini Games", path: `/dashboard/${serverId}/minigames`, icon: BsController },
            ]
        }
    ];

    useEffect(() => {
        if (isOpen) {
            setShouldRender(true);
            const timer = setTimeout(() => setAnimateIn(true), 20);
            return () => clearTimeout(timer);
        } else {
            setAnimateIn(false);
            const timer = setTimeout(() => setShouldRender(false), 300);
            return () => clearTimeout(timer);
        }
    }, [isOpen]);

    const toggleSidebar = () => setIsOpen(!isOpen);

    const toggleCategory = (index: number) => {
        if (openCategories.includes(index)) {
            setOpenCategories(openCategories.filter((i) => i !== index));
        } else {
            setOpenCategories([...openCategories, index]);
        }
    };

    const renderContent = () => (
        <>
            <div className="space-y-6">
                <div className="flex items-center justify-between p-2 bg-neutral-900/30 border border-neutral-800/60 rounded-xl">
                    <div className="flex items-center gap-3 overflow-hidden">
                        {serverData?.icon ? (
                            <Image src={`https://cdn.discordapp.com/icons/${serverId}/${serverData.icon}.png`} width={36} height={36} className="w-9 h-9 rounded-lg" alt="" />
                        ) : (
                            <div className="w-9 h-9 bg-neutral-900 rounded-lg flex items-center justify-center text-purple-400"><BsServer /></div>
                        )}
                        <div className="overflow-hidden">
                            <h4 className="text-white font-bold truncate">{serverData?.name || "Loading Server..."}</h4>
                            <span className="text-[10px] text-green-400">CORE_CONNECTED</span>
                        </div>
                    </div>
                    <button onClick={toggleSidebar} className="md:hidden p-1 text-gray-400 hover:text-white cursor-pointer">
                        <BsX className="w-5 h-5" />
                    </button>
                </div>

                <div className="space-y-4">
                    {menuCategories.map((category, catIdx) => {
                        const isCategoryOpen = openCategories.includes(catIdx);

                        return (
                            <div key={catIdx} className="space-y-1.5">
                                <button
                                    type="button"
                                    onClick={() => toggleCategory(catIdx)}
                                    className="w-full flex items-center justify-between px-2 py-1 text-[10px] font-bold tracking-wider text-neutral-400 hover:text-white transition-colors uppercase cursor-pointer select-none"
                                >
                                    <span>{category.title}</span>
                                    {isCategoryOpen ? (
                                        <BsChevronUp className="w-3 h-3 text-neutral-500" />
                                    ) : (
                                        <BsChevronDown className="w-3 h-3 text-neutral-500" />
                                    )}
                                </button>

                                {isCategoryOpen && (
                                    <nav className="space-y-1 transition-all">
                                        {category.items.map((item) => {
                                            const Icon = item.icon;
                                            const isActive = pathname === item.path;
                                            return (
                                                <Link 
                                                    key={item.path} 
                                                    href={item.path}
                                                    onClick={() => setIsOpen(false)}
                                                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg border transition-all ${
                                                        isActive 
                                                            ? "bg-purple-950/30 border-purple-500/40 text-purple-400 font-bold shadow-[0_0_15px_rgba(147,51,234,0.05)]" 
                                                            : "border-transparent text-gray-400 hover:bg-neutral-900/60 hover:text-gray-200"
                                                    }`}
                                                >
                                                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-purple-400" : "text-gray-500"}`} />
                                                    <span className="flex-1 truncate">{item.name}</span>
                                                    {item.badge && (
                                                        <span className="px-1.5 py-0.5 text-[8px] font-bold tracking-wider rounded bg-amber-950/50 border border-amber-500/40 text-amber-300 shrink-0">
                                                            {item.badge}
                                                        </span>
                                                    )}
                                                </Link>
                                            );
                                        })}
                                    </nav>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="text-[10px] text-gray-600 text-center border-t border-neutral-900 pt-3 mt-6 shrink-0">
                GLITCHTRAP_OS v2.6.0
            </div>
        </>
    );

    return (
        <>
            <aside className="w-64 bg-[#0c0a0f] border-r border-neutral-900 hidden md:flex flex-col justify-between p-4 font-mono text-xs shrink-0 h-full overflow-y-auto">
                {renderContent()}
            </aside>

            {shouldRender && (
                <div className="fixed inset-0 z-50 md:hidden flex">
                    <div 
                        onClick={toggleSidebar} 
                        className={`fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ease-in-out ${
                            animateIn ? "opacity-100" : "opacity-0"
                        }`} 
                    />
                    
                    <aside 
                        className={`relative w-72 max-w-[80vw] bg-[#0c0a0f] h-full p-4 flex flex-col justify-between font-mono text-xs border-r border-neutral-900 shadow-2xl overflow-y-auto transition-transform duration-300 ease-in-out ${
                            animateIn ? "translate-x-0" : "-translate-x-full"
                        }`}
                    >
                        {renderContent()}
                    </aside>
                </div>
            )}

            <button
                type="button"
                onClick={toggleSidebar}
                className="fixed bottom-6 left-6 z-40 md:hidden flex items-center justify-center p-3.5 bg-purple-600 hover:bg-purple-500 text-white rounded-full shadow-[0_0_20px_rgba(147,51,234,0.4)] transition-all cursor-pointer border border-purple-400/30 active:scale-90"
                aria-label="Open Navigation"
            >
                <BsList className="w-5 h-5" />
            </button>
        </>
    );
}