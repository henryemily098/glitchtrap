"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { BsMusicNoteBeamed } from "react-icons/bs";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/dashboard/[id]/Sidebar";
import MusicPlayer from "@/components/dashboard/[id]/music/MusicPlayer";
import MusicSearch from "@/components/dashboard/[id]/music/MusicSearch";
import MusicQueue from "@/components/dashboard/[id]/music/MusicQueue";
import { sendMusicAction } from "@/components/dashboard/[id]/music/action";

export interface Track {
    id: string;
    title: string;
    artist: string;
    duration: number; // Milidetik asli dari Lavalink
    thumbnail: string;
    requestedBy: string;
    uri?: string; // Dipakai backend untuk re-resolve track saat ADD_TRACK
    position?: number; // Posisi live (ms) - lihat interpolasi di MusicPlayer
}

export interface MusicStatus {
    isPlaying: boolean;
    currentTrack: Track | null;
    activeDj: { username: string; avatar: string } | null;
    voiceChannel: string | null;
    volume: number;
    loopMode?: "off" | "queue" | "track";
    queue: Track[];
    updatedAt?: number;
}

interface MusicClientProps {
    user: any;
    serverId: string;
    initialLang: "en" | "id";
    guildInfo: any;
    wsBase: string;
}

const EMPTY_STATUS: MusicStatus = {
    isPlaying: false,
    currentTrack: null,
    activeDj: null,
    voiceChannel: null,
    volume: 100,
    loopMode: "off",
    queue: []
};

const content = {
    en: {
        nodeTitle: "LIVE_AUDIO_STREAM_MATRIX",
        mainTitle: "Acoustic Command Node",
        subTitle: "Monitors and controls the automated Lavalink client frequency inside the server matrix.",
    },
    id: {
        nodeTitle: "MATRIKS_ALIRAN_AUDIO_LANGSUNG",
        mainTitle: "Simpul Kontrol Akustik",
        subTitle: "Memantau dan mengendalikan frekuensi klien otomatis Lavalink di dalam matriks server.",
    }
};

export default function MusicComponent({ user, serverId, initialLang, guildInfo, wsBase }: MusicClientProps) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const t = content[lang];

    const [liveStatus, setLiveStatus] = useState<MusicStatus>(EMPTY_STATUS);
    const [wsConnected, setWsConnected] = useState(false);

    const wsRef = useRef<WebSocket | null>(null);
    const reconnectAttempt = useRef(0);
    const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const unmounted = useRef(false);

    // Ref supaya retry memanggil versi connect terbaru.
    const connectRef = useRef<() => void>(() => {});

    const scheduleReconnect = useCallback(() => {
        if (unmounted.current) return;
        const delay = Math.min(1000 * 2 ** reconnectAttempt.current, 30_000);
        reconnectAttempt.current += 1;
        if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
        reconnectTimer.current = setTimeout(() => connectRef.current(), delay);
    }, []);

    const connect = useCallback(async () => {
        if (unmounted.current || !wsBase) return;

        // Tiket sekali pakai: diminta ulang setiap kali menyambung.
        const ticket = await fetch(`/api/music/${serverId}/ticket`, { method: "POST" })
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => data?.ticket as string | undefined)
            .catch(() => undefined);
        if (unmounted.current) return;
        if (!ticket) return scheduleReconnect();

        const ws = new WebSocket(`${wsBase}/ws/music/${serverId}?ticket=${encodeURIComponent(ticket)}`);
        wsRef.current = ws;

        ws.onopen = () => {
            reconnectAttempt.current = 0;
            setWsConnected(true);
        };

        ws.onmessage = (event) => {
            try {
                setLiveStatus(JSON.parse(event.data));
            } catch {
                // payload rusak - abaikan, tunggu update berikutnya
            }
        };

        ws.onclose = () => {
            // Socket lama yang ditutup (ganti server) tidak boleh memicu retry.
            if (wsRef.current !== ws) return;
            setWsConnected(false);
            scheduleReconnect();
        };

        ws.onerror = () => ws.close();
    }, [serverId, wsBase, scheduleReconnect]);

    useEffect(() => {
        unmounted.current = false;
        connectRef.current = connect;
        connect();

        return () => {
            unmounted.current = true;
            if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
            const socket = wsRef.current;
            wsRef.current = null;
            socket?.close();
        };
    }, [connect]);

    const onLanguageChange = (selectedLang: "en" | "id") => {
        setLang(selectedLang);
        document.cookie = `NEXT_LOCALE=${selectedLang}; path=/; max-age=31536000; SameSite=Lax`;
    };

    const emitMusicAction = async (actionType: string, payload?: any) => {
        try {
            await sendMusicAction(serverId, actionType, payload);
        } catch (error) {
            console.error("Gagal mengirim aksi musik:", error);
        }
    };

    return (
        <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-red-500 selection:text-black">
            <Navbar user={user.value} currentLang={lang} changeLang={onLanguageChange} />

            {/* Diubah menjadi w-full agar meregang penuh tanpa batasan fleksibilitas layout */}
            <div className="flex pt-20 h-auto md:h-[calc(100vh)] overflow-y-auto md:overflow-hidden w-full">
                <Sidebar serverId={serverId} serverData={guildInfo.value.info} lang={lang} />
                
                {/* 
                  1. Mengembalikan konten murni nempel ke kiri dengan menghapus mx-auto.
                  2. Menambahkan pb-24 untuk mobile agar form tidak tertutup Floating Button Sidebar.
                */}
                <main className="w-full md:flex-1 md:overflow-y-auto p-4 md:p-8 bg-[#09070c] scroll-smooth pb-24 md:pb-8">
                    <div className="w-full max-w-none space-y-6 md:space-y-8 font-mono text-xs text-gray-300">
                        
                        {/* HEADLINE */}
                        <div className="space-y-2">
                            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 text-[10px] text-red-400 bg-red-950/40 border border-red-500/30 rounded-full">
                                <BsMusicNoteBeamed className="w-3 h-3 text-red-400 animate-pulse" /> {t.nodeTitle}
                            </div>
                            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white">{t.mainTitle}</h1>
                            <p className="text-[11px] text-gray-400 font-sans">{t.subTitle}</p>
                        </div>

                        {/* GRID UTAMA - Tetap responsif tetapi melebar penuh secara natural */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8 items-stretch w-full">
    
                            {/* KOLOM KIRI (PLAYER & SEARCH) */}
                            <div className="lg:col-span-2 flex flex-col gap-6 md:gap-8">
                                <MusicPlayer 
                                    status={liveStatus} 
                                    onAction={emitMusicAction} 
                                    lang={lang}
                                    isConnected={wsConnected}
                                />
                                <MusicSearch 
                                    serverId={serverId}
                                    onAddTrack={(track) => emitMusicAction("ADD_TRACK", { uri: track.uri })} 
                                    lang={lang} 
                                />
                            </div>

                            {/* KOLOM KANAN (PLAYLIST QUEUE) */}
                            <div className="w-full h-[450px] lg:h-0 lg:min-h-full flex flex-col">
                                <MusicQueue 
                                    queue={liveStatus.queue} 
                                    onRemoveTrack={(trackId) => emitMusicAction("REMOVE_TRACK", { trackId })} 
                                    onSkipTo={(index) => emitMusicAction("SKIP_TO", { index })}
                                    onReorder={(fromIndex, toIndex) => emitMusicAction("REORDER_TRACK", { fromIndex, toIndex })}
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