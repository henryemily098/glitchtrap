"use client";

import { useEffect, useState } from "react";
import {
    BsPlayFill,
    BsPauseFill,
    BsSkipEndFill,
    BsVolumeUpFill,
    BsBroadcast,
    BsPersonWorkspace,
    BsRepeat,
    BsRepeat1
} from "react-icons/bs";
import { MusicStatus } from "./Component";

interface PlayerProps {
    status: MusicStatus;
    onAction: (actionType: string, payload?: any) => Promise<void>;
    lang: "en" | "id";
    isConnected: boolean;
}

type LoopMode = "off" | "queue" | "track";

const LOOP_ORDER: LoopMode[] = ["off", "queue", "track"];

const content = {
    en: {
        nowPlaying: "NOW PLAYING",
        djTitle: "ACTIVE DJ/PRODUCER",
        voiceChannel: "VOICE ENCRYPTED CHANNEL",
        stopped: "MATRIX IDLE - NO TRACK PLAYING",
        noDj: "STANDBY",
        noChannel: "DISCONNECTED",
        live: "STREAM_ACTIVE",
        offline: "STREAM_OFFLINE",
        loop: {
            off: "Loop: Off",
            queue: "Loop: Queue",
            track: "Loop: Track"
        }
    },
    id: {
        nowPlaying: "SEDANG DIPUTAR",
        djTitle: "DJ AKTIF / PRODUSER",
        voiceChannel: "SALURAN SUARA TERENKRIPSI",
        stopped: "MATRIKS IDLE - TIDAK ADA LAGU",
        noDj: "TIDAK ADA",
        noChannel: "TERPUTUS",
        live: "STREAM_ACTIVE",
        offline: "STREAM_TERPUTUS",
        loop: {
            off: "Loop: Mati",
            queue: "Loop: Antrean",
            track: "Loop: 1 Lagu"
        }
    }
};

// Hitung konversi detik/menit dari timestamp milidetik Lavalink
function formatTime(ms: number) {
    if (!ms) return "0:00";
    const seconds = Math.floor((ms / 1000) % 60);
    const minutes = Math.floor((ms / (1000 * 60)) % 60);
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
}

