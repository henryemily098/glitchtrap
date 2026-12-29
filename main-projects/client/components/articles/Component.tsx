"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { 
    BsSearch, 
    BsMegaphone, 
    BsTag, 
    BsClock, 
    BsArrowRight, 
    BsCalendarEvent,
    BsSliders
} from "react-icons/bs";
import { IoSparkles } from "react-icons/io5";
import { Article, LocalizedText } from "@/data/dummy_articles";

interface ArticlesProps {
    user: any;
    initialLang: "en" | "id";
    initialArticles: Article[];
}

const TRANSLATIONS = {
    en: {
        headerBadge: "// GLITCHTRAP_UPDATES",
        headerTitle: "Articles & Patch Notes",
        headerDesc: "Get the latest updates on new feature releases, server maintenance, community events, and bot user guides.",
        searchPlaceholder: "Search articles, patch notes, or tags...",
        categories: {
            all: "All",
            update: "Updates",
            announcement: "Announcements",
            event: "Events",
            guide: "Guides"
        },
        readArticle: "Read Article",
        detail: "Details",
        notFoundTitle: "No Articles Found",
        notFoundDesc: "Try adjusting your search terms or change the category filter to find other articles.",
        badges: {
            update: "PATCH UPDATE",
            announcement: "ANNOUNCEMENT",
            event: "EVENT",
            guide: "GUIDE"
        }
    },
    id: {
        headerBadge: "// GLITCHTRAP_UPDATES",
        headerTitle: "Artikel & Catatan Pembaruan",
        headerDesc: "Dapatkan informasi terbaru seputar rilis fitur baru, pemeliharaan server, event komunitas, dan panduan penggunaan bot.",
        searchPlaceholder: "Cari artikel, pembaruan, atau tag...",
        categories: {
            all: "Semua",
            update: "Updates",
            announcement: "Pengumuman",
            event: "Events",
            guide: "Guides"
        },
        readArticle: "Baca Artikel",
        detail: "Detail",
        notFoundTitle: "Tidak Ada Artikel Ditemukan",
        notFoundDesc: "Coba sesuaikan kata kunci pencarian atau ganti filter kategori untuk menemukan artikel lainnya.",
        badges: {
            update: "PATCH UPDATE",
            announcement: "PENGUMUMAN",
            event: "EVENT",
            guide: "PANDUAN"
        }
    }
};

