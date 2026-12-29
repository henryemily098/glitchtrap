"use client";

import React, { useState, useRef } from "react";
import { BsSearch, BsPlusLg, BsChevronLeft, BsChevronRight } from "react-icons/bs";
import { Track } from "./Component";
import { searchMusic } from "./action";

interface SearchProps {
    serverId: string;
    onAddTrack: (track: Omit<Track, "id" | "requestedBy">) => void;
    lang: "en" | "id";
}

const content = {
    en: {
        title: "// SEARCH_AUDIO_DATABASE",
        placeholder: "Search for YouTube tracks, Soundcloud, urls...",
        searchBtn: "SEARCH",
        addToQueue: "Add to Queue",
        searching: "Searching...",
        empty: "No results. Try a different query.",
        failed: "Search failed, try again.",
        standby: "System standby. Enter query to scan neural frequencies."
    },
    id: {
        title: "// CARI_DATABASE_AUDIO",
        placeholder: "Cari lagu YouTube, Soundcloud, tautan...",
        searchBtn: "CARI",
        addToQueue: "Tambahkan ke Antrean",
        searching: "Mencari...",
        empty: "Tidak ada hasil. Coba kata kunci lain.",
        failed: "Pencarian gagal, coba lagi.",
        standby: "Sistem siaga. Masukkan kata kunci untuk memindai frekuensi."
    }
};

export default function MusicSearch({ serverId, onAddTrack, lang }: SearchProps) {
    const t = content[lang];
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<Track[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(false);
    const [searched, setSearched] = useState(false);
    
    const carouselRef = useRef<HTMLDivElement>(null);

    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        e.preventDefault();
        if (!e.target.value.length) {
            setResults([]);
            setSearched(false);
        }
        setQuery(e.target.value);
    };

    const handleSearchSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = query.trim();
        if (!trimmed || loading) return;

        setLoading(true);
        setError(false);
        setSearched(true);
        try {
            const tracks = await searchMusic(serverId, trimmed);
            setResults(tracks || []);
        } catch (err) {
            console.error("Pencarian musik gagal:", err);
            setError(true);
            setResults([]);
        } finally {
            setLoading(false);
        }
    };

    const scrollCarousel = (direction: "left" | "right") => {
        if (carouselRef.current) {
            const scrollAmount = direction === "left" ? -300 : 300;
            carouselRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
        }
    };

    return (
        <div className="p-4 md:p-6 bg-neutral-900/30 border border-neutral-900 rounded-xl space-y-4 md:space-y-5">
            <h3 className="text-xs font-bold text-red-400 tracking-wider">{t.title}</h3>
            
            {/* FORM PENCARIAN REPOSITORI - Dibuat flex-col pada layar ultra kecil */}
            <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2">
                <input 
                    type="text" 
                    value={query}
                    onChange={handleSearch}
                    placeholder={t.placeholder}
                    className="flex-1 px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-lg text-sm text-gray-300 focus:outline-none focus:border-red-500 transition-all font-sans"
                />
                <button 
                    type="submit"
                    disabled={loading}
                    className="px-4 py-2 sm:py-0 bg-neutral-950 border border-neutral-800 hover:border-red-500 hover:text-red-400 text-gray-300 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                >
                    <BsSearch className="w-3.5 h-3.5" /> {loading ? t.searching : t.searchBtn}
                </button>
            </form>

            {/* CONTAINER DENGAN TINGGI KONSISTEN */}
            <div className="h-[126px] w-full relative flex items-center justify-center pt-1">
                
                {/* 1. KONDISI SIAGA / BELUM MENCARI */}
                {!searched && !loading && (
                    <div className="text-gray-600 italic font-sans text-[11px] text-center tracking-wide px-4">
                        {t.standby}
                    </div>
                )}

                {/* 2. KONDISI SEDANG MENCARI */}
                {loading && (
                    <div className="text-red-400 font-mono text-[11px] text-center tracking-widest animate-pulse">
                        ⚠️ SCANNING_DATABASE_CORE...
                    </div>
                )}

                {/* 3. KONDISI HASIL TIDAK DITEMUKAN / ERROR */}
                {searched && !loading && results.length === 0 && (
                    <div className="text-gray-600 italic font-sans text-[11px] text-center px-4">
                        {error ? t.failed : t.empty}
                    </div>
                )}

                {/* 4. KONDISI HASIL SUDAH SIAP DAN MERENDER CAROUSEL */}
                {!loading && results.length > 0 && (
                    <div className="absolute inset-0 group/carousel w-full">
                        
                        {/* Tombol Navigasi Kiri */}
                        {/* Mobile: Selalu muncul jika di-scroll, Desktop: Opacity diatur via hover group */}
                        <button 
                            type="button"
                            onClick={() => scrollCarousel("left")}
                            className="absolute left-[-8px] md:left-[-12px] top-1/2 -translate-y-1/2 z-10 p-1.5 bg-neutral-950 border border-neutral-800 text-gray-400 hover:text-red-400 rounded-full shadow-lg transition-all opacity-100 md:opacity-0 md:group-hover/carousel:opacity-100 cursor-pointer active:scale-90"
                            aria-label="Scroll Left"
                        >
                            <BsChevronLeft className="w-3.5 h-3.5 md:w-4 md:h-4" />
                        </button>

                        {/* Carousel Wrapper - Dioptimalkan untuk native touch swipe */}
                        <div 
                            ref={carouselRef}
                            className="flex gap-4 overflow-x-auto no-scrollbar scroll-smooth w-full h-full snap-x snap-mandatory"
                            style={{ scrollbarWidth: "none" }}
                        >
                            {results.map((item) => (
                                <div 
                                    key={item.id} 
                                    className="flex-shrink-0 w-[260px] md:w-[280px] h-full snap-start flex flex-col justify-between p-3.5 bg-neutral-950/40 border border-neutral-900 rounded-lg hover:border-neutral-800 transition-all font-sans min-w-0"
                                >
                                    <div className="flex gap-3 min-w-0">
                                        <img src={item.thumbnail} alt={item.title} className="w-12 h-12 rounded object-cover border border-neutral-800 flex-shrink-0" />
                                        <div className="text-left leading-tight min-w-0 flex-1">
                                            <h4 className="text-xs font-bold text-gray-200 truncate" title={item.title}>
                                                {item.title}
                                            </h4>
                                            <span className="text-[10px] text-gray-500 block mt-1 truncate">
                                                {item.artist}
                                            </span>
                                        </div>
                                    </div>

                                    <button 
                                        type="button"
                                        onClick={() => onAddTrack(item)}
                                        className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 bg-red-950/20 border border-red-900/40 hover:bg-red-600 hover:text-white text-[10px] text-red-400 rounded-md transition-all font-mono font-bold cursor-pointer active:scale-95 mt-2"
                                    >
                                        <BsPlusLg className="w-2.5 h-2.5" /> {t.addToQueue}
                                    </button>
                                </div>
                            ))}
                        </div>

                        {/* Tombol Navigasi Kanan */}
                        <button 
                            type="button"
                            onClick={() => scrollCarousel("right")}
                            className="absolute right-[-8px] md:right-[-12px] top-1/2 -translate-y-1/2 z-10 p-1.5 bg-neutral-950 border border-neutral-800 text-gray-400 hover:text-red-400 rounded-full shadow-lg transition-all opacity-100 md:opacity-0 md:group-hover/carousel:opacity-100 cursor-pointer active:scale-90"
                            aria-label="Scroll Right"
                        >
                            <BsChevronRight className="w-3.5 h-3.5 md:w-4 md:h-4" />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}