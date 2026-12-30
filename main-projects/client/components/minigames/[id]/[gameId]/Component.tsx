"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BsTerminal, BsFullscreen, BsArrowLeft, BsGlobe2, BsShieldLock } from "react-icons/bs";
import CircusBabyMinigames from "@/components/minigames/[id]/[gameId]/CircusBabyMinigames/Minigames";

interface ComponentProps {
    guildId: string;
    gameId: string;
    initialLang: "en" | "id";
    blockedReason?: "module_disabled" | "game_disabled" | null;
}

const LANGUAGES = {
    en: {
        title: "CIRCUS BABY MINIGAME",
        description: "Feed cookies/cupcakes to every child. Make sure no one gets left behind. Grab the Ice Cream node at the absolute end.",
        startButton: "START CORE SIMULATION",
        status: "STATUS",
        controls: "[A][D] / [←][→] : MOVE | [SPACE] : SPAWN PINK CUPCAKE",
        fullscreen: "VIRTUAL_RESOLUTE_LOCK",
        booting: "INITIALIZING_CIRCUS_BABY_MATRIX...",
        syncText: "Asset loader",
        gameover: "SIMULATION TERMINATED",
        retryButton: "RETRY SIMULATION",
        blockedEyebrow: "ACCESS_DENIED",
        blockedModuleTitle: "Minigames Disabled",
        blockedModuleDesc: "The Minigames module is currently disabled in this server's Core Settings. Ask a server administrator to enable it to play.",
        blockedGameTitle: "Game Unavailable",
        blockedGameDesc: "This minigame has been disabled by the server administrators.",
        backHome: "Back to Home"
    },
    id: {
        title: "MINIGAME CIRCUS BABY",
        description: "Berikan kue/cupcake ke setiap anak. Pastikan tidak ada anak yang terlewat. Ambil item Es Krim di akhir cerita.",
        startButton: "MULAI SIMULASI INTI",
        status: "STATUS",
        controls: "[A][D] / [←][→] : BERGERAK | [SPASI] : LEMPAR CUPCAKE PINK",
        fullscreen: "KUNCI_RESOLUSI_VIRTUAL",
        booting: "MENGINISIALISASI_MATRIKS_CIRCUS_BABY...",
        syncText: "Pemuat aset",
        gameover: "SIMULASI BERHENTI",
        retryButton: "COBA LAGI",
        blockedEyebrow: "AKSES_DITOLAK",
        blockedModuleTitle: "Minigames Dinonaktifkan",
        blockedModuleDesc: "Modul Minigames saat ini dinonaktifkan di Core Settings server ini. Hubungi admin server untuk mengaktifkannya agar bisa bermain.",
        blockedGameTitle: "Minigame Tidak Tersedia",
        blockedGameDesc: "Minigame ini telah dinonaktifkan oleh admin server.",
        backHome: "Kembali ke Beranda"
    }
};