export default function ArticlesPage({ user, initialLang, initialArticles }: ArticlesProps) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState<string>("all");

    const t = TRANSLATIONS[lang];

    const onLanguageChange = (selectedLang: "en" | "id") => {
        setLang(selectedLang);
        document.cookie = `NEXT_LOCALE=${selectedLang}; path=/; max-age=31536000; SameSite=Lax`;
    };

    const getText = (textObj: LocalizedText): string => {
        if (lang === "id" && textObj.id) {
            return textObj.id;
        }
        return textObj.en;
    };

    const filteredArticles = initialArticles.filter((art) => {
        const titleText = getText(art.title).toLowerCase();
        const summaryText = getText(art.summary).toLowerCase();
        const query = searchQuery.toLowerCase();

        const matchesCategory = selectedCategory === "all" || art.category === selectedCategory;
        const matchesSearch = titleText.includes(query) ||
                              summaryText.includes(query) ||
                              art.tags.some(tag => tag.toLowerCase().includes(query));

        return matchesCategory && matchesSearch;
    });

    const featuredArticle = initialArticles.find(a => a.featured) || initialArticles[0];

    const getCategoryBadge = (category: Article["category"]) => {
        switch (category) {
            case "update":
                return <span className="bg-purple-950/80 border border-purple-500/50 text-purple-300 px-2.5 py-0.5 rounded-full text-[10px] font-mono flex items-center gap-1"><IoSparkles /> {t.badges.update}</span>;
            case "announcement":
                return <span className="bg-red-950/80 border border-red-500/50 text-red-300 px-2.5 py-0.5 rounded-full text-[10px] font-mono flex items-center gap-1"><BsMegaphone /> {t.badges.announcement}</span>;
            case "event":
                return <span className="bg-amber-950/80 border border-amber-500/50 text-amber-300 px-2.5 py-0.5 rounded-full text-[10px] font-mono flex items-center gap-1"><BsCalendarEvent /> {t.badges.event}</span>;
            case "guide":
                return <span className="bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 px-2.5 py-0.5 rounded-full text-[10px] font-mono flex items-center gap-1"><BsTag /> {t.badges.guide}</span>;
        }
    };

    return (
        <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-purple-500 selection:text-black overflow-x-hidden flex flex-col justify-between">
            <Navbar user={user} currentLang={lang} changeLang={onLanguageChange} />

            <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-24 space-y-8 flex-1 text-xs text-gray-300">
                {/* HEADER SECTION */}
                <div className="bg-[#0c0a0f] border border-neutral-800 p-6 md:p-8 rounded-2xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
                    
                    <div className="relative z-10 max-w-2xl space-y-3">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/50 border border-purple-500/30 text-purple-400 text-[11px] font-mono">
                            <BsMegaphone className="text-purple-400" />
                            <span>{t.headerBadge}</span>
                        </div>
                        <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                            {t.headerTitle}
                        </h1>
                        <p className="text-gray-400 leading-relaxed text-xs md:text-sm">
                            {t.headerDesc}
                        </p>
                    </div>
                </div>

                {/* FEATURED ARTICLE (HERO) */}
                {featuredArticle && selectedCategory === "all" && !searchQuery && (
                    <div className="group relative bg-[#0c0a0f] border border-neutral-800 rounded-2xl overflow-hidden hover:border-purple-500/50 transition-all duration-300 shadow-xl grid grid-cols-1 lg:grid-cols-12">
                        <div className="lg:col-span-7 relative min-h-[240px] lg:min-h-[360px] overflow-hidden">
                            <img 
                                src={featuredArticle.bannerImage} 
                                alt={getText(featuredArticle.title)}
                                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#0c0a0f] via-[#0c0a0f]/40 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[#0c0a0f]" />
                        </div>

                        <div className="lg:col-span-5 p-6 md:p-8 flex flex-col justify-between space-y-4">
                            <div className="space-y-3">
                                <div className="flex items-center gap-2 flex-wrap">
                                    {getCategoryBadge(featuredArticle.category)}
                                    {featuredArticle.versionBadge && (
                                        <span className="bg-neutral-900 border border-neutral-700 text-gray-300 px-2 py-0.5 rounded text-[10px] font-mono">
                                            {featuredArticle.versionBadge}
                                        </span>
                                    )}
                                </div>

                                <Link href={`/articles/${featuredArticle.id}`}>
                                    <h2 className="text-xl font-bold text-white group-hover:text-purple-400 transition-colors leading-snug cursor-pointer">
                                        {getText(featuredArticle.title)}
                                    </h2>
                                </Link>

                                <p className="text-gray-400 line-clamp-3 leading-relaxed">
                                    {getText(featuredArticle.summary)}
                                </p>
                            </div>

                            <div className="pt-4 border-t border-neutral-800/80 flex items-center justify-between">
                                <div className="flex items-center gap-2.5">
                                    <img src={featuredArticle.author.avatar} alt="" className="w-7 h-7 rounded-full bg-neutral-900 border border-neutral-700" />
                                    <div>
                                        <span className="text-white font-medium block text-[11px]">{featuredArticle.author.name}</span>
                                        <span className="text-[10px] text-gray-500 font-mono">{featuredArticle.publishedAt}</span>
                                    </div>
                                </div>

                                <Link 
                                    href={`/articles/${featuredArticle.id}`}
                                    className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg font-semibold flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-purple-600/20"
                                >
                                    {t.readArticle} <BsArrowRight />
                                </Link>
                            </div>
                        </div>
                    </div>
                )}

                {/* CONTROLS */}
                <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-[#0c0a0f] border border-neutral-800 p-4 rounded-xl">
                    <div className="relative flex-1">
                        <BsSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                        <input 
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder={t.searchPlaceholder}
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg pl-9 pr-4 py-2 text-white focus:outline-none focus:border-purple-500 transition-all placeholder:text-gray-600 text-xs"
                        />
                    </div>

                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
                        {[
                            { id: "all", label: t.categories.all },
                            { id: "update", label: t.categories.update },
                            { id: "announcement", label: t.categories.announcement },
                            { id: "event", label: t.categories.event },
                            { id: "guide", label: t.categories.guide },
                        ].map((cat) => (
                            <button
                                key={cat.id}
                                onClick={() => setSelectedCategory(cat.id)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                                    selectedCategory === cat.id
                                        ? "bg-purple-600 text-white shadow-md shadow-purple-600/20"
                                        : "bg-neutral-900 border border-neutral-800 text-gray-400 hover:border-neutral-700 hover:text-white"
                                }`}
                            >
                                {cat.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* ARTICLES GRID */}
                {filteredArticles.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {filteredArticles.map((art) => (
                            <article 
                                key={art.id}
                                className="bg-[#0c0a0f] border border-neutral-800 rounded-xl overflow-hidden hover:border-purple-500/50 transition-all duration-300 flex flex-col justify-between group"
                            >
                                <div>
                                    <Link href={`/articles/${art.id}`} className="block relative h-40 overflow-hidden bg-neutral-900">
                                        <img 
                                            src={art.bannerImage} 
                                            alt={getText(art.title)} 
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                        />
                                        <div className="absolute top-3 left-3">
                                            {getCategoryBadge(art.category)}
                                        </div>
                                        {art.versionBadge && (
                                            <div className="absolute top-3 right-3 bg-neutral-950/80 backdrop-blur border border-neutral-700 text-gray-300 px-2 py-0.5 rounded text-[10px] font-mono">
                                                {art.versionBadge}
                                            </div>
                                        )}
                                    </Link>

                                    <div className="p-4 space-y-2.5">
                                        <div className="flex items-center gap-2 text-[10px] text-gray-500 font-mono">
                                            <span className="flex items-center gap-1"><BsClock /> {getText(art.readTime)}</span>
                                            <span>•</span>
                                            <span>{art.publishedAt}</span>
                                        </div>

                                        <Link href={`/articles/${art.id}`}>
                                            <h3 className="text-sm font-bold text-white group-hover:text-purple-400 transition-colors cursor-pointer line-clamp-2 leading-snug">
                                                {getText(art.title)}
                                            </h3>
                                        </Link>

                                        <p className="text-gray-400 text-xs line-clamp-2 leading-relaxed">
                                            {getText(art.summary)}
                                        </p>
                                    </div>
                                </div>

                                <div className="p-4 pt-0 space-y-3">
                                    <div className="flex flex-wrap gap-1">
                                        {art.tags.map((tag, idx) => (
                                            <span key={idx} className="bg-neutral-900 border border-neutral-800 text-gray-500 px-1.5 py-0.5 rounded text-[9px] font-mono">
                                                #{tag}
                                            </span>
                                        ))}
                                    </div>

                                    <div className="pt-3 border-t border-neutral-800/60 flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <img src={art.author.avatar} alt="" className="w-5 h-5 rounded-full bg-neutral-900" />
                                            <span className="text-gray-400 text-[11px]">{art.author.name}</span>
                                        </div>

                                        <Link 
                                            href={`/articles/${art.id}`}
                                            className="text-purple-400 hover:text-purple-300 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                                        >
                                            {t.detail} <BsArrowRight className="w-3 h-3" />
                                        </Link>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                ) : (
                    <div className="bg-[#0c0a0f] border border-neutral-800 rounded-xl p-12 text-center space-y-3">
                        <BsSliders className="w-8 h-8 text-neutral-600 mx-auto" />
                        <h3 className="text-white font-bold text-sm">{t.notFoundTitle}</h3>
                        <p className="text-gray-500 text-xs max-w-sm mx-auto">
                            {t.notFoundDesc}
                        </p>
                    </div>
                )}
            </main>

            <Footer currentLang={lang} />
        </div>
    );
}