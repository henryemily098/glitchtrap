"use client";

import { memo, useState, useEffect } from "react";
import { BsX, BsGripVertical, BsPlayFill, BsChevronLeft, BsChevronRight } from "react-icons/bs";
import { Track } from "./Component";

interface QueueProps {
    queue: Track[];
    onRemoveTrack: (trackId: string) => void;
    onSkipTo?: (index: number, track: Track) => void;
    onReorder?: (fromIndex: number, toIndex: number) => void;
    lang: "en" | "id";
}

const PAGE_SIZE = 10;

function formatDuration(ms: number) {
    if (!ms) return "0:00";
    const seconds = Math.floor((ms / 1000) % 60);
    const minutes = Math.floor(ms / 1000 / 60);
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
}

const content = {
    en: {
        title: "// PLAYBACK_SEQUENCE_MATRIX",
        empty: "No tracks scheduled in the local stream pipeline.",
        remove: "REMOVE",
        skipTo: "Click to play this track",
        pageOf: "Page {page} / {total}",
        prev: "Prev",
        next: "Next"
    },
    id: {
        title: "// MATRIKS_URUTAN_PUTAR",
        empty: "Tidak ada antrean lagu yang dijadwalkan saat ini.",
        remove: "HAPUS",
        skipTo: "Klik untuk memutar lagu ini",
        pageOf: "Hal {page} / {total}",
        prev: "Prev",
        next: "Next"
    }
};