export default function MusicPlayer({ status, onAction, lang, isConnected }: PlayerProps) {
    const t = content[lang];
    const track = status.currentTrack;

    /**
     * Backend TIDAK broadcast posisi setiap detik (lihat catatan throttle di
     * bot.js) supaya tidak membanjiri Redis/WebSocket saat banyak guild aktif
     * bersamaan. Progress bar tetap terlihat mulus dengan interpolasi lokal:
     * mulai dari posisi & timestamp terakhir yang diterima, lalu jalan sendiri
     * pakai jam browser sampai update berikutnya datang dan "mengoreksi" drift.
     */
    const [displayPosition, setDisplayPosition] = useState(track?.position || 0);

    useEffect(() => {
        setDisplayPosition(track?.position || 0);
        if (!status.isPlaying || !track) return;

        const baseline = track.position || 0;
        const startedAt = status.updatedAt || Date.now();

        const interval = setInterval(() => {
            const elapsed = Date.now() - startedAt;
            setDisplayPosition(Math.min(baseline + elapsed, track.duration));
        }, 500);

        return () => clearInterval(interval);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [track?.id, track?.position, status.updatedAt, status.isPlaying]);

    const progressPercentage = track && track.duration ? (displayPosition / track.duration) * 100 : 0;

    // Volume lokal untuk drag yang mulus - disinkronkan ulang tiap ada update
    // dari server, tapi TIDAK memicu request baru tiap kali server broadcast.
    const [displayVolume, setDisplayVolume] = useState(status.volume);
    useEffect(() => setDisplayVolume(status.volume), [status.volume]);

    // Mode loop lokal supaya responsif saat diklik, tetap disinkronkan dari
    // broadcast WebSocket bot (termasuk ketika berubah lewat command /loop).
    const [displayLoopMode, setDisplayLoopMode] = useState<LoopMode>(status.loopMode ?? "off");
    useEffect(() => {
        setDisplayLoopMode(status.loopMode ?? "off");
    }, [status.loopMode]);

    const handleCycleLoop = () => {
        const currentIndex = LOOP_ORDER.indexOf(displayLoopMode);
        const nextMode = LOOP_ORDER[(currentIndex + 1) % LOOP_ORDER.length];
        setDisplayLoopMode(nextMode);
        onAction("LOOP", { mode: nextMode });
    };

    const loopButtonStyle =
        displayLoopMode === "track"
            ? "bg-amber-600/20 border-amber-500/60 text-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.25)]"
            : displayLoopMode === "queue"
            ? "bg-red-600/20 border-red-500/60 text-red-400 shadow-[0_0_10px_rgba(239,68,68,0.25)]"
            : "bg-neutral-950 border-neutral-800 hover:border-neutral-700 hover:text-white text-gray-400";

    return (
        <div className="p-4 md:p-6 bg-neutral-900/30 border border-neutral-900 rounded-xl space-y-5 md:space-y-6">
            
            {/* LIVE BANNER STATUS - Dibuat flex & grid adaptif */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4 pb-4 border-b border-neutral-900/60">
                <div className="flex items-center gap-3 p-3 bg-neutral-950/60 border border-neutral-900 rounded-lg min-w-0">
                    <div className="p-2 bg-red-950/40 border border-red-900/40 text-red-400 rounded-md shrink-0">
                        <BsPersonWorkspace className="w-4 h-4 animate-pulse" />
                    </div>
                    <div className="min-w-0 flex-1">
                        <span className="text-[9px] text-gray-500 uppercase tracking-widest block truncate">{t.djTitle}</span>
                        <span className="text-[11px] text-gray-200 font-bold font-sans block truncate">
                            {status.activeDj ? status.activeDj.username : t.noDj}
                        </span>
                    </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-neutral-950/60 border border-neutral-900 rounded-lg min-w-0">
                    <div className="p-2 bg-purple-950/40 border border-purple-900/40 text-purple-400 rounded-md shrink-0">
                        <BsBroadcast className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                        <span className="text-[9px] text-gray-500 uppercase tracking-widest block truncate">{t.voiceChannel}</span>
                        <span className="text-[11px] text-gray-200 font-bold font-sans block truncate">
                            {status.voiceChannel || t.noChannel}
                        </span>
                    </div>
                </div>
            </div>

            {/* ARTWORK DAN PROGRES BAR REAL-TIME - Mengamankan teks panjang dengan truncation */}
            {track ? (
                <>
                    <div className="flex flex-col sm:flex-row gap-4 md:gap-5 items-center text-center sm:text-left min-w-0 w-full">
                        <img 
                            src={track.thumbnail} 
                            alt={track.title} 
                            className="w-20 h-20 md:w-24 md:h-24 rounded-lg object-cover border border-neutral-800 shadow-[0_0_15px_rgba(0,0,0,0.5)] shrink-0"
                        />
                        <div className="flex-1 min-w-0 space-y-1 w-full">
                            <div className="flex justify-center sm:justify-start">
                                <span className="text-[9px] text-red-500 font-bold tracking-widest bg-red-950/30 px-2 py-0.5 border border-red-900/30 rounded inline-block">
                                    {t.nowPlaying}
                                </span>
                            </div>
                            <h2 className="text-xs md:text-sm font-bold text-white tracking-wide font-sans pt-1 truncate w-full" title={track.title}>
                                {track.title}
                            </h2>
                            <p className="text-[10px] md:text-[11px] text-gray-400 truncate w-full">{track.artist}</p>
                            <p className="text-[9px] text-gray-500 mt-2 truncate w-full">
                                Requested by: <span className="text-gray-300">{track.requestedBy}</span>
                            </p>
                        </div>
                    </div>

                    <div className="space-y-1 pt-1">
                        <div className="flex justify-between text-[9px] text-gray-500 font-mono">
                            <span>{formatTime(displayPosition)}</span>
                            <span>{formatTime(track.duration)}</span>
                        </div>
                        <div className="w-full bg-neutral-950 rounded-full h-1.5 overflow-hidden border border-neutral-900">
                            <div className="bg-red-600 h-full shadow-[0_0_8px_rgba(239,68,68,0.6)] transition-all duration-300 ease-linear" style={{ width: `${progressPercentage}%` }}/>
                        </div>
                    </div>
                </>
            ) : (
                <div className="py-10 text-center text-gray-600 italic font-sans text-[11px]">{t.stopped}</div>
            )}

            {/* INTERFACE KONTROL - Didesain agar fleksibel di layar sempit */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                
                {/* Bagian Volume Slider */}
                <div className="flex items-center gap-2 shrink-0">
                    <BsVolumeUpFill className="w-4 h-4 text-gray-500 shrink-0" />
                    <input 
                        type="range" min="0" max="100" value={displayVolume}
                        onChange={(e) => setDisplayVolume(Number(e.target.value))}
                        onMouseUp={(e) => onAction("SET_VOLUME", { volume: Number((e.target as HTMLInputElement).value) })}
                        onTouchEnd={(e) => onAction("SET_VOLUME", { volume: Number((e.target as HTMLInputElement).value) })}
                        className="w-16 sm:w-20 accent-red-600 cursor-pointer bg-neutral-950 h-1 rounded" 
                    />
                    <span className="text-[10px] text-gray-500 w-8 font-mono">{displayVolume}%</span>
                </div>

                {/* Bagian Tombol Kontrol */}
                <div className="flex items-center gap-3">
                    <button 
                        onClick={() => onAction(status.isPlaying ? "PAUSE" : "RESUME")}
                        disabled={!track}
                        className="p-2.5 md:p-3 rounded-full bg-red-600 hover:bg-red-500 text-white transition-all shadow-[0_0_15px_rgba(239,68,68,0.3)] disabled:opacity-40 cursor-pointer shrink-0"
                    >
                        {status.isPlaying ? <BsPauseFill className="w-4 h-4 md:w-5 md:h-5" /> : <BsPlayFill className="w-4 h-4 md:w-5 md:h-5" />}
                    </button>
                    <button 
                        onClick={() => onAction("SKIP")} disabled={!track}
                        className="p-2 md:p-2.5 rounded-full bg-neutral-950 border border-neutral-800 hover:border-neutral-700 hover:text-white text-gray-400 transition-all disabled:opacity-40 cursor-pointer shrink-0"
                    >
                        <BsSkipEndFill className="w-3.5 h-3.5 md:w-4 md:h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={handleCycleLoop}
                        disabled={!track}
                        title={t.loop[displayLoopMode]}
                        aria-label={t.loop[displayLoopMode]}
                        className={`p-2 md:p-2.5 rounded-full border transition-all disabled:opacity-40 cursor-pointer shrink-0 ${loopButtonStyle}`}
                    >
                        {displayLoopMode === "track" ? (
                            <BsRepeat1 className="w-3.5 h-3.5 md:w-4 md:h-4" />
                        ) : (
                            <BsRepeat className="w-3.5 h-3.5 md:w-4 md:h-4" />
                        )}
                    </button>
                </div>

                {/* Status Indikator Koneksi (Desktop & Tablet) */}
                {/* Mobile: Pindah ke posisi rapi tanpa merusak tata baris */}
                <div className="w-auto sm:w-28 text-right block sm:block">
                    <span className={`inline-flex items-center gap-1.5 text-[9px] px-2 py-0.5 border rounded ${isConnected ? "text-emerald-400 bg-emerald-950/30 border-emerald-900/30" : "text-gray-500 bg-neutral-950 border-neutral-800"}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? "bg-emerald-500 animate-pulse" : "bg-gray-600"}`} />
                        {isConnected ? t.live : t.offline}
                    </span>
                </div>
            </div>
        </div>
    );
}
