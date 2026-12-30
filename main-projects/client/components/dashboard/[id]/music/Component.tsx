"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { BsMusicNoteBeamed, BsVolumeUpFill, BsHash, BsX, BsPlayFill } from "react-icons/bs";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/dashboard/[id]/Sidebar";
import MusicPlayer from "@/components/dashboard/[id]/music/MusicPlayer";
import MusicSearch from "@/components/dashboard/[id]/music/MusicSearch";
import MusicQueue from "@/components/dashboard/[id]/music/MusicQueue";
import LyricsPanel from "@/components/music/LyricsPanel";
import {
    sendMusicAction,
    fetchPlayableVoiceChannels,
    fetchPlayableTextChannels
} from "@/components/dashboard/[id]/music/action";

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
    filter?: string;
    playbackRate?: number;
    queue: Track[];
    updatedAt?: number;
}

interface ChannelOption {
    id: string;
    name: string;
    type: number;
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
    filter: "normal",
    playbackRate: 1,
    queue: []
};

const content = {
    en: {
        nodeTitle: "LIVE_AUDIO_STREAM_MATRIX",
        mainTitle: "Acoustic Command Node",
        subTitle: "Monitors and controls the automated Lavalink client frequency inside the server matrix.",
        vcModalTitle: "SELECT PLAYBACK CHANNELS",
        vcModalDesc: "The bot is not currently in a voice channel. Pick a voice channel for audio and a text channel for now-playing updates.",
        vcSectionLabel: "VOICE CHANNEL",
        vcSectionHint: "Requires View Channel, Connect, and Speak",
        tcSectionLabel: "TEXT CHANNEL (NOW PLAYING)",
        tcSectionHint: "Requires View Channel, Send Messages, and Embed Links",
        vcLoading: "Checking available channels...",
        vcEmpty: "No voice channel found where the bot has View Channel, Connect, and Speak permissions.",
        tcEmpty: "No text channel found where the bot has View Channel, Send Messages, and Embed Links permissions.",
        vcError: "Failed to load available channels. Please try again.",
        vcCancel: "Cancel",
        vcConfirm: "Play Here",
        vcConfirming: "Connecting..."
    },
    id: {
        nodeTitle: "MATRIKS_ALIRAN_AUDIO_LANGSUNG",
        mainTitle: "Simpul Kontrol Akustik",
        subTitle: "Memantau dan mengendalikan frekuensi klien otomatis Lavalink di dalam matriks server.",
        vcModalTitle: "PILIH CHANNEL PEMUTARAN",
        vcModalDesc: "Bot sedang berada di luar voice channel. Pilih voice channel untuk audio dan text channel untuk pesan now-playing.",
        vcSectionLabel: "VOICE CHANNEL",
        vcSectionHint: "Syarat: View Channel, Connect, dan Speak",
        tcSectionLabel: "TEXT CHANNEL (NOW PLAYING)",
        tcSectionHint: "Syarat: View Channel, Send Messages, dan Embed Links",
        vcLoading: "Memeriksa channel yang tersedia...",
        vcEmpty: "Tidak ada voice channel yang memenuhi izin View Channel, Connect, dan Speak untuk bot.",
        tcEmpty: "Tidak ada text channel yang memenuhi izin View Channel, Send Messages, dan Embed Links untuk bot.",
        vcError: "Gagal memuat daftar channel. Silakan coba lagi.",
        vcCancel: "Batal",
        vcConfirm: "Putar di Sini",
        vcConfirming: "Menyambungkan..."
    }
};

