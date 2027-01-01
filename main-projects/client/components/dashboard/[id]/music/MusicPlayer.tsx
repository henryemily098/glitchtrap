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
    BsRepeat1,
    BsSliders,
    BsPower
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

const AUDIO_FILTER_OPTIONS = [
    { value: "normal", en: "Normal (Flat)", id: "Normal (Standar)" },
    { value: "bassboost", en: "Bass Boost", id: "Bass Boost" },
    { value: "nightcore", en: "Nightcore", id: "Nightcore" },
    { value: "vaporwave", en: "Vaporwave", id: "Vaporwave" },
    { value: "8d", en: "8D Audio", id: "Audio 8D" },
    { value: "karaoke", en: "Karaoke", id: "Karaoke" },
    { value: "pop", en: "Pop", id: "Pop" },
    { value: "rock", en: "Rock", id: "Rock" },
    { value: "electronic", en: "Electronic", id: "Electronic" },
    { value: "soft", en: "Soft", id: "Soft" }
];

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
        filterLabel: "AUDIO EQ / EFFECT",
        loop: {
            off: "Loop: Off",
            queue: "Loop: Queue",
            track: "Loop: Track"
        },
        disconnectTitle: "Disconnect & clear queue"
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
        filterLabel: "EFEK / EQ AUDIO",
        loop: {
            off: "Loop: Mati",
            queue: "Loop: Antrean",
            track: "Loop: 1 Lagu"
        },
        disconnectTitle: "Putuskan & hapus seluruh antrean"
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

    const [displayPosition, setDisplayPosition] = useState(track?.position || 0);

    const playbackRate =
        status.playbackRate ??
        (status.filter === "nightcore" ? 1.2 : status.filter === "vaporwave" ? 0.85 : 1);

    useEffect(() => {
        if (!track) {
            setDisplayPosition(0);
            return;
        }

        const baseline = track.position || 0;
        if (!status.isPlaying) {
            setDisplayPosition(baseline);
            return;
        }

        const startedAt = status.updatedAt || Date.now();
        const update = () => {
            const elapsed = Math.max(0, Date.now() - startedAt) * playbackRate;
            setDisplayPosition(Math.min(baseline + elapsed, track.duration));
        };

        update();
        const interval = setInterval(update, 250);

        return () => clearInterval(interval);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [track?.id, track?.position, status.updatedAt, status.isPlaying, playbackRate]);

    const progressPercentage = track && track.duration ? (displayPosition / track.duration) * 100 : 0;

    const [displayVolume, setDisplayVolume] = useState(status.volume);
    useEffect(() => setDisplayVolume(status.volume), [status.volume]);

    const [displayLoopMode, setDisplayLoopMode] = useState<LoopMode>(status.loopMode ?? "off");
    useEffect(() => {
        setDisplayLoopMode(status.loopMode ?? "off");
    }, [status.loopMode]);

    const [displayFilter, setDisplayFilter] = useState<string>(status.filter ?? "normal");
    useEffect(() => {
        setDisplayFilter(status.filter ?? "normal");
    }, [status.filter]);

    const handleCycleLoop = () => {
        const currentIndex = LOOP_ORDER.indexOf(displayLoopMode);
        const nextMode = LOOP_ORDER[(currentIndex + 1) % LOOP_ORDER.length];
        setDisplayLoopMode(nextMode);
        onAction("LOOP", { mode: nextMode });
    };

    const handleFilterChange = (nextFilter: string) => {
        setDisplayFilter(nextFilter);
        onAction("SET_FILTER", { filter: nextFilter });
    };

    const [disconnecting, setDisconnecting] = useState(false);
    const canDisconnect = Boolean(track) || Boolean(status.voiceChannel);

    const handleDisconnect = async () => {
        if (!canDisconnect || disconnecting) return;
        setDisconnecting(true);
        try {
            await onAction("STOP");
        } finally {
            setDisconnecting(false);
        }
    };

    const loopButtonStyle =
        displayLoopMode === "track"
            ? "bg-amber-600/20 border-amber-500/60 text-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.25)]"
            : displayLoopMode === "queue"
            ? "bg-red-600/20 border-red-500/60 text-red-400 shadow-[0_0_10px_rgba(239,68,68,0.25)]"
            : "bg-neutral-950 border-neutral-800 hover:border-neutral-700 hover:text-white text-gray-400";

    return (
        <div className="p-4 md:p-6 bg-neutral-900/30 border border-neutral-900 rounded-xl space-y-5 md:space-y-6">
            
            {/* LIVE BANNER STATUS */}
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

            {/* ARTWORK DAN PROGRES BAR REAL-TIME */}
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

            {/* INTERFACE KONTROL */}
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
                    <button
                        type="button"
                        onClick={handleDisconnect}
                        disabled={!canDisconnect || disconnecting}
                        title={t.disconnectTitle}
                        aria-label={t.disconnectTitle}
                        className="p-2 md:p-2.5 rounded-full bg-red-950/20 border border-red-900/50 text-red-400 hover:bg-red-600/25 hover:border-red-500/70 hover:text-red-300 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
                    >
                        <BsPower className={`w-3.5 h-3.5 md:w-4 md:h-4 ${disconnecting ? "animate-pulse" : ""}`} />
                    </button>
                </div>

                {/* Status Indikator Koneksi */}
                <div className="w-auto sm:w-28 text-right block sm:block">
                    <span className={`inline-flex items-center gap-1.5 text-[9px] px-2 py-0.5 border rounded ${isConnected ? "text-emerald-400 bg-emerald-950/30 border-emerald-900/30" : "text-gray-500 bg-neutral-950 border-neutral-800"}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? "bg-emerald-500 animate-pulse" : "bg-gray-600"}`} />
                        {isConnected ? t.live : t.offline}
                    </span>
                </div>
            </div>

            {/* BARIS FILTER / EQ AUDIO */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-3 border-t border-neutral-900/60">
                <label
                    htmlFor="music-audio-filter"
                    className="inline-flex items-center gap-2 text-[10px] text-gray-400 font-mono tracking-wider uppercase"
                >
                    <BsSliders className="w-3.5 h-3.5 text-red-400 shrink-0" />
                    {t.filterLabel}
                </label>
                <select
                    id="music-audio-filter"
                    value={displayFilter}
                    disabled={!track}
                    onChange={(e) => handleFilterChange(e.target.value)}
                    className="w-full sm:w-52 px-3 py-1.5 rounded-lg bg-neutral-950 border border-neutral-800 focus:border-red-500/60 focus:outline-none text-xs text-gray-200 font-sans disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                    {AUDIO_FILTER_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value} className="bg-[#0f0c14] text-gray-200">
                            {opt[lang]}
                        </option>
                    ))}
                </select>
            </div>
        </div>
    );
}