function MusicQueue({ queue, onRemoveTrack, onSkipTo, onReorder, lang }: QueueProps) {
    const t = content[lang];

    const [localQueue, setLocalQueue] = useState<Track[]>([]);
    const [page, setPage] = useState(0);
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
    const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

    useEffect(() => {
        setLocalQueue(queue);
    }, [queue]);

    const totalPages = Math.max(1, Math.ceil(localQueue.length / PAGE_SIZE));
    useEffect(() => {
        if (page > totalPages - 1) setPage(totalPages - 1);
    }, [page, totalPages]);

    const startIndex = page * PAGE_SIZE;
    const pageTracks = localQueue.slice(startIndex, startIndex + PAGE_SIZE);

    const handleDragStart = (e: React.DragEvent<HTMLDivElement>, globalIndex: number) => {
        setDraggedIndex(globalIndex);
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", globalIndex.toString());
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>, globalIndex: number) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        if (dragOverIndex !== globalIndex) {
            setDragOverIndex(globalIndex);
        }
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>, dropIndex: number) => {
        e.preventDefault();
        if (draggedIndex === null || draggedIndex === dropIndex) {
            setDraggedIndex(null);
            setDragOverIndex(null);
            return;
        }

        const updatedList = [...localQueue];
        const [draggedItem] = updatedList.splice(draggedIndex, 1);
        updatedList.splice(dropIndex, 0, draggedItem);

        setLocalQueue(updatedList);
        onReorder && onReorder(draggedIndex, dropIndex);
        setDraggedIndex(null);
        setDragOverIndex(null);
    };

    const handleDragEnd = () => {
        setDraggedIndex(null);
        setDragOverIndex(null);
    };

    return (
        <div className="p-4 md:p-6 bg-neutral-900/30 border border-neutral-900 rounded-xl flex flex-col h-full overflow-hidden w-full">
            {/* Header */}
            <div className="flex items-center justify-between mb-4 shrink-0 gap-2">
                <h3 className="text-xs font-bold text-red-400 tracking-wider truncate">{t.title}</h3>
                {localQueue.length > 0 && (
                    <span className="text-[10px] font-mono text-gray-500 shrink-0">{localQueue.length}</span>
                )}
            </div>

            {/* List Antrean */}
            <div
                className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-2"
                style={{
                    scrollbarWidth: 'thin',
                    scrollbarColor: 'rgba(239, 68, 68, 0.3) transparent',
                    WebkitOverflowScrolling: 'touch',
                }}
            >
                <style jsx>{`
                    div::-webkit-scrollbar {
                        width: 6px !important;
                        height: 6px !important;
                    }
                    div::-webkit-scrollbar-track {
                        background: rgba(10, 10, 10, 0.4) !important;
                        border-radius: 6px !important;
                    }
                    div::-webkit-scrollbar-thumb {
                        background: rgba(239, 68, 68, 0.25) !important;
                        border: 1px solid rgba(38, 38, 38, 1) !important;
                        border-radius: 6px !important;
                    }
                    div::-webkit-scrollbar-thumb:hover {
                        background: rgba(239, 68, 68, 0.6) !important;
                    }
                `}</style>

                {pageTracks.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-center py-20 text-gray-600 italic font-sans text-[11px]">
                        {t.empty}
                    </div>
                ) : (
                    pageTracks.map((track, localIdx) => {
                        const globalIndex = startIndex + localIdx;
                        const isDragging = draggedIndex === globalIndex;
                        const isDragOver = dragOverIndex === globalIndex;

                        return (
                            <div
                                key={`${track.id}-${globalIndex}`}
                                draggable
                                onDragStart={(e) => handleDragStart(e, globalIndex)}
                                onDragOver={(e) => handleDragOver(e, globalIndex)}
                                onDrop={(e) => handleDrop(e, globalIndex)}
                                onDragEnd={handleDragEnd}
                                className={`flex items-center justify-between p-2 md:p-2.5 bg-neutral-950/40 border rounded-lg transition-all font-sans relative group gap-2 min-w-0 ${
                                    isDragging ? "opacity-30 border-dashed border-red-500 scale-95" : "border-neutral-900/80 hover:border-neutral-800"
                                } ${
                                    isDragOver && !isDragging ? "border-red-500 bg-red-950/20" : ""
                                }`}
                            >
                                {/* Drag Handle */}
                                <div
                                    className="p-1 cursor-grab active:cursor-grabbing text-gray-600 hover:text-gray-300 transition-colors shrink-0"
                                    title="Drag to reorder"
                                >
                                    <BsGripVertical className="w-4 h-4" />
                                </div>

                                {/* Area Informasi Lagu (Klik untuk Skip To) */}
                                <div
                                    onClick={() => onSkipTo && onSkipTo(globalIndex, track)}
                                    title={t.skipTo}
                                    className="flex items-center gap-2 md:gap-2.5 min-w-0 flex-1 cursor-pointer p-1 rounded-md hover:bg-neutral-800/40 transition-colors group/item"
                                >
                                    <span className="text-[10px] text-red-500 font-bold font-mono shrink-0">
                                        {String(globalIndex + 1).padStart(2, '0')}
                                    </span>

                                    <div className="relative w-8 h-8 rounded overflow-hidden shrink-0 border border-neutral-800">
                                        <img
                                            src={track.thumbnail}
                                            alt={track.title}
                                            className="w-full h-full object-cover pointer-events-none"
                                        />
                                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover/item:opacity-100 transition-opacity">
                                            <BsPlayFill className="w-5 h-5 text-red-500" />
                                        </div>
                                    </div>

                                    <div className="text-left leading-tight min-w-0 flex-1 select-none">
                                        <h4 className="text-xs font-bold text-gray-200 group-hover/item:text-red-400 transition-colors truncate pr-1" title={track.title}>
                                            {track.title}
                                        </h4>
                                        <span className="text-[9px] text-gray-500 block mt-0.5 truncate">
                                            {formatDuration(track.duration)}
                                        </span>
                                    </div>
                                </div>

                                {/* Tombol Aksi Hapus */}
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onRemoveTrack(track.id);
                                    }}
                                    className="opacity-100 md:opacity-0 md:group-hover:opacity-100 p-1.5 md:p-1 border border-red-900/40 bg-red-950/10 hover:bg-red-600 hover:text-white text-red-400/90 rounded transition-all cursor-pointer shrink-0 active:scale-95"
                                    aria-label={t.remove}
                                >
                                    <BsX className="w-4 h-4 md:w-3.5 md:h-3.5" />
                                </button>
                            </div>
                        );
                    })
                )}
            </div>

            {/* Pagination (10 per halaman) */}
            {totalPages > 1 && (
                <div className="flex items-center justify-between pt-3 mt-3 border-t border-neutral-900 shrink-0 text-[10px] font-mono">
                    <button
                        type="button"
                        onClick={() => setPage((p) => Math.max(p - 1, 0))}
                        disabled={page <= 0}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-800 bg-neutral-950 text-gray-300 hover:border-red-500/40 hover:text-red-300 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                        <BsChevronLeft className="w-2.5 h-2.5" /> {t.prev}
                    </button>
                    <span className="text-gray-500">
                        {t.pageOf.replace("{page}", String(page + 1)).replace("{total}", String(totalPages))}
                    </span>
                    <button
                        type="button"
                        onClick={() => setPage((p) => Math.min(p + 1, totalPages - 1))}
                        disabled={page >= totalPages - 1}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-800 bg-neutral-950 text-gray-300 hover:border-red-500/40 hover:text-red-300 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                        {t.next} <BsChevronRight className="w-2.5 h-2.5" />
                    </button>
                </div>
            )}
        </div>
    );
}

export default memo(MusicQueue);
