"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
    BsBroadcast,
    BsChevronLeft,
    BsChevronRight,
    BsExclamationTriangle,
    BsMusicNoteBeamed,
    BsMusicNoteList,
    BsPauseFill,
    BsPersonWorkspace,
    BsPlayFill,
    BsRepeat,
    BsRepeat1,
    BsVolumeUpFill
} from "react-icons/bs";
import Navbar from "@/components/Navbar";
import LyricsPanel from "@/components/music/LyricsPanel";
import defaultGuildIcon from "@/assets/logo.png";

type LoopMode = "off" | "queue" | "track";

interface Track {
    id?: string;
    title: string;
    artist?: string;
    duration?: number;
    thumbnail?: string;
    requestedBy?: string;
    position?: number;
}

interface ActiveDj {
    username: string;
    avatar?: string;
}

interface PublicPlayerState {
    isPlaying: boolean;
    currentTrack: Track | null;
    activeDj: ActiveDj | null;
    voiceChannel: string | null;
    volume: number;
    loopMode: LoopMode;
    filter?: string;
    playbackRate?: number;
    queue: Track[];
    updatedAt: number;
}

interface PublicMusicData {
    guildId: string;
    guildName: string;
    guildIcon: string | null;
    player: PublicPlayerState;
}

interface PublicPlayerProps {
    user: any;
    serverId: string;
    initialLang: "en" | "id";
    initialData: PublicMusicData | null;
    errored: boolean;
    wsBase: string;
}

const content = {
    en: {
        eyebrow: "PUBLIC_AUDIO_STREAM",
        nowPlaying: "NOW PLAYING",
        paused: "PAUSED",
        playing: "PLAYING",
        djTitle: "ACTIVE DJ",
        voiceChannel: "VOICE CHANNEL",
        noDj: "STANDBY",
        noChannel: "DISCONNECTED",
        idleTitle: "No track is currently playing",
        idleDesc: "Start playing music in Discord to see it live here.",
        requestedBy: "Requested by",
        queueTitle: "UP NEXT",
        queueCount: "{count} in queue",
        emptyQueue: "The queue is currently empty.",
        live: "LIVE_SYNC",
        idle: "IDLE",
        readOnly: "READ_ONLY",
        loop: {
            off: "Loop: Off",
            queue: "Loop: Queue",
            track: "Loop: Track"
        },
        notFoundTitle: "Server not found",
        notFoundDesc: "This server doesn't exist, or the Glitchtrap bot hasn't joined it yet.",
        poweredBy: "Powered by Glitchtrap",
        prev: "Prev",
        next: "Next",
        pageOf: "Page {page} of {total}"
    },
    id: {
        eyebrow: "STREAM_AUDIO_PUBLIK",
        nowPlaying: "SEDANG DIPUTAR",
        paused: "DIJEDA",
        playing: "MEMUTAR",
        djTitle: "DJ AKTIF",
        voiceChannel: "SALURAN SUARA",
        noDj: "SIAGA",
        noChannel: "TERPUTUS",
        idleTitle: "Tidak ada lagu yang sedang diputar",
        idleDesc: "Putar musik di Discord untuk melihatnya secara langsung di sini.",
        requestedBy: "Diminta oleh",
        queueTitle: "BERIKUTNYA",
        queueCount: "{count} di antrean",
        emptyQueue: "Antrean saat ini masih kosong.",
        live: "SINKRON_LIVE",
        idle: "IDLE",
        readOnly: "HANYA_LIHAT",
        loop: {
            off: "Loop: Mati",
            queue: "Loop: Antrean",
            track: "Loop: 1 Lagu"
        },
        notFoundTitle: "Server tidak ditemukan",
        notFoundDesc: "Server ini tidak ada, atau bot Glitchtrap belum bergabung ke dalamnya.",
        poweredBy: "Didukung oleh Glitchtrap",
        prev: "Sebelumnya",
        next: "Berikutnya",
        pageOf: "Halaman {page} dari {total}"
    }
};

function formatTime(ms?: number) {
    if (!ms || ms < 0) return "0:00";
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (hours > 0) {
        return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }
    return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export default function Component({ user, serverId, initialLang, initialData, errored, wsBase }: PublicPlayerProps) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const [data, setData] = useState<PublicMusicData | null>(initialData);
    const [isError, setIsError] = useState(errored);
    const [wsConnected, setWsConnected] = useState(false);
    const t = content[lang];

    const onLanguageChange = (selectedLang: "en" | "id") => {
        setLang(selectedLang);
        document.cookie = `NEXT_LOCALE=${selectedLang}; path=/; max-age=31536000; SameSite=Lax`;
    };

    const wsRef = useRef<WebSocket | null>(null);
    const reconnectAttempt = useRef(0);
    const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const unmounted = useRef(false);
    const connectRef = useRef<() => void>(() => {});

    const scheduleReconnect = useCallback(() => {
        if (unmounted.current) return;
        const delay = Math.min(1000 * 2 ** reconnectAttempt.current, 30_000);
        reconnectAttempt.current += 1;
        if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
        reconnectTimer.current = setTimeout(() => connectRef.current(), delay);
    }, []);

    const connect = useCallback(() => {
        if (unmounted.current || !wsBase) return;

        const ws = new WebSocket(`${wsBase}/ws/public/music/${encodeURIComponent(serverId)}`);
        wsRef.current = ws;

        ws.onopen = () => {
            reconnectAttempt.current = 0;
            setWsConnected(true);
        };

        ws.onmessage = (event) => {
            try {
                const nextPlayer: PublicPlayerState = JSON.parse(event.data);
                setData((prev) =>
                    prev ? { ...prev, player: { ...prev.player, ...nextPlayer } } : prev
                );
                setIsError(false);
            } catch {
                // payload rusak - abaikan, tunggu update berikutnya
            }
        };

        ws.onclose = () => {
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

    // Fallback polling hanya aktif jika WebSocket sedang terputus / wsBase kosong
    useEffect(() => {
        if (wsConnected) return;
        let active = true;

        const fetchState = async () => {
            if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
            try {
                const res = await fetch(`/api/public/music/${encodeURIComponent(serverId)}`, {
                    cache: "no-store"
                });
                if (!res.ok) {
                    if (res.status === 404 && active && !data) setIsError(true);
                    return;
                }
                const json: PublicMusicData = await res.json();
                if (active) {
                    setData(json);
                    setIsError(false);
                }
            } catch {
                // Abaikan error sementara saat polling agar tampilan terakhir tetap bertahan
            }
        };

        const interval = setInterval(fetchState, 4000);
        return () => {
            active = false;
            clearInterval(interval);
        };
    }, [serverId, wsConnected]);

    const player = data?.player;
    const track = player?.currentTrack ?? null;
    const loopMode: LoopMode = player?.loopMode ?? "off";
    const queue = player?.queue ?? [];

    const QUEUE_PAGE_SIZE = 10;
    const [queuePage, setQueuePage] = useState(0);
    const totalQueuePages = Math.max(1, Math.ceil(queue.length / QUEUE_PAGE_SIZE));
    useEffect(() => {
        if (queuePage > totalQueuePages - 1) setQueuePage(totalQueuePages - 1);
    }, [queuePage, totalQueuePages]);
    const queueStart = queuePage * QUEUE_PAGE_SIZE;
    const pageTracks = queue.slice(queueStart, queueStart + QUEUE_PAGE_SIZE);

    const playbackRate =
        player?.playbackRate ??
        (player?.filter === "nightcore" ? 1.2 : player?.filter === "vaporwave" ? 0.85 : 1);

    // Interpolasi progress bar lokal agar bergerak mulus di antara interval polling
    const [displayPosition, setDisplayPosition] = useState(track?.position || 0);

    useEffect(() => {
        if (!track) {
            setDisplayPosition(0);
            return;
        }

        const baseline = track.position || 0;
        if (!player?.isPlaying) {
            setDisplayPosition(baseline);
            return;
        }

        const startedAt = player.updatedAt || Date.now();
        const maxDur = track.duration || Infinity;
        const update = () => {
            const elapsed = Math.max(0, Date.now() - startedAt) * playbackRate;
            setDisplayPosition(Math.min(baseline + elapsed, maxDur));
        };

        update();
        const interval = setInterval(update, 250);

        return () => clearInterval(interval);
    }, [track?.id, track?.position, track?.duration, player?.updatedAt, player?.isPlaying, playbackRate]);

    const progressPercentage =
        track && track.duration && track.duration > 0
            ? Math.min((displayPosition / track.duration) * 100, 100)
            : 0;

    if (isError || !data || !player) {
        return (
            <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-red-500 selection:text-black">
                <Navbar user={user} currentLang={lang} changeLang={onLanguageChange} />
                <div className="pt-32 px-4 flex flex-col items-center text-center gap-4 max-w-md mx-auto">
                    <div className="p-4 bg-red-950/30 border border-red-900/40 rounded-full">
                        <BsExclamationTriangle className="w-8 h-8 text-red-400" />
                    </div>
                    <h1 className="text-xl font-bold text-white font-mono">{t.notFoundTitle}</h1>
                    <p className="text-sm text-gray-400">{t.notFoundDesc}</p>
                </div>
            </div>
        );
    }

    const loopBadgeStyle =
        loopMode === "track"
            ? "bg-amber-600/20 border-amber-500/60 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.25)]"
            : loopMode === "queue"
            ? "bg-red-600/20 border-red-500/60 text-red-400 shadow-[0_0_12px_rgba(239,68,68,0.25)]"
            : "bg-neutral-950 border-neutral-800 text-gray-500";

    const playIndicatorStyle = player.isPlaying && track
        ? "bg-red-600 border-red-500 text-white shadow-[0_0_18px_rgba(239,68,68,0.35)]"
        : track
        ? "bg-neutral-900 border-neutral-700 text-gray-300"
        : "bg-neutral-950 border-neutral-800 text-gray-600";

    return (
        <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-red-500 selection:text-black">
            <Navbar user={user} currentLang={lang} changeLang={onLanguageChange} />

            <main className="pt-28 pb-16 px-4 md:px-8 max-w-6xl mx-auto space-y-6 font-mono">
                {/* HEADER SERVER */}
                <div className="flex flex-col items-center text-center gap-3">
                    <div className="inline-flex items-center gap-2 px-2.5 py-0.5 text-[10px] text-red-400 bg-red-950/40 border border-red-500/30 rounded-full">
                        <BsMusicNoteBeamed className="w-3 h-3 text-red-400" /> {t.eyebrow}
                    </div>

                    <div className="relative p-[2px] bg-gradient-to-b from-red-500 to-purple-600 rounded-2xl mt-2">
                        <Image
                            loading="eager"
                            src={data.guildIcon || defaultGuildIcon}
                            alt={data.guildName}
                            width={72}
                            height={72}
                            className="w-18 h-18 rounded-2xl object-cover bg-neutral-900"
                            unoptimized={!!data.guildIcon}
                        />
                    </div>

                    <h1 className="text-2xl font-bold text-white tracking-tight">{data.guildName}</h1>

                    <div className="flex items-center gap-2 flex-wrap justify-center">
                        <span
                            className={`inline-flex items-center gap-1.5 text-[10px] px-2.5 py-0.5 border rounded-full ${
                                track && player.isPlaying
                                    ? "text-emerald-400 bg-emerald-950/30 border-emerald-900/40"
                                    : "text-gray-400 bg-neutral-950 border-neutral-800"
                            }`}
                        >
                            <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                    track && player.isPlaying ? "bg-emerald-500 animate-pulse" : "bg-gray-600"
                                }`}
                            />
                            {track && player.isPlaying ? t.live : t.idle}
                        </span>
                        <span className="inline-flex items-center text-[10px] px-2.5 py-0.5 border border-neutral-800 bg-neutral-950/70 text-gray-500 rounded-full">
                            {t.readOnly}
                        </span>
                    </div>
                </div>

                {/* GRID UTAMA (SEPERTI DASHBOARD MUSIC) */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8 items-stretch w-full">
                    {/* KOLOM KIRI: AUDIO PLAYER & LIRIK */}
                    <div className="lg:col-span-2 flex flex-col gap-6">
                        {/* CURRENT TRACK CARD */}
                        <section className="p-5 md:p-6 bg-neutral-900/30 border border-neutral-900 rounded-2xl space-y-5 shadow-[0_0_40px_rgba(0,0,0,0.35)]">
                    {/* DJ & VOICE CHANNEL */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4 border-b border-neutral-900/70">
                        <div className="flex items-center gap-3 p-3 bg-neutral-950/60 border border-neutral-900 rounded-lg min-w-0">
                            <div className="p-2 bg-red-950/40 border border-red-900/40 text-red-400 rounded-md shrink-0">
                                <BsPersonWorkspace className={`w-4 h-4 ${player.isPlaying ? "animate-pulse" : ""}`} />
                            </div>
                            <div className="min-w-0 flex-1">
                                <span className="text-[9px] text-gray-500 uppercase tracking-widest block truncate">
                                    {t.djTitle}
                                </span>
                                <span className="text-[11px] text-gray-200 font-bold font-sans block truncate">
                                    {player.activeDj?.username || t.noDj}
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 p-3 bg-neutral-950/60 border border-neutral-900 rounded-lg min-w-0">
                            <div className="p-2 bg-purple-950/40 border border-purple-900/40 text-purple-400 rounded-md shrink-0">
                                <BsBroadcast className="w-4 h-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <span className="text-[9px] text-gray-500 uppercase tracking-widest block truncate">
                                    {t.voiceChannel}
                                </span>
                                <span className="text-[11px] text-gray-200 font-bold font-sans block truncate">
                                    {player.voiceChannel || t.noChannel}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* ARTWORK & TRACK INFO */}
                    {track ? (
                        <>
                            <div className="flex flex-col sm:flex-row gap-5 items-center text-center sm:text-left min-w-0 w-full">
                                {track.thumbnail ? (
                                    <img
                                        src={track.thumbnail}
                                        alt={track.title}
                                        className="w-28 h-28 md:w-32 md:h-32 rounded-xl object-cover border border-neutral-800 shadow-[0_0_24px_rgba(0,0,0,0.6)] shrink-0"
                                    />
                                ) : (
                                    <div className="w-28 h-28 md:w-32 md:h-32 rounded-xl bg-neutral-950 border border-neutral-800 flex items-center justify-center text-red-500/60 shrink-0">
                                        <BsMusicNoteBeamed className="w-10 h-10" />
                                    </div>
                                )}

                                <div className="flex-1 min-w-0 space-y-1.5 w-full">
                                    <div className="flex justify-center sm:justify-start items-center gap-2">
                                        <span className="text-[9px] text-red-400 font-bold tracking-widest bg-red-950/30 px-2 py-0.5 border border-red-900/40 rounded">
                                            {t.nowPlaying}
                                        </span>
                                        <span className="text-[9px] text-gray-400 font-mono uppercase">
                                            {player.isPlaying ? t.playing : t.paused}
                                        </span>
                                    </div>

                                    <h2
                                        className="text-base md:text-lg font-bold text-white tracking-wide font-sans pt-1 truncate w-full"
                                        title={track.title}
                                    >
                                        {track.title}
                                    </h2>
                                    <p className="text-xs text-gray-400 font-sans truncate w-full">
                                        {track.artist || "Unknown Artist"}
                                    </p>
                                    {track.requestedBy && (
                                        <p className="text-[10px] text-gray-500 pt-1 truncate w-full font-sans">
                                            {t.requestedBy}: <span className="text-gray-300">{track.requestedBy}</span>
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* PROGRESS BAR */}
                            <div className="space-y-1.5 pt-1">
                                <div className="flex justify-between text-[10px] text-gray-500 font-mono">
                                    <span>{formatTime(displayPosition)}</span>
                                    <span>{formatTime(track.duration)}</span>
                                </div>
                                <div className="w-full bg-neutral-950 rounded-full h-1.5 overflow-hidden border border-neutral-900">
                                    <div
                                        className="bg-red-600 h-full shadow-[0_0_8px_rgba(239,68,68,0.6)] transition-all duration-300 ease-linear"
                                        style={{ width: `${progressPercentage}%` }}
                                    />
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="py-12 flex flex-col items-center justify-center text-center gap-2">
                            <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-full text-gray-600 mb-1">
                                <BsMusicNoteBeamed className="w-5 h-5" />
                            </div>
                            <p className="text-sm font-sans font-medium text-gray-400">{t.idleTitle}</p>
                            <p className="text-[11px] font-sans text-gray-600 max-w-sm">{t.idleDesc}</p>
                        </div>
                    )}

                    {/* DECORATIVE STATUS CONTROLS (READ-ONLY / NON-CLICKABLE) */}
                    <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-neutral-900/70">
                        <div className="flex items-center gap-2 text-gray-500 select-none">
                            <BsVolumeUpFill className="w-4 h-4 shrink-0" />
                            <span className="text-[10px] font-mono">{player.volume}%</span>
                        </div>

                        <div
                            className="flex items-center gap-3 select-none"
                            aria-disabled="true"
                            role="status"
                        >
                            {/* Play / Pause decorative indicator */}
                            <div
                                title={player.isPlaying ? t.playing : t.paused}
                                className={`p-3 rounded-full border cursor-default shrink-0 transition-colors ${playIndicatorStyle}`}
                            >
                                {player.isPlaying ? (
                                    <BsPauseFill className="w-5 h-5" />
                                ) : (
                                    <BsPlayFill className="w-5 h-5" />
                                )}
                            </div>

                            {/* Loop decorative indicator */}
                            <div
                                title={t.loop[loopMode]}
                                className={`p-2.5 rounded-full border cursor-default shrink-0 transition-colors ${loopBadgeStyle}`}
                            >
                                {loopMode === "track" ? (
                                    <BsRepeat1 className="w-4 h-4" />
                                ) : (
                                    <BsRepeat className="w-4 h-4" />
                                )}
                            </div>
                        </div>

                        <div className="text-[10px] font-sans text-gray-500 min-w-[84px] sm:text-right select-none">
                            {t.loop[loopMode]}
                        </div>
                    </div>
                </section>

                {/* LYRICS (SPOTIFY-STYLE SYNCED) */}
                <LyricsPanel
                    track={track}
                    isPlaying={Boolean(player.isPlaying)}
                    updatedAt={player.updatedAt}
                    filter={player.filter}
                    playbackRate={playbackRate}
                    lang={lang}
                        />
                    </div>

                    {/* KOLOM KANAN: QUEUE LIST */}
                    <div className="w-full h-[450px] lg:h-0 lg:min-h-full flex flex-col">
                        <section className="p-5 md:p-6 bg-neutral-900/30 border border-neutral-900 rounded-2xl flex flex-col h-full min-h-0 space-y-4">
                    <div className="flex items-center justify-between gap-3 pb-3 border-b border-neutral-900/70">
                        <div className="flex items-center gap-2 text-xs font-bold text-white tracking-wider">
                            <BsMusicNoteList className="w-4 h-4 text-purple-400" />
                            {t.queueTitle}
                        </div>
                        <span className="text-[10px] px-2 py-0.5 bg-purple-950/30 border border-purple-900/40 text-purple-300 rounded-full font-sans">
                            {t.queueCount.replace("{count}", String(queue.length))}
                        </span>
                    </div>

                    {queue.length === 0 ? (
                        <div className="py-10 text-center text-gray-600 italic text-xs font-sans">
                            {t.emptyQueue}
                        </div>
                    ) : (
                        <>
                            <ul className="divide-y divide-neutral-900/60 flex-1 overflow-y-auto pr-1 custom-scrollbar-cyber">
                                {pageTracks.map((item, idx) => {
                                    const globalIdx = queueStart + idx;
                                    return (
                                        <li
                                            key={`${item.id || item.title}-${globalIdx}`}
                                            className="py-3 flex items-center gap-3 min-w-0 hover:bg-neutral-950/40 px-2 -mx-2 rounded-lg transition-colors"
                                        >
                                            <span className="text-[10px] text-gray-600 w-6 text-center shrink-0 font-mono">
                                                {String(globalIdx + 1).padStart(2, "0")}
                                            </span>

                                            {item.thumbnail ? (
                                                <img
                                                    src={item.thumbnail}
                                                    alt=""
                                                    className="w-10 h-10 rounded-md object-cover border border-neutral-800 shrink-0"
                                                />
                                            ) : (
                                                <div className="w-10 h-10 rounded-md bg-neutral-950 border border-neutral-800 flex items-center justify-center text-gray-600 shrink-0">
                                                    <BsMusicNoteBeamed className="w-4 h-4" />
                                                </div>
                                            )}

                                            <div className="min-w-0 flex-1 font-sans">
                                                <p className="text-xs font-medium text-gray-200 truncate" title={item.title}>
                                                    {item.title}
                                                </p>
                                                <p className="text-[10px] text-gray-500 truncate">
                                                    {item.artist || "Unknown Artist"}
                                                    {item.requestedBy ? ` • ${item.requestedBy}` : ""}
                                                </p>
                                            </div>

                                            <span className="text-[10px] text-gray-500 font-mono shrink-0">
                                                {formatTime(item.duration)}
                                            </span>
                                        </li>
                                    );
                                })}
                            </ul>

                            {totalQueuePages > 1 && (
                                <div className="flex items-center justify-between pt-3 border-t border-neutral-900/70 text-xs font-sans">
                                    <button
                                        type="button"
                                        onClick={() => setQueuePage((p) => Math.max(p - 1, 0))}
                                        disabled={queuePage <= 0}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-neutral-800 rounded-lg text-gray-300 hover:border-purple-500/40 hover:text-purple-300 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                                    >
                                        <BsChevronLeft className="w-3 h-3" /> {t.prev}
                                    </button>
                                    <span className="text-[11px] text-gray-500">
                                        {t.pageOf.replace("{page}", String(queuePage + 1)).replace("{total}", String(totalQueuePages))}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setQueuePage((p) => Math.min(p + 1, totalQueuePages - 1))}
                                        disabled={queuePage >= totalQueuePages - 1}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-neutral-800 rounded-lg text-gray-300 hover:border-purple-500/40 hover:text-purple-300 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                                    >
                                        {t.next} <BsChevronRight className="w-3 h-3" />
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                        </section>
                    </div>
                </div>

                <p className="text-center text-[10px] text-gray-700 font-sans pt-2">{t.poweredBy}</p>
            </main>
        </div>
    );
}
