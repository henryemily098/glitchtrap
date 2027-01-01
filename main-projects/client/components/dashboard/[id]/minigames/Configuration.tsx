"use client";

import { Fragment, useState, useEffect } from "react";
import { BsCheckCircle, BsExclamationTriangle, BsX, BsLink45Deg, BsInfoCircle, BsGlobe2, BsChatSquareDots, BsBoxArrowUpRight } from "react-icons/bs";
import { HardcodedGame } from "./Component";
import { saveMiniGamesConfiguration } from "@/components/dashboard/[id]/minigames/action"; 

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

interface ConfigurationProps {
    serverId: string;
    initialLang: "en" | "id";
    initialData: MiniGamesConfig;
}

const content = {
    en: {
        sectionTitle: "// ENTERTAINMENT_DEPLOYMENT_MATRIX",
        description: "Toggle, preview, and configure authorization for pre-installed entertainment nodes.",
        rewardLabel: "BASE REWARD:",
        noticeText: "Activating a web module opens a secure communication bridge between the Glitchtrap OS and the arcade container.",
        alertSuccess: "Arcade configuration synchronized successfully!",
        alertError: "Critical error while writing parameters to server.",
        copied: "Secure node URL copied!"
    },
    id: {
        sectionTitle: "// MATRIKS_PENYEBARAN_HIBURAN",
        description: "Aktifkan, pratinjau, dan konfigurasikan otorisasi untuk simpul hiburan yang telah terpasang.",
        rewardLabel: "HADIAH DASAR:",
        noticeText: "Mengaktifkan modul web akan membuka jembatan komunikasi aman antara Glitchtrap OS dan kontainer arkade.",
        alertSuccess: "Konfigurasi arkade berhasil disinkronkan!",
        alertError: "Kesalahan kritis saat menulis parameter ke server.",
        copied: "URL simpul aman disalin!"
    }
};