export default function MusicComponent({ user, serverId, initialLang, guildInfo, wsBase }: MusicClientProps) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const t = content[lang];

    const [liveStatus, setLiveStatus] = useState<MusicStatus>(EMPTY_STATUS);
    const [wsConnected, setWsConnected] = useState(false);

    // State pop-up pilih voice channel & text channel ketika bot belum berada di voice channel
    const [pendingTrack, setPendingTrack] = useState<Omit<Track, "id" | "requestedBy"> | null>(null);
    const [voiceChannels, setVoiceChannels] = useState<ChannelOption[]>([]);
    const [textChannels, setTextChannels] = useState<ChannelOption[]>([]);
    const [vcLoading, setVcLoading] = useState(false);
    const [vcError, setVcError] = useState<string | null>(null);
    const [selectedVcId, setSelectedVcId] = useState<string>("");
    const [selectedTcId, setSelectedTcId] = useState<string>("");
    const [joiningVc, setJoiningVc] = useState(false);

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

    const closeVcModal = () => {
        if (joiningVc) return;
        setPendingTrack(null);
        setVcError(null);
    };

    const handleAddTrack = async (track: Omit<Track, "id" | "requestedBy">) => {
        // Jika bot sudah ada di voice channel, langsung masukkan ke antrean
        if (liveStatus.voiceChannel) {
            await emitMusicAction("ADD_TRACK", { uri: track.uri });
            return;
        }

        // Bot masih di luar channel -> tampilkan pop-up pilih voice channel & text channel
        setPendingTrack(track);
        setVoiceChannels([]);
        setTextChannels([]);
        setSelectedVcId("");
        setSelectedTcId("");
        setVcError(null);
        setVcLoading(true);
        try {
            const [vChannels, tChannels]: [ChannelOption[], ChannelOption[]] = await Promise.all([
                fetchPlayableVoiceChannels(serverId),
                fetchPlayableTextChannels(serverId)
            ]);
            setVoiceChannels(vChannels || []);
            setTextChannels(tChannels || []);
            if (vChannels && vChannels.length > 0) {
                setSelectedVcId(vChannels[0].id);
            }
            if (tChannels && tChannels.length > 0) {
                setSelectedTcId(tChannels[0].id);
            }
        } catch {
            setVcError(t.vcError);
        } finally {
            setVcLoading(false);
        }
    };

    const handleConfirmChannels = async () => {
        if (!pendingTrack || !selectedVcId || !selectedTcId) return;
        setJoiningVc(true);
        try {
            await emitMusicAction("ADD_TRACK", {
                uri: pendingTrack.uri,
                voiceChannelId: selectedVcId,
                textChannelId: selectedTcId
            });
            setPendingTrack(null);
        } finally {
            setJoiningVc(false);
        }
    };

    const canConfirm =
        Boolean(selectedVcId) &&
        Boolean(selectedTcId) &&
        !vcLoading &&
        !joiningVc &&
        voiceChannels.length > 0 &&
        textChannels.length > 0;

    return (
        <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-red-500 selection:text-black">
            <Navbar user={user.value} currentLang={lang} changeLang={onLanguageChange} />

            {/* Diubah menjadi w-full agar meregang penuh tanpa batasan fleksibilitas layout */}
            <div className="flex pt-20 h-auto md:h-[calc(100vh)] overflow-y-auto md:overflow-hidden w-full">
                <Sidebar serverId={serverId} serverData={guildInfo.value.info} lang={lang} />
                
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

                        {/* GRID UTAMA */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8 items-stretch w-full">
    
                            {/* KOLOM KIRI (PLAYER & SEARCH) */}
                            <div className="lg:col-span-2 flex flex-col gap-6 md:gap-8">
                                <MusicPlayer 
                                    status={liveStatus} 
                                    onAction={emitMusicAction} 
                                    lang={lang}
                                    isConnected={wsConnected}
                                />
                                <LyricsPanel
                                    track={liveStatus.currentTrack}
                                    isPlaying={liveStatus.isPlaying}
                                    updatedAt={liveStatus.updatedAt}
                                    filter={liveStatus.filter}
                                    playbackRate={liveStatus.playbackRate}
                                    lang={lang}
                                    compact
                                />
                                <MusicSearch 
                                    serverId={serverId}
                                    onAddTrack={handleAddTrack} 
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

            {/* MODAL PILIH VOICE CHANNEL & TEXT CHANNEL */}
            {pendingTrack && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
                    onClick={closeVcModal}
                >
                    <div
                        className="w-full max-w-md max-h-[90vh] flex flex-col bg-[#0f0c14] border border-red-900/40 rounded-2xl overflow-hidden shadow-[0_0_45px_rgba(239,68,68,0.12)] font-mono"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-neutral-800/80 shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-lg bg-red-950/40 border border-red-900/40 text-red-400 shrink-0">
                                    <BsVolumeUpFill className="w-4 h-4" />
                                </div>
                                <div>
                                    <h3 className="text-xs font-bold tracking-wider text-white">
                                        {t.vcModalTitle}
                                    </h3>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={closeVcModal}
                                disabled={joiningVc}
                                className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-neutral-800 disabled:opacity-40 cursor-pointer"
                            >
                                <BsX className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-5 space-y-4 font-sans overflow-y-auto">
                            <p className="text-xs text-gray-400 leading-relaxed">{t.vcModalDesc}</p>

                            {/* Preview lagu yang dipilih */}
                            <div className="flex items-center gap-3 p-2.5 bg-neutral-950/80 border border-neutral-800/80 rounded-lg">
                                {pendingTrack.thumbnail ? (
                                    <img
                                        src={pendingTrack.thumbnail}
                                        alt=""
                                        className="w-10 h-10 rounded object-cover shrink-0 border border-neutral-800"
                                    />
                                ) : (
                                    <div className="w-10 h-10 rounded bg-neutral-900 border border-neutral-800 flex items-center justify-center text-red-400 shrink-0">
                                        <BsMusicNoteBeamed className="w-4 h-4" />
                                    </div>
                                )}
                                <div className="min-w-0 flex-1">
                                    <p className="text-xs font-semibold text-white truncate">{pendingTrack.title}</p>
                                    <p className="text-[10px] text-gray-400 truncate">{pendingTrack.artist}</p>
                                </div>
                            </div>

                            {vcLoading ? (
                                <div className="py-6 text-center text-xs text-gray-400">{t.vcLoading}</div>
                            ) : vcError ? (
                                <div className="py-4 px-3 rounded-lg bg-red-950/30 border border-red-900/40 text-xs text-red-300 text-center">
                                    {vcError}
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {/* Bagian 1: Voice Channel */}
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-[10px] font-mono font-bold tracking-wider text-gray-300">
                                                {t.vcSectionLabel}
                                            </span>
                                            <span className="text-[9px] text-gray-500 text-right">
                                                {t.vcSectionHint}
                                            </span>
                                        </div>
                                        {voiceChannels.length === 0 ? (
                                            <div className="py-3.5 px-3 rounded-lg bg-amber-950/20 border border-amber-900/40 text-[11px] text-amber-300 text-center leading-relaxed">
                                                {t.vcEmpty}
                                            </div>
                                        ) : (
                                            <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                                                {voiceChannels.map((ch) => {
                                                    const selected = selectedVcId === ch.id;
                                                    return (
                                                        <button
                                                            key={ch.id}
                                                            type="button"
                                                            onClick={() => setSelectedVcId(ch.id)}
                                                            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                                                                selected
                                                                    ? "bg-red-600/15 border-red-500/60 text-white font-semibold"
                                                                    : "bg-neutral-950/70 border-neutral-800 text-gray-300 hover:border-neutral-600"
                                                            }`}
                                                        >
                                                            <BsVolumeUpFill
                                                                className={`w-3.5 h-3.5 shrink-0 ${selected ? "text-red-400" : "text-gray-500"}`}
                                                            />
                                                            <span className="truncate flex-1">{ch.name}</span>
                                                            <span className="text-[9px] font-mono text-gray-500 uppercase">
                                                                {ch.type === 13 ? "STAGE" : "VOICE"}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>

                                    {/* Bagian 2: Text Channel (Now Playing) */}
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-[10px] font-mono font-bold tracking-wider text-gray-300">
                                                {t.tcSectionLabel}
                                            </span>
                                            <span className="text-[9px] text-gray-500 text-right">
                                                {t.tcSectionHint}
                                            </span>
                                        </div>
                                        {textChannels.length === 0 ? (
                                            <div className="py-3.5 px-3 rounded-lg bg-amber-950/20 border border-amber-900/40 text-[11px] text-amber-300 text-center leading-relaxed">
                                                {t.tcEmpty}
                                            </div>
                                        ) : (
                                            <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                                                {textChannels.map((ch) => {
                                                    const selected = selectedTcId === ch.id;
                                                    return (
                                                        <button
                                                            key={ch.id}
                                                            type="button"
                                                            onClick={() => setSelectedTcId(ch.id)}
                                                            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                                                                selected
                                                                    ? "bg-red-600/15 border-red-500/60 text-white font-semibold"
                                                                    : "bg-neutral-950/70 border-neutral-800 text-gray-300 hover:border-neutral-600"
                                                            }`}
                                                        >
                                                            <BsHash
                                                                className={`w-4 h-4 shrink-0 ${selected ? "text-red-400" : "text-gray-500"}`}
                                                            />
                                                            <span className="truncate flex-1">{ch.name}</span>
                                                            <span className="text-[9px] font-mono text-gray-500 uppercase">
                                                                {ch.type === 5 ? "NEWS" : "TEXT"}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Tombol aksi */}
                            <div className="flex items-center justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={closeVcModal}
                                    disabled={joiningVc}
                                    className="px-4 py-2 rounded-lg border border-neutral-800 bg-neutral-950 hover:border-neutral-600 text-gray-300 text-xs font-medium transition-colors disabled:opacity-40 cursor-pointer"
                                >
                                    {t.vcCancel}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleConfirmChannels}
                                    disabled={!canConfirm}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                                >
                                    <BsPlayFill className="w-4 h-4" />
                                    {joiningVc ? t.vcConfirming : t.vcConfirm}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
