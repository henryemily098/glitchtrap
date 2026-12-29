"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Article, LocalizedText } from "@/data/dummy_articles";
import { deleteArticleAction } from "../actions";
import { 
    BsArrowLeft, 
    BsFileText, 
    BsSearch, 
    BsPlusLg, 
    BsPencilSquare, 
    BsTrash, 
    BsExclamationTriangle,
    BsClock,
    BsSliders
} from "react-icons/bs";

interface ArticleManagementProps {
    user: any;
    initialLang?: "en" | "id";
    initialArticles?: Article[];
}

export default function Component({ user, initialLang = "id", initialArticles }: ArticleManagementProps) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);

    // State Artikel & Search/Filter
    const [articles, setArticles] = useState<Article[]>(initialArticles ?? []);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState<string>("all");
    const [deletingArticleId, setDeletingArticleId] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();

    const onLanguageChange = (selectedLang: "en" | "id") => {
        setLang(selectedLang);
        document.cookie = `NEXT_LOCALE=${selectedLang}; path=/; max-age=31536000; SameSite=Lax`;
    };

    const getText = (textObj: LocalizedText): string => {
        if (!textObj) return "";
        if (lang === "id" && textObj.id) {
            return textObj.id;
        }
        return textObj.en;
    };

    // Filter Logic
    const filteredArticles = articles.filter((art) => {
        const titleText = getText(art.title).toLowerCase();
        const summaryText = getText(art.summary).toLowerCase();
        const query = searchQuery.toLowerCase();

        const matchesCategory = selectedCategory === "all" || art.category === selectedCategory;
        const matchesSearch = titleText.includes(query) ||
                              summaryText.includes(query) ||
                              art.tags.some(tag => tag.toLowerCase().includes(query));

        return matchesCategory && matchesSearch;
    });

    // Handler Hapus Artikel
    const confirmDelete = () => {
        if (!deletingArticleId) return;
        const articleId = deletingArticleId;
        startTransition(async () => {
            const result = await deleteArticleAction(articleId);
            if (!result.success) {
                alert(result.message || "Gagal menghapus artikel.");
                setDeletingArticleId(null);
                return;
            }
            setArticles(articles.filter(art => art.id !== articleId));
            setDeletingArticleId(null);
        });
    };

    const targetArticle = articles.find(a => a.id === deletingArticleId);

    return (
        <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-purple-500 selection:text-black flex flex-col justify-between">
            <Navbar user={user} currentLang={lang} changeLang={onLanguageChange} />

            <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-24 space-y-8 flex-1 text-xs text-gray-300">
                {/* NAVIGASI KEMBALI & BANNER */}
                <div className="space-y-4">
                    <Link 
                        href="/admin" 
                        className="inline-flex items-center gap-2 text-gray-400 hover:text-white text-xs font-medium transition-colors"
                    >
                        <BsArrowLeft /> Kembali ke Dashboard Admin
                    </Link>

                    <div className="bg-[#0c0a0f] border border-neutral-800 p-6 md:p-8 rounded-2xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="space-y-2">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/80 border border-purple-500/40 text-purple-300 text-[11px] font-mono">
                                <BsFileText className="text-purple-400" />
                                <span>ARTICLE_MANAGEMENT_MODULE</span>
                            </div>
                            <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                                Manajemen Kelola Artikel
                            </h1>
                            <p className="text-gray-400 text-xs">
                                Kelola, filter, edit, atau hapus artikel dan catatan pembaruan bot.
                            </p>
                        </div>

                        <Link 
                            href="/admin/articles/create"
                            className="px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-purple-600/20 text-xs whitespace-nowrap"
                        >
                            <BsPlusLg /> Buat Artikel Baru
                        </Link>
                    </div>
                </div>

                {/* SEARCH & FILTER BAR */}
                <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-[#0c0a0f] border border-neutral-800 p-4 rounded-xl">
                    <div className="relative flex-1">
                        <BsSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                        <input 
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari judul artikel, ringkasan, atau tag..."
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg pl-9 pr-4 py-2 text-white focus:outline-none focus:border-purple-500 transition-all placeholder:text-gray-600 text-xs"
                        />
                    </div>

                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
                        {[
                            { id: "all", label: "Semua" },
                            { id: "update", label: "Updates" },
                            { id: "announcement", label: "Pengumuman" },
                            { id: "event", label: "Events" },
                            { id: "guide", label: "Guides" },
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

                {/* DAFTAR ARTIKEL (TABEL DASHBOARD) */}
                <div className="bg-[#0c0a0f] border border-neutral-800 rounded-2xl overflow-hidden shadow-xl">
                    <div className="p-4 border-b border-neutral-800/80 flex items-center justify-between">
                        <h2 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                            Daftar Artikel ({filteredArticles.length})
                        </h2>
                    </div>

                    {filteredArticles.length > 0 ? (
                        <div className="divide-y divide-neutral-800/80">
                            {filteredArticles.map((art) => (
                                <div 
                                    key={art.id} 
                                    className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-neutral-900/20 hover:bg-neutral-900/60 transition-colors"
                                >
                                    <div className="flex items-start gap-4">
                                        <div className="w-16 h-12 rounded-lg bg-neutral-900 border border-neutral-800 overflow-hidden flex-shrink-0">
                                            <img src={art.bannerImage} alt="" className="w-full h-full object-cover" />
                                        </div>

                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="bg-purple-950/80 border border-purple-500/30 text-purple-300 px-2 py-0.5 rounded text-[9px] font-mono uppercase">
                                                    {art.category}
                                                </span>
                                                {art.versionBadge && (
                                                    <span className="bg-neutral-900 border border-neutral-700 text-gray-300 px-1.5 py-0.5 rounded text-[9px] font-mono">
                                                        {art.versionBadge}
                                                    </span>
                                                )}
                                                <span className="text-gray-500 text-[10px] font-mono flex items-center gap-1">
                                                    <BsClock /> {art.publishedAt}
                                                </span>
                                            </div>

                                            <h3 className="text-sm font-bold text-white hover:text-purple-400 transition-colors">
                                                {getText(art.title)}
                                            </h3>

                                            <p className="text-gray-400 text-xs line-clamp-1 max-w-2xl">
                                                {getText(art.summary)}
                                            </p>
                                        </div>
                                    </div>

                                    {/* ACTION BUTTONS */}
                                    <div className="flex items-center gap-2 self-end md:self-center">
                                        <Link 
                                            href={`/admin/articles/edit/${art.id}`}
                                            className="px-3 py-1.5 bg-neutral-800 hover:bg-purple-600 text-white rounded-lg font-semibold flex items-center gap-1.5 transition-colors text-xs"
                                        >
                                            <BsPencilSquare /> Edit
                                        </Link>

                                        <button
                                            onClick={() => setDeletingArticleId(art.id)}
                                            className="px-3 py-1.5 bg-red-950/60 hover:bg-red-600 border border-red-500/30 text-red-300 hover:text-white rounded-lg font-semibold flex items-center gap-1.5 transition-colors text-xs cursor-pointer"
                                        >
                                            <BsTrash /> Hapus
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-12 text-center space-y-3">
                            <BsSliders className="w-8 h-8 text-neutral-600 mx-auto" />
                            <h3 className="text-white font-bold text-sm">Tidak Ada Artikel Ditemukan</h3>
                            <p className="text-gray-500 text-xs">
                                Coba ubah kata kunci pencarian atau sesuaikan pilihan filter kategori.
                            </p>
                        </div>
                    )}
                </div>
            </main>

            {/* MODAL KONFIRMASI HAPUS ARTIKEL */}
            {deletingArticleId && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
                    <div className="bg-[#0c0a0f] border border-red-500/40 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl relative overflow-hidden">
                        <div className="flex items-center gap-3 border-b border-neutral-800 pb-3">
                            <div className="w-10 h-10 rounded-xl bg-red-950/80 border border-red-500/40 flex items-center justify-center text-red-400 text-lg">
                                <BsExclamationTriangle />
                            </div>
                            <div>
                                <h3 className="text-sm font-bold text-white">Konfirmasi Hapus Artikel</h3>
                                <p className="text-[11px] text-gray-400 font-mono">ACTION_ID // {deletingArticleId.slice(0, 8)}...</p>
                            </div>
                        </div>

                        <p className="text-xs text-gray-300 leading-relaxed">
                            Apakah Anda yakin ingin menghapus artikel <strong className="text-white font-semibold">"{targetArticle?.title.en}"</strong>? Tindakan ini permanen dan tidak dapat dibatalkan.
                        </p>

                        <div className="flex justify-end gap-3 pt-2">
                            <button
                                onClick={() => setDeletingArticleId(null)}
                                className="px-4 py-2 bg-neutral-900 border border-neutral-800 hover:border-neutral-700 text-gray-300 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
                            >
                                Batal
                            </button>
                            <button
                                onClick={confirmDelete}
                                className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-red-600/20 cursor-pointer transition-all"
                            >
                                <BsTrash /> Ya, Hapus Permanen
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <Footer currentLang={lang} />
        </div>
    );
}