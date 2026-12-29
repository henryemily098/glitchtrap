"use client";

import { memo, useState, useEffect } from "react";
import { BsX, BsGripVertical, BsPlayFill } from "react-icons/bs";
import { Track } from "./Component";

interface QueueProps {
    queue: Track[];
    onRemoveTrack: (trackId: string) => void;
    onSkipTo?: (index: number, track: Track) => void; // Prop baru untuk fitur skip-to
    onReorder?: (fromIndex: number, toIndex: number) => void; // Prop baru - sinkronkan drag-and-drop ke backend/Discord
    lang: "en" | "id";
}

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
    },
    id: {
        title: "// MATRIKS_URUTAN_PUTAR",
        empty: "Tidak ada antrean lagu yang dijadwalkan saat ini.",
        remove: "HAPUS",
        skipTo: "Klik untuk memutar lagu ini",
    }
};

function MusicQueue({ queue, onRemoveTrack, onSkipTo, onReorder, lang }: QueueProps) {
    const t = content[lang];

    // State lokal khusus client untuk menyimpan urutan tampilan antrean
    const [localQueue, setLocalQueue] = useState<Track[]>([]);
    
    // State pendukung animasi & visual indicator drag-and-drop
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
    const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

    // Sinkronisasi state lokal jika ada update queue dari WebSocket / props backend
    useEffect(() => {
        setLocalQueue(queue.slice(0, 20));
    }, [queue]);

    // Handler Drag and Drop
    const handleDragStart = (e: React.DragEvent<HTMLDivElement>, index: number) => {
        setDraggedIndex(index);
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", index.toString());
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>, index: number) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        if (dragOverIndex !== index) {
            setDragOverIndex(index);
        }
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>, dropIndex: number) => {
        e.preventDefault();
        if (draggedIndex === null || draggedIndex === dropIndex) {
            setDraggedIndex(null);
            setDragOverIndex(null);
            return;
        }

        // Susun ulang urutan lagu secara optimistic di client (biar kerasa instan),
        // SEKALIGUS kirim ke backend supaya urutan asli di player Discord (Lavalink)
        // ikut disinkronkan - sebelumnya cuma bagian client-nya doang yang jalan.
        // localQueue selalu prefix (queue.slice(0, 20)) dari index 0, jadi index di
        // sini match 1:1 sama index asli di player.queue.tracks sisi bot - aman
        // dikirim apa adanya tanpa perlu offset correction.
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
            <h3 className="text-xs font-bold text-red-400 tracking-wider mb-4 shrink-0">{t.title}</h3>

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

                {localQueue.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-center py-20 text-gray-600 italic font-sans text-[11px]">
                        {t.empty}
                    </div>
                ) : (
                    localQueue.map((track, index) => {
                        const isDragging = draggedIndex === index;
                        const isDragOver = dragOverIndex === index;

                        return (
                            <div 
                                key={track.id} 
                                draggable
                                onDragStart={(e) => handleDragStart(e, index)}
                                onDragOver={(e) => handleDragOver(e, index)}
                                onDrop={(e) => handleDrop(e, index)}
                                onDragEnd={handleDragEnd}
                                className={`flex items-center justify-between p-2 md:p-2.5 bg-neutral-950/40 border rounded-lg transition-all font-sans relative group gap-2 min-w-0 ${
                                    isDragging ? "opacity-30 border-dashed border-red-500 scale-95" : "border-neutral-900/80 hover:border-neutral-800"
                                } ${
                                    isDragOver && !isDragging ? "border-red-500 bg-red-950/20" : ""
                                }`}
                            >
                                {/* Drag Handle (Grip Icon khusus Drag) */}
                                <div 
                                    className="p-1 cursor-grab active:cursor-grabbing text-gray-600 hover:text-gray-300 transition-colors shrink-0"
                                    title="Drag to reorder"
                                >
                                    <BsGripVertical className="w-4 h-4" />
                                </div>

                                {/* Area Informasi Lagu (Klik untuk Skip To) */}
                                <div 
                                    onClick={() => onSkipTo && onSkipTo(index, track)}
                                    title={t.skipTo}
                                    className="flex items-center gap-2 md:gap-2.5 min-w-0 flex-1 cursor-pointer p-1 rounded-md hover:bg-neutral-800/40 transition-colors group/item"
                                >
                                    <span className="text-[10px] text-red-500 font-bold font-mono shrink-0">
                                        {String(index + 1).padStart(2, '0')}
                                    </span>
                                    
                                    <div className="relative w-8 h-8 rounded overflow-hidden shrink-0 border border-neutral-800">
                                        <img 
                                            src={track.thumbnail} 
                                            alt={track.title} 
                                            className="w-full h-full object-cover pointer-events-none" 
                                        />
                                        {/* Overlay Icon Play saat Hover */}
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
                                        e.stopPropagation(); // Mencegah trigger fungsi skip-to saat tombol hapus diklik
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
        </div>
    );
}

export default memo(MusicQueue);