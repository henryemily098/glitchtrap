"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import type { MinigameCatalogItem } from "@/data/minigames";
import {
    BsGlobe2,
    BsChatSquareDots,
    BsPlayFill,
    BsInfoCircle,
    BsLock,
    BsX,
    BsTerminal
} from "react-icons/bs";

interface ServerGame extends MinigameCatalogItem {
    serverEnabled: boolean;
}

interface Props {
    guildId: string;
    guildName: string;
    user: { id: string; username: string; avatar?: string };
    initialLang: "en" | "id";
    games: ServerGame[];
}

export default function ServerMinigamesHub({ guildId, guildName, user, initialLang, games }: Props) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const isId = lang === "id";
    const [guideGame, setGuideGame] = useState<ServerGame | null>(null);

    const changeLang = (selected: "en" | "id") => {
        setLang(selected);
        document.cookie = `NEXT_LOCALE=${selected}; path=/; max-age=31536000; SameSite=Lax`;
    };

    return (
        <div className="min-h-screen bg-[#0c0a0f] text-gray-200 flex flex-col">
            <Navbar user={user} currentLang={lang} changeLang={changeLang} />

            <main className="flex-1 max-w-6xl w-full mx-auto px-4 pt-28 pb-16 space-y-8">
                <div className="text-center space-y-2">
                    <span className="inline-block px-3 py-1 text-xs font-mono uppercase tracking-widest rounded-full border border-purple-500/30 bg-purple-500/10 text-purple-300">
                        SERVER ARCADE // {guildName}
                    </span>
                    <h1 className="text-3xl md:text-4xl font-bold text-white tracking-tight">
                        {isId ? "Menu Minigames Server" : "Server Minigames Hub"}
                    </h1>
                    <p className="text-sm text-gray-400 max-w-2xl mx-auto">
                        {isId
                            ? "Pilih minigame yang ingin kamu mainkan. Game berbasis Discord dilengkapi panduan command & tombol cara bermain."
                            : "Pick a minigame to play. Discord-enabled games include command and button how-to-play guides."}
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {games.map((game) => {
                        const platforms = game.platforms ?? [game.type];
                        const supportsWeb = platforms.includes("web");
                        const supportsDiscord = platforms.includes("discord");

                        return (
                            <div
                                key={game.id}
                                className={`group rounded-2xl border overflow-hidden bg-[#0f0c14] flex flex-col transition-all ${
                                    game.serverEnabled
                                        ? "border-neutral-800 hover:border-purple-500/50"
                                        : "border-neutral-900 opacity-60 grayscale"
                                }`}
                            >
                                {/* Banner */}
                                <div className="relative w-full aspect-video bg-neutral-900 overflow-hidden border-b border-neutral-800">
                                    <img
                                        src={game.banner}
                                        alt={`${game.name} Banner`}
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-[#0f0c14] via-transparent to-transparent" />
                                    <div className="absolute top-3 right-3 flex items-center gap-1.5">
                                        {platforms.map((platform) => (
                                            <span
                                                key={platform}
                                                className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase font-mono tracking-wider flex items-center gap-1 ${
                                                    platform === "web"
                                                        ? "bg-blue-950/85 text-blue-300 border border-blue-500/40"
                                                        : "bg-amber-950/85 text-amber-300 border border-amber-500/40"
                                                }`}
                                            >
                                                {platform === "web" ? <BsGlobe2 className="w-2.5 h-2.5" /> : <BsChatSquareDots className="w-2.5 h-2.5" />}
                                                {platform}
                                            </span>
                                        ))}
                                    </div>
                                    {!game.serverEnabled && (
                                        <span className="absolute top-3 left-3 px-2 py-0.5 rounded bg-red-950/90 border border-red-500/40 text-red-300 text-[9px] font-mono font-bold flex items-center gap-1">
                                            <BsLock /> DISABLED
                                        </span>
                                    )}
                                </div>

                                {/* Body */}
                                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                                    <div className="flex items-start gap-3">
                                        <img
                                            src={game.icon}
                                            alt={`${game.name} Icon`}
                                            className="w-12 h-12 rounded-xl object-cover border border-neutral-800 bg-neutral-900 shrink-0"
                                        />
                                        <div className="min-w-0">
                                            <h2 className="text-sm font-bold text-white font-mono truncate">{game.name}</h2>
                                            <p className="text-xs text-gray-400 mt-1 leading-relaxed line-clamp-3">{game.description}</p>
                                        </div>
                                    </div>

                                    {/* Actions */}
                                    <div className="pt-3 border-t border-neutral-800/80 flex flex-wrap gap-2">
                                        {!game.serverEnabled ? (
                                            <div className="w-full py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-center text-[11px] font-mono text-gray-500">
                                                {isId ? "Dinonaktifkan oleh admin server" : "Disabled by server admin"}
                                            </div>
                                        ) : (
                                            <>
                                                {supportsWeb && (
                                                    <Link
                                                        href={`/minigames/${guildId}/${game.id}`}
                                                        className="flex-1 min-w-[120px] inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-gradient-to-r from-purple-600 to-green-600 hover:from-purple-500 hover:to-green-500 text-white font-mono text-xs font-bold"
                                                    >
                                                        <BsPlayFill className="text-sm" />
                                                        {supportsDiscord
                                                            ? (isId ? "Main di Web" : "Play on Web")
                                                            : (isId ? "Mainkan" : "Play")}
                                                    </Link>
                                                )}
                                                {supportsDiscord && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setGuideGame(game)}
                                                        className={`${supportsWeb ? "" : "w-full"} inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 font-mono text-xs font-bold cursor-pointer`}
                                                    >
                                                        <BsInfoCircle />
                                                        {supportsWeb
                                                            ? (isId ? "Cara Main Discord" : "Discord Guide")
                                                            : (isId ? "Info & Cara Main di Discord" : "Info & How to Play on Discord")}
                                                    </button>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </main>

            {/* Discord How-To-Play Modal */}
            {guideGame && (
                <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-[#0f0c14] border border-amber-500/40 rounded-2xl max-w-lg w-full p-6 space-y-5">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400">
                                    {isId ? "PANDUAN DISCORD" : "DISCORD GUIDE"}
                                </span>
                                <h3 className="text-lg font-bold text-white font-mono mt-0.5">{guideGame.name}</h3>
                            </div>
                            <button
                                onClick={() => setGuideGame(null)}
                                className="p-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-gray-400 hover:text-white cursor-pointer"
                            >
                                <BsX className="w-5 h-5" />
                            </button>
                        </div>

                        <p className="text-xs text-gray-300 leading-relaxed">{guideGame.description}</p>

                        {guideGame.discordGuide && (
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <div className="text-[11px] font-mono uppercase text-gray-400 flex items-center gap-1.5">
                                        <BsTerminal className="text-amber-400" /> {isId ? "Command Discord" : "Discord Commands"}
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {guideGame.discordGuide.commands.map((cmd) => (
                                            <code key={cmd} className="px-2.5 py-1 rounded-lg bg-[#09070c] border border-neutral-800 text-purple-300 text-xs font-mono">
                                                {cmd}
                                            </code>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <div className="text-[11px] font-mono uppercase text-gray-400">
                                        {isId ? "Cara Bermain" : "How to Play"}
                                    </div>
                                    <ol className="space-y-2 list-decimal list-inside text-xs text-gray-300 leading-relaxed">
                                        {(isId ? guideGame.discordGuide.id : guideGame.discordGuide.en).map((step, i) => (
                                            <li key={i}>{step}</li>
                                        ))}
                                    </ol>
                                </div>
                            </div>
                        )}

                        <div className="flex justify-end pt-2">
                            <button
                                onClick={() => setGuideGame(null)}
                                className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-mono font-bold cursor-pointer"
                            >
                                {isId ? "Mengerti" : "Got it"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <Footer currentLang={lang} />
        </div>
    );
}
