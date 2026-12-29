"use client";

import { useRef } from "react";
import Image from "next/image";
import { botNetworkData, BotNetworkItem } from "@/data/ecosystem";
import { BsTerminal, BsPlusLg, BsGear, BsChevronLeft, BsChevronRight } from "react-icons/bs";

const content = {
    en: {
        badge: "EXPANDED_ECOSYSTEM_MATRIX",
        title: "THE GLITCHTRAP NETWORK",
        subtitle: "Explore other artificial intelligence entities operating under the Glitchtrap central protocol. Each bot is engineered to hold specific dominance over your server.",
        btnInvite: "Invite Bot",
        btnDashboard: "Dashboard",
        noPanel: "No Panel Available"
    },
    id: {
        badge: "MATRIKS_EKOSISTEM_DIPERLUAS",
        title: "JARINGAN GLITCHTRAP",
        subtitle: "Jelajahi entitas kecerdasan buatan lain yang beroperasi di bawah protokol pusat Glitchtrap. Setiap bot dirancang untuk memegang kendali spesifik di server Anda.",
        btnInvite: "Undang Bot",
        btnDashboard: "Dasbor",
        noPanel: "Panel Tidak Tersedia"
    }
};

interface BotNetworkProps {
  currentLang: "en" | "id";
}

export default function BotNetwork({ currentLang }: BotNetworkProps) {
    const t = content[currentLang];
    const carouselRef = useRef<HTMLDivElement>(null);

    const scroll = (direction: "left" | "right") => {
        if (carouselRef.current) {
            const { scrollLeft, clientWidth } = carouselRef.current;
            const scrollAmount = direction === "left" ? -400 : 400;
            carouselRef.current.scrollTo({
                left: scrollLeft + scrollAmount,
                behavior: "smooth",
            });
        }
    };

    return (
        <section id="network" className="max-w-screen-xl mx-auto px-4 py-24 relative overflow-hidden">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-purple-900/10 rounded-full blur-[120px] pointer-events-none z-0"></div>
            <div className="max-w-screen-xl mx-auto px-4 relative z-10">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
                    <div className="max-w-2xl space-y-4 text-left">
                        <div className="inline-flex items-center gap-2 px-3 py-1 text-xs font-mono text-green-400 bg-green-950/30 border border-green-500/20 rounded-full">
                            <BsTerminal className="w-3 h-3 text-purple-400 animate-pulse" /> {t.badge}
                        </div>
                        <h2 className="text-3xl md:text-4xl font-extrabold tracking-wider font-mono text-white">
                            {t.title}
                        </h2>
                        <p className="text-gray-400 text-sm font-sans leading-relaxed">
                            {t.subtitle}
                        </p>
                    </div>

                    <div className="flex items-center gap-2 self-start md:self-end">
                        <button
                            onClick={() => scroll("left")}
                            className="p-2.5 bg-neutral-900/60 hover:bg-neutral-800 text-gray-400 hover:text-purple-400 border border-neutral-800 rounded-lg transition-all cursor-pointer focus:outline-none"
                        >
                            <BsChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                            onClick={() => scroll("right")}
                            className="p-2.5 bg-neutral-900/60 hover:bg-neutral-800 text-gray-400 hover:text-green-400 border border-neutral-800 rounded-lg transition-all cursor-pointer focus:outline-none"
                        >
                            <BsChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                <div 
                    ref={carouselRef}
                    className="flex overflow-x-auto gap-6 pb-6 pt-2 snap-x snap-mandatory scroll-smooth no-scrollbar"
                    style={{ scrollbarWidth: 'none' }} // Sembunyikan scrollbar default di Firefox
                >
                    {botNetworkData.map((bot: BotNetworkItem) => (
                        <div 
                            key={bot.id}
                            className="w-[350px] md:w-[400px] shrink-0 p-6 bg-neutral-900/20 border border-neutral-900 hover:border-purple-500/30 rounded-2xl transition-all duration-300 group flex flex-col justify-between relative overflow-hidden backdrop-blur-sm snap-start"
                        >
                            <div className="absolute top-4 right-4 flex items-center gap-1.5 px-2 py-0.5 rounded-md font-mono text-[9px] font-bold border bg-neutral-950">
                                <span className={`w-1.5 h-1.5 rounded-full ${bot.status === "ONLINE" ? "bg-green-500 animate-pulse" : "bg-amber-500"}`} />
                                <span className={bot.status === "ONLINE" ? "text-green-400" : "text-amber-400"}>{bot.status}</span>
                            </div>

                            <div>
                                <div className="flex items-center gap-4 mb-6">
                                    <div className="relative p-[1px] bg-gradient-to-b from-green-500 to-purple-500 rounded-xl overflow-hidden">
                                        <Image src={bot.avatarUrl} alt={bot.name} width={56} height={56} className="w-14 h-14 rounded-xl object-cover grayscale group-hover:grayscale-0 transition-all duration-500" />
                                    </div>
                                    <div className="overflow-hidden">
                                        <h3 className="font-mono font-bold text-white text-base truncate group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-green-400 group-hover:to-purple-400 transition-all duration-300">
                                            {bot.name}
                                        </h3>
                                        <p className="text-[11px] font-mono text-purple-400/80 truncate">{bot.tagline[currentLang]}</p>
                                    </div>
                                </div>
                                
                                <p className="text-gray-400 text-xs font-sans leading-relaxed mb-6 h-16 line-clamp-3">
                                    {bot.description[currentLang]}
                                </p>

                                <div className="flex flex-wrap gap-1.5 mb-8">
                                    {bot.capabilities.map((cap, idx) => (
                                        <span 
                                            key={idx} 
                                            className="text-[10px] font-mono px-2.5 py-1 bg-neutral-950 text-gray-400 border border-neutral-900/60 rounded-md inline-block"
                                        >
                                        # {cap}
                                        </span>
                                    ))}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-neutral-900/60">
                                <button 
                                    onClick={() => window.open(bot.inviteUrl, '_blank')}
                                    className="w-full py-2 bg-green-950/20 hover:bg-green-700 text-green-400 hover:text-white font-mono text-xs font-bold rounded-lg border border-green-900/50 hover:border-green-400 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                    <BsPlusLg className="w-3 h-3" /> {t.btnInvite}
                                </button>
                                
                                {bot.dashboardUrl ? (
                                    <button 
                                        onClick={() => window.location.href = bot.dashboardUrl!}
                                        className="w-full py-2 bg-neutral-950/80 hover:bg-neutral-800 text-gray-300 font-mono text-xs font-bold rounded-lg border border-neutral-800 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                                    >
                                        <BsGear className="w-3 h-3" /> {t.btnDashboard}
                                    </button>
                                ) : (
                                    <div className="w-full py-2 bg-neutral-950/40 text-gray-600 font-mono text-[11px] rounded-lg border border-neutral-900 flex items-center justify-center">
                                        {t.noPanel}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}