export default function Configuration({ serverId, initialLang, initialData }: ConfigurationProps) {
    const t = content[initialLang];
    const [games, setGames] = useState<HardcodedGame[]>(initialData.settings.games || []);
    const [toast, setToast] = useState<{ show: boolean; type: "success" | "error"; message: string }>({
        show: false,
        type: "success",
        message: ""
    });

    useEffect(() => {
        if (toast.show) {
            const timer = setTimeout(() => {
                setToast((prev) => ({ ...prev, show: false }));
            }, 4000);
            return () => clearTimeout(timer);
        }
    }, [toast.show]);

    // Fungsi pembantu untuk mengirim perubahan ke database secara instan.
    // Yang disimpan ke backend cuma ID game yang di-nonaktifkan (bukan
    // seluruh objek game) - lihat catatan di action.tsx.
    const triggerAutoSave = async (updatedGames: HardcodedGame[]) => {
        try {
            const disabledGameIds = updatedGames.filter(g => !g.enabled).map(g => g.id);
            await saveMiniGamesConfiguration(serverId, disabledGameIds);
            setToast({ show: true, type: "success", message: t.alertSuccess });
        } catch (err) {
            console.error(err);
            setToast({ show: true, type: "error", message: t.alertError });
        }
    };

    const handleToggle = async (id: string) => {
        const updated = games.map(g => g.id === id ? { ...g, enabled: !g.enabled } : g);
        setGames(updated);
        await triggerAutoSave(updated); // Kirim langsung saat toggle di-klik
    };

    const copyPlayLink = (gameId: string) => {
        const url = `${window.location.origin}/minigames/${serverId}/${gameId}`;
        navigator.clipboard.writeText(url);
        setToast({ show: true, type: "success", message: `${t.copied}` });
    };

    return (
        <Fragment>
            {/* TOAST NOTIFICATION */}
            {toast.show && (
                <div className="fixed bottom-5 right-5 z-50 animate-[slideIn_0.2s_ease-out] font-mono text-xs">
                    <div className={`p-4 rounded-xl border flex items-start gap-3 min-w-[320px] max-w-md backdrop-blur-md shadow-2xl ${
                        toast.type === "success" ? "bg-purple-950/80 border-purple-500/50 text-purple-300" : "bg-red-950/80 border-red-500/50 text-red-300"
                    }`}>
                        {toast.type === "success" ? <BsCheckCircle className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" /> : <BsExclamationTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />}
                        <div className="flex-1 space-y-1">
                            <strong className="block text-white uppercase tracking-wider text-[10px]">{toast.type === "success" ? "// AUTO_SYNC_OK" : "// AUTO_SYNC_FAIL"}</strong>
                            <p className="leading-relaxed opacity-90 font-sans">{toast.message}</p>
                        </div>
                        <button onClick={() => setToast((prev) => ({ ...prev, show: false }))} className="text-gray-400 hover:text-white transition-colors cursor-pointer">
                            <BsX className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}

            <div className="p-6 bg-neutral-900/30 border border-neutral-900 rounded-xl space-y-6">
                <div className="space-y-1 font-mono">
                    <h3 className="text-sm font-bold tracking-wider text-purple-400 uppercase">{t.sectionTitle}</h3>
                    <p className="text-[11px] text-gray-400 font-sans">{t.description}</p>
                </div>

                {/* GAME CATALOG GRID */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
                    {games.map((game) => (
                        <div 
                            key={game.id}
                            className={`group relative rounded-xl border overflow-hidden bg-neutral-950/60 transition-all duration-300 ${
                                game.enabled ? "border-purple-500/40 shadow-[0_0_20px_rgba(147,51,234,0.05)]" : "border-neutral-900 opacity-60 grayscale hover:grayscale-0 transition-all"
                            }`}
                        >
                            {/* BANNER CONTAINER */}
                            <div className="relative w-full aspect-video bg-neutral-900 overflow-hidden border-b border-neutral-900">
                                <img 
                                    src={game.banner} 
                                    alt={`${game.name} Banner`} 
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                                    onError={(e) => {
                                        e.currentTarget.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100 font-size='12' fill='%23333'><rect width='100%25' height='100%25' fill='%2316141a'/><text x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%23444'>NO_PREVIEW_BANNER</text></svg>";
                                    }}
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/20 to-transparent" />
                                
                                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                                    {(game.platforms ?? [game.type]).map((platform) => (
                                        <span
                                            key={platform}
                                            className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase font-mono tracking-wider flex items-center gap-1 ${
                                                platform === "web"
                                                    ? "bg-blue-950/80 text-blue-400 border border-blue-500/30"
                                                    : "bg-amber-950/80 text-amber-400 border border-amber-500/30"
                                            }`}
                                        >
                                            {platform === "web" ? <BsGlobe2 className="w-2.5 h-2.5" /> : <BsChatSquareDots className="w-2.5 h-2.5" />}
                                            {platform}
                                        </span>
                                    ))}
                                </div>
                            </div>

                            {/* DETAIL KONTEN & VISUAL IKON */}
                            <div className="p-4 space-y-4 relative">
                                <div className="flex gap-3 items-start">
                                    <div className="w-12 h-12 rounded-lg bg-neutral-900 border border-neutral-800 shrink-0 overflow-hidden p-0.5 aspect-square">
                                        <img 
                                            src={game.icon} 
                                            alt={`${game.name} Icon`} 
                                            className="w-full h-full object-cover rounded-md"
                                            onError={(e) => {
                                                e.currentTarget.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' fill='%23555'><rect width='100%25' height='100%25' fill='%23222'/></svg>";
                                            }}
                                        />
                                    </div>

                                    <div className="space-y-1 min-w-0">
                                        <h4 className="text-white font-bold font-mono tracking-wide text-[11px] truncate uppercase group-hover:text-purple-400 transition-colors">
                                            {game.name}
                                        </h4>
                                        <p className="font-sans text-gray-400 text-[11px] leading-snug line-clamp-2">
                                            {game.description}
                                        </p>
                                    </div>
                                </div>

                                {/* CONFIGURATION FOOTER CARD */}
                                <div className="flex items-center justify-between pt-3 border-t border-neutral-900 font-mono text-[10px]">
                                    
                                    {/* TOGGLE SWITCH DEPLOYMENT */}
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => handleToggle(game.id)}
                                            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${
                                                game.enabled ? "bg-purple-600 shadow-[0_0_10px_rgba(147,51,234,0.4)]" : "bg-neutral-800"
                                            }`}
                                        >
                                            <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                                                game.enabled ? "translate-x-5" : "translate-x-1"
                                            }`} />
                                        </button>
                                        <span className={game.enabled ? "text-purple-400 font-bold" : "text-gray-500"}>
                                            {game.enabled ? "ACTIVE" : "OFFLINE"}
                                        </span>
                                    </div>

                                    {/* PANEL PENGATURAN REWARD & LINK */}
                                    {game.enabled && (
                                        <div className="flex items-center gap-2">
                                            {game.type === "web" && (
                                                <div className="flex items-center gap-1.5">
                                                    {/* TOMBOL COPY LINK */}
                                                    <button
                                                        type="button"
                                                        onClick={() => copyPlayLink(game.id)}
                                                        className="p-1.5 bg-neutral-900 border border-neutral-800 hover:border-purple-500 hover:text-purple-400 text-gray-400 rounded-md transition-all cursor-pointer"
                                                        title="Copy Token URL"
                                                    >
                                                        <BsLink45Deg className="w-3.5 h-3.5" />
                                                    </button>

                                                    {/* TOMBOL OPEN MINIGAMES (BARU) */}
                                                    <a
                                                        href={`/minigames/${serverId}/${game.id}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="p-1.5 bg-purple-950/40 border border-purple-500/30 hover:border-purple-500 hover:bg-purple-600 hover:text-white text-purple-400 rounded-md transition-all cursor-pointer flex items-center justify-center"
                                                        title="Launch Arcade Node"
                                                    >
                                                        <BsBoxArrowUpRight className="w-3.5 h-3.5" />
                                                    </a>
                                                </div>
                                            )}
                                            {game.id === "fnaf-trivia" && (
                                                <div className="flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => copyPlayLink(game.id)}
                                                        className="p-1.5 bg-neutral-900 border border-neutral-800 hover:border-purple-500 hover:text-purple-400 text-gray-400 rounded-md transition-all cursor-pointer"
                                                        title="Copy Trivia URL"
                                                    >
                                                        <BsLink45Deg className="w-3.5 h-3.5" />
                                                    </button>
                                                    <a
                                                        href={`/minigames/${serverId}/${game.id}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="p-1.5 bg-purple-950/40 border border-purple-500/30 hover:border-purple-500 hover:bg-purple-600 hover:text-white text-purple-400 rounded-md transition-all cursor-pointer flex items-center justify-center"
                                                        title="Open Server FNaF Trivia"
                                                    >
                                                        <BsBoxArrowUpRight className="w-3.5 h-3.5" />
                                                    </a>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* BOTTOM INFO PANEL */}
                <div className="flex items-center gap-3 p-4 bg-purple-955/10 border border-purple-955/40 text-purple-300/90 rounded-xl text-[11px] font-sans leading-relaxed">
                    <BsInfoCircle className="w-5 h-5 text-purple-400 shrink-0" />
                    <p>{t.noticeText}</p>
                </div>

            </div>
        </Fragment>
    );
}