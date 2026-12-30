"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BsMusicNoteList, BsTextParagraph } from "react-icons/bs";

interface LyricsLine {
    timeMs: number;
    text: string;
}

interface LyricsPanelProps {
    track: {
        id?: string;
        title: string;
        artist?: string;
        duration?: number;
        position?: number;
    } | null;
    isPlaying: boolean;
    updatedAt?: number;
    filter?: string;
    playbackRate?: number;
    lang: "en" | "id";
    compact?: boolean;
}

interface LyricsPayload {
    found: boolean;
    syncedLyrics: string | null;
    plainLyrics: string | null;
    trackName?: string;
    artistName?: string;
}

const copy = {
    en: {
        title: "LYRICS",
        synced: "SYNCED",
        plain: "PLAIN",
        loading: "Looking up lyrics...",
        idle: "Play a song to view its lyrics here.",
        notFoundTitle: "No lyrics available",
        notFoundDesc: "Hmm, we don't know the lyrics for this song."
    },
    id: {
        title: "LIRIK",
        synced: "TERSINKRON",
        plain: "TEKS",
        loading: "Mencari lirik lagu...",
        idle: "Putar sebuah lagu untuk melihat liriknya di sini.",
        notFoundTitle: "Tidak ada lirik",
        notFoundDesc: "Hmm, kami belum punya lirik untuk lagu ini."
    }
};

function parseLrc(lrc: string): LyricsLine[] {
    const lines: LyricsLine[] = [];
    const regex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.*)/;

    for (const rawLine of lrc.split(/\r?\n/)) {
        const match = rawLine.match(regex);
        if (!match) continue;
        const minutes = Number(match[1]);
        const seconds = Number(match[2]);
        const fracRaw = match[3] || "0";
        const ms = Number(fracRaw.padEnd(3, "0").slice(0, 3));
        const text = match[4].trim();
        lines.push({
            timeMs: minutes * 60_000 + seconds * 1_000 + ms,
            text: text || "♪"
        });
    }

    lines.sort((a, b) => a.timeMs - b.timeMs);
    return lines;
}

export default function LyricsPanel({ track, isPlaying, updatedAt, filter, playbackRate, lang, compact = false }: LyricsPanelProps) {
    const t = copy[lang];
    const [loading, setLoading] = useState(false);
    const [lyrics, setLyrics] = useState<LyricsPayload | null>(null);
    const [positionMs, setPositionMs] = useState(track?.position || 0);

    const containerRef = useRef<HTMLDivElement>(null);
    const activeLineRef = useRef<HTMLParagraphElement>(null);
    const userScrollingRef = useRef(false);
    const scrollPauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Fetch lirik tiap kali lagu berganti
    useEffect(() => {
        if (!track?.title) {
            setLyrics(null);
            setLoading(false);
            return;
        }

        const controller = new AbortController();
        setLoading(true);
        setLyrics(null);

        const params = new URLSearchParams({
            title: track.title,
            artist: track.artist || "",
            duration: String(track.duration || 0)
        });

        fetch(`/api/lyrics?${params.toString()}`, { signal: controller.signal })
            .then((res) => (res.ok ? res.json() : { found: false, syncedLyrics: null, plainLyrics: null }))
            .then((data: LyricsPayload) => {
                setLyrics(data);
            })
            .catch((err) => {
                if (err?.name !== "AbortError") {
                    setLyrics({ found: false, syncedLyrics: null, plainLyrics: null });
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });

        return () => controller.abort();
    }, [track?.id, track?.title, track?.artist, track?.duration]);

    const effectiveRate =
        playbackRate ??
        (filter === "nightcore" ? 1.2 : filter === "vaporwave" ? 0.85 : 1);

    // Interpolasi waktu lokal mulus untuk highlight lirik (update tiap 200ms)
    useEffect(() => {
        if (!track) {
            setPositionMs(0);
            return;
        }

        const baseline = track.position || 0;
        if (!isPlaying) {
            setPositionMs(baseline);
            return;
        }

        const startedAt = updatedAt || Date.now();
        const maxDur = track.duration || Infinity;
        const update = () => {
            const elapsed = Math.max(0, Date.now() - startedAt) * effectiveRate;
            setPositionMs(Math.min(baseline + elapsed, maxDur));
        };

        update();
        const interval = setInterval(update, 200);

        return () => clearInterval(interval);
    }, [track?.id, track?.position, track?.duration, updatedAt, isPlaying, effectiveRate]);

    const parsedLines = useMemo(() => {
        if (!lyrics?.syncedLyrics) return [];
        return parseLrc(lyrics.syncedLyrics);
    }, [lyrics?.syncedLyrics]);

    const activeIndex = useMemo(() => {
        if (parsedLines.length === 0) return -1;
        let idx = -1;
        for (let i = 0; i < parsedLines.length; i++) {
            if (positionMs + 200 >= parsedLines[i].timeMs) {
                idx = i;
            } else {
                break;
            }
        }
        return idx;
    }, [parsedLines, positionMs]);

    // Auto-scroll lembut seperti Spotify ke baris lirik aktif
    useEffect(() => {
        if (activeIndex < 0 || userScrollingRef.current) return;
        const container = containerRef.current;
        const activeEl = activeLineRef.current;
        if (!container || !activeEl) return;

        const targetScrollTop =
            activeEl.offsetTop - container.clientHeight / 2 + activeEl.clientHeight / 2;
        container.scrollTo({
            top: Math.max(0, targetScrollTop),
            behavior: "smooth"
        });
    }, [activeIndex]);

    const handleUserScroll = () => {
        userScrollingRef.current = true;
        if (scrollPauseTimerRef.current) clearTimeout(scrollPauseTimerRef.current);
        scrollPauseTimerRef.current = setTimeout(() => {
            userScrollingRef.current = false;
        }, 4000);
    };

    const heightClass = compact ? "h-64" : "h-80";

    return (
        <div className="p-4 md:p-5 bg-neutral-900/30 border border-neutral-900 rounded-xl space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-neutral-900/70">
                <div className="inline-flex items-center gap-2 text-[10px] font-mono font-bold tracking-widest text-gray-300">
                    <BsMusicNoteList className="w-3.5 h-3.5 text-red-400" />
                    {t.title}
                </div>
                {lyrics?.found && (
                    <span
                        className={`inline-flex items-center gap-1 text-[9px] font-mono px-2 py-0.5 rounded border ${
                            parsedLines.length > 0
                                ? "bg-emerald-950/40 border-emerald-800/50 text-emerald-300"
                                : "bg-neutral-950 border-neutral-800 text-gray-400"
                        }`}
                    >
                        {parsedLines.length > 0 ? t.synced : t.plain}
                    </span>
                )}
            </div>

            {!track ? (
                <div className="py-10 text-center text-xs text-gray-500 font-sans italic">
                    {t.idle}
                </div>
            ) : loading ? (
                <div className="py-10 text-center text-xs text-gray-400 font-sans animate-pulse">
                    {t.loading}
                </div>
            ) : !lyrics?.found ? (
                <div className="py-10 flex flex-col items-center justify-center text-center gap-1.5 font-sans">
                    <BsTextParagraph className="w-6 h-6 text-gray-600 mb-1" />
                    <p className="text-sm font-semibold text-gray-300">{t.notFoundTitle}</p>
                    <p className="text-xs text-gray-500">{t.notFoundDesc}</p>
                </div>
            ) : parsedLines.length > 0 ? (
                <div
                    ref={containerRef}
                    onWheel={handleUserScroll}
                    onTouchMove={handleUserScroll}
                    className={`${heightClass} overflow-y-auto px-2 py-12 space-y-3 scroll-smooth relative [mask-image:linear-gradient(to_bottom,transparent,black_15%,black_85%,transparent)]`}
                >
                    {parsedLines.map((line, idx) => {
                        const isActive = idx === activeIndex;
                        const isPast = activeIndex >= 0 && idx < activeIndex;
                        return (
                            <p
                                key={`${idx}-${line.timeMs}`}
                                ref={isActive ? activeLineRef : undefined}
                                className={`font-sans transition-all duration-300 leading-snug ${
                                    isActive
                                        ? "text-white text-base md:text-lg font-bold scale-[1.01] origin-left drop-shadow-[0_0_12px_rgba(239,68,68,0.45)]"
                                        : isPast
                                        ? "text-gray-400 text-sm md:text-base font-medium"
                                        : "text-gray-600 text-sm md:text-base font-medium"
                                }`}
                            >
                                {line.text}
                            </p>
                        );
                    })}
                </div>
            ) : (
                <div className={`${heightClass} overflow-y-auto px-2 py-2 space-y-2 font-sans text-sm text-gray-300 whitespace-pre-line leading-relaxed`}>
                    {lyrics.plainLyrics}
                </div>
            )}
        </div>
    );
}