export default function Component({ guildId, gameId, initialLang, blockedReason = null }: ComponentProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [gameState, setGameState] = useState<"BOOTING" | "READY" | "PLAYING" | "GAMEOVER">("BOOTING");
    const [loadingProgress, setLoadingProgress] = useState(0);
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    
    const t = LANGUAGES[lang];

    useEffect(() => {
        if (blockedReason) return;
        const interval = setInterval(() => {
            setLoadingProgress((prev) => {
                if (prev >= 100) {
                    clearInterval(interval);
                    setGameState("READY");
                    return 100;
                }
                return prev + 10;
            });
        }, 120);
        return () => clearInterval(interval);
    }, [blockedReason]);

    // Fitur Darurat Escape untuk Keluar dari Mode Simulasi Fullscreen
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape" && gameState === "PLAYING") {
                setGameState("READY");
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [gameState]);

    const handleGameOver = () => {
        setGameState("GAMEOVER");
    };
    
    const toggleLanguage = () => {
        setLang((prev: "en" | "id") => {
            const l = prev === "en" ? "id" : "en";
            document.cookie = `NEXT_LOCALE=${l}; path=/; max-age=31536000; SameSite=Lax`;
            return l;
        });
    };

    if (blockedReason) {
        const isModuleBlocked = blockedReason === "module_disabled";
        return (
            <div className="min-h-screen bg-[#0c0a0f] text-gray-100 flex items-center justify-center p-6 font-mono">
                <div className="w-full max-w-md bg-[#09070c] border border-red-900/50 rounded-2xl p-8 text-center space-y-5 shadow-[0_0_50px_rgba(239,68,68,0.12)]">
                    <div className="mx-auto w-14 h-14 rounded-2xl bg-red-950/40 border border-red-500/40 flex items-center justify-center text-red-400">
                        <BsShieldLock className="w-7 h-7" />
                    </div>
                    <div className="space-y-2">
                        <div className="inline-block px-2.5 py-0.5 text-[10px] tracking-widest text-red-400 bg-red-950/40 border border-red-900/40 rounded-full">
                            {t.blockedEyebrow}
                        </div>
                        <h1 className="text-xl font-bold text-white tracking-tight">
                            {isModuleBlocked ? t.blockedModuleTitle : t.blockedGameTitle}
                        </h1>
                        <p className="text-xs text-gray-400 font-sans leading-relaxed">
                            {isModuleBlocked ? t.blockedModuleDesc : t.blockedGameDesc}
                        </p>
                    </div>
                    <div className="flex items-center justify-center gap-3 pt-2">
                        <Link
                            href="/"
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors"
                        >
                            <BsArrowLeft className="w-3.5 h-3.5" /> {t.backHome}
                        </Link>
                        <button
                            type="button"
                            onClick={toggleLanguage}
                            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-neutral-900 border border-neutral-800 hover:border-neutral-600 text-gray-300 text-xs transition-colors cursor-pointer"
                        >
                            <BsGlobe2 className="w-3.5 h-3.5" /> {lang.toUpperCase()}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // Jika masuk ke simulasi, sembunyikan semua UI kabinet luar untuk pengalaman Fullscreen murni
    if (gameState === "PLAYING") {
        return (
            <div className="fixed inset-0 bg-black z-50 flex items-center justify-center overflow-hidden select-none">
                {/* Efek CRT Scanline Halus di Atas Simulasi Fullscreen */}
                <div className="absolute inset-0 pointer-events-none z-50 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.15)_50%)] bg-[length:100%_6px] opacity-30 animate-pulse" />
                <canvas 
                    ref={canvasRef}
                    width={1920}
                    height={1080}
                    className="w-full h-full object-contain bg-[#0a070e]"
                />
                <CircusBabyMinigames 
                    canvasRef={canvasRef} 
                    onGameOver={handleGameOver} 
                />
                {/* Notifikasi Navigasi Kecil Sementara */}
                <div className="absolute top-4 left-4 font-mono text-[10px] text-neutral-500 bg-black/60 px-2 py-1 rounded border border-neutral-900 pointer-events-none">
                    PRESS [ESC] TO QUIT SIMULATION
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 bg-[#050307] text-gray-200 flex flex-col justify-between font-mono select-none overflow-hidden">
            
            {/* TOP INTERFACE BAR */}
            <header className="w-full bg-[#0c0a0f] border-b border-purple-950/40 p-4 flex justify-between items-center text-xs">
                <div className="flex items-center gap-3">
                    <a 
                        href="/" 
                        className="p-1.5 bg-neutral-900 border border-neutral-800 hover:border-purple-500 rounded-md transition-all text-gray-400 hover:text-white flex items-center justify-center cursor-pointer"
                    >
                        <BsArrowLeft className="w-4 h-4" />
                    </a>
                    <div>
                        <div className="text-white font-bold tracking-wider uppercase text-[11px]">
                            SYSTEM_NODE: {gameId?.toUpperCase()}
                        </div>
                        <div className="text-[10px] text-purple-400 opacity-80">
                            GUILD_AUTH_ID: {guildId}
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2 text-gray-500 text-[10px]">
                    <BsTerminal className="w-3.5 h-3.5 text-purple-500 animate-pulse" /> 
                    {t.status}: <span className="text-green-400 font-bold">{gameState}</span>
                </div>
            </header>

            {/* ARCADE VIRTUAL CABINET AREA */}
            <main className="flex-1 w-full flex items-center justify-center p-4">
                <div className="relative w-full max-w-[800px] aspect-video bg-[#020103] border-2 border-purple-950/60 rounded-xl shadow-[0_0_50px_rgba(147,51,234,0.1)] flex items-center justify-center overflow-hidden">
                    
                    <div className="absolute inset-0 pointer-events-none z-10 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_4px,3px_100%] opacity-40" />

                    {gameState === "BOOTING" && (
                        <div className="text-center space-y-3 p-4 z-20">
                            <div className="text-purple-400 animate-pulse tracking-widest text-sm font-bold">{t.booting}</div>
                            <div className="w-48 h-1.5 bg-neutral-900 rounded-full mx-auto overflow-hidden border border-neutral-800">
                                <div className="h-full bg-purple-600 transition-all duration-150" style={{ width: `${loadingProgress}%` }} />
                            </div>
                            <div className="text-[10px] text-gray-500">{t.syncText}: {loadingProgress}% synced.</div>
                        </div>
                    )}
                    
                    {gameState !== "BOOTING" && (
                        <canvas 
                            ref={canvasRef}
                            width={800}
                            height={450}
                            className="w-full h-full object-contain block bg-[#0a070e]"
                        />
                    )}

                    {gameState === "READY" && (
                        <div className="absolute inset-0 bg-black/95 flex flex-col items-center justify-center space-y-6 z-20">
                            <div className="text-center space-y-1">
                                <h2 className="text-lg font-bold tracking-widest text-white uppercase">{t.title}</h2>
                                <p className="text-[10px] text-gray-400 font-sans px-6 max-w-sm">{t.description}</p>
                            </div>
                            <button 
                                onClick={() => setGameState("PLAYING")}
                                className="px-6 py-2.5 bg-purple-700 hover:bg-purple-600 text-white font-bold text-xs tracking-wider rounded-lg shadow-[0_0_15px_rgba(147,51,234,0.4)] transition-all cursor-pointer border border-purple-500/40"
                            >
                                {t.startButton}
                            </button>
                        </div>
                    )}

                    {gameState === "GAMEOVER" && (
                        <div className="absolute inset-0 bg-black/95 flex flex-col items-center justify-center space-y-4 z-20">
                            <h2 className="text-red-500 font-bold tracking-widest text-sm animate-pulse">{t.gameover}</h2>
                            <button 
                                onClick={() => setGameState("PLAYING")}
                                className="px-4 py-2 border border-neutral-700 hover:border-purple-500 bg-neutral-950 text-white text-xs font-bold rounded transition-all cursor-pointer"
                            >
                                {t.retryButton}
                            </button>
                        </div>
                    )}
                </div>
            </main>

            {/* CONTROLS HELPER FOOTER */}
            <footer className="w-full bg-[#0c0a0f] border-t border-purple-950/40 p-3 text-center text-[10px] text-gray-500 flex justify-between px-6 items-center">
                <div>{t.controls}</div>
                <div className="flex items-center gap-4">
                    <button 
                        onClick={toggleLanguage}
                        className="flex items-center gap-1.5 text-gray-400 hover:text-purple-400 transition-colors cursor-pointer border border-neutral-800 hover:border-purple-500/50 bg-neutral-950 px-2 py-0.5 rounded"
                    >
                        <BsGlobe2 className="w-3 h-3 text-purple-500" />
                        <span className="font-bold text-[9px]">{lang.toUpperCase()}</span>
                    </button>
                    <div className="flex items-center gap-1">
                        <BsFullscreen className="w-3 h-3 text-gray-400" /> {t.fullscreen}
                    </div>
                </div>
            </footer>

        </div>
    );
}