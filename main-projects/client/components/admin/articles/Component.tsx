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

const content = {
    en: {
        back: "Back to Admin Dashboard",
        moduleTag: "ARTICLE_MANAGEMENT_MODULE",
        title: "Article Management",
        subtitle: "Manage, filter, edit, or delete articles and bot update notes.",
        createNew: "Create New Article",
        searchPlaceholder: "Search article title, summary, or tag...",
        categories: {
            all: "All",
            update: "Updates",
            announcement: "Announcements",
            event: "Events",
            guide: "Guides"
        },
        listTitle: "Article List",
        edit: "Edit",
        delete: "Delete",
        emptyTitle: "No Articles Found",
        emptyDesc: "Try changing your search keyword or adjusting the category filter.",
        deleteModalTitle: "Confirm Article Deletion",
        deleteModalDescPrefix: "Are you sure you want to delete the article",
        deleteModalDescSuffix: "This action is permanent and cannot be undone.",
        cancel: "Cancel",
        confirmDelete: "Yes, Delete Permanently",
        deleteFailed: "Failed to delete article."
    },
    id: {
        back: "Kembali ke Dashboard Admin",
        moduleTag: "ARTICLE_MANAGEMENT_MODULE",
        title: "Manajemen Kelola Artikel",
        subtitle: "Kelola, filter, edit, atau hapus artikel dan catatan pembaruan bot.",
        createNew: "Buat Artikel Baru",
        searchPlaceholder: "Cari judul artikel, ringkasan, atau tag...",
        categories: {
            all: "Semua",
            update: "Pembaruan",
            announcement: "Pengumuman",
            event: "Event",
            guide: "Panduan"
        },
        listTitle: "Daftar Artikel",
        edit: "Edit",
        delete: "Hapus",
        emptyTitle: "Tidak Ada Artikel Ditemukan",
        emptyDesc: "Coba ubah kata kunci pencarian atau sesuaikan pilihan filter kategori.",
        deleteModalTitle: "Konfirmasi Hapus Artikel",
        deleteModalDescPrefix: "Apakah Anda yakin ingin menghapus artikel",
        deleteModalDescSuffix: "Tindakan ini permanen dan tidak dapat dibatalkan.",
        cancel: "Batal",
        confirmDelete: "Ya, Hapus Permanen",
        deleteFailed: "Gagal menghapus artikel."
    }
};

export default function Component({ user, initialLang = "en", initialArticles }: ArticleManagementProps) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const t = content[lang];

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
        const matchesSearch =
            titleText.includes(query) ||
            summaryText.includes(query) ||
            art.tags.some((tag) => tag.toLowerCase().includes(query));

        return matchesCategory && matchesSearch;
    });

    // Handler Hapus Artikel
    const confirmDelete = () => {
        if (!deletingArticleId) return;
        const articleId = deletingArticleId;
        startTransition(async () => {
            const result = await deleteArticleAction(articleId);
            if (!result.success) {
                alert(result.message || t.deleteFailed);
                setDeletingArticleId(null);
                return;
            }
            setArticles(articles.filter((art) => art.id !== articleId));
            setDeletingArticleId(null);
        });
    };

    const targetArticle = articles.find((a) => a.id === deletingArticleId);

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
                        <BsArrowLeft /> {t.back}
                    </Link>

                    <div className="bg-[#0c0a0f] border border-neutral-800 p-6 md:p-8 rounded-2xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="space-y-2">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/80 border border-purple-500/40 text-purple-300 text-[11px] font-mono">
                                <BsFileText className="text-purple-400" />
                                <span>{t.moduleTag}</span>
                            </div>
                            <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                                {t.title}
                            </h1>
                            <p className="text-gray-400 text-xs">
                                {t.subtitle}
                            </p>
                        </div>

                        <Link
                            href="/admin/articles/create"
                            className="px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-purple-600/20 text-xs whitespace-nowrap"
                        >
                            <BsPlusLg /> {t.createNew}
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
                            { id: "guide", label: t.categories.guide }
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
                            {t.listTitle} ({filteredArticles.length})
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
                                            <BsPencilSquare /> {t.edit}
                                        </Link>

                                        <button
                                            onClick={() => setDeletingArticleId(art.id)}
                                            className="px-3 py-1.5 bg-red-950/60 hover:bg-red-600 border border-red-500/30 text-red-300 hover:text-white rounded-lg font-semibold flex items-center gap-1.5 transition-colors text-xs cursor-pointer"
                                        >
                                            <BsTrash /> {t.delete}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-12 text-center space-y-3">
                            <BsSliders className="w-8 h-8 text-neutral-600 mx-auto" />
                            <h3 className="text-white font-bold text-sm">{t.emptyTitle}</h3>
                            <p className="text-gray-500 text-xs">
                                {t.emptyDesc}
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
                                <h3 className="text-sm font-bold text-white">{t.deleteModalTitle}</h3>
                                <p className="text-[11px] text-gray-400 font-mono">ACTION_ID // {deletingArticleId.slice(0, 8)}...</p>
                            </div>
                        </div>

                        <p className="text-xs text-gray-300 leading-relaxed">
                            {t.deleteModalDescPrefix}{" "}
                            <strong className="text-white font-semibold">
                                &quot;{targetArticle ? getText(targetArticle.title) : ""}&quot;
                            </strong>
                            ? {t.deleteModalDescSuffix}
                        </p>

                        <div className="flex justify-end gap-3 pt-2">
                            <button
                                onClick={() => setDeletingArticleId(null)}
                                disabled={isPending}
                                className="px-4 py-2 bg-neutral-900 border border-neutral-800 hover:border-neutral-700 text-gray-300 rounded-xl text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50"
                            >
                                {t.cancel}
                            </button>
                            <button
                                onClick={confirmDelete}
                                disabled={isPending}
                                className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-red-600/20 cursor-pointer transition-all disabled:opacity-50"
                            >
                                <BsTrash /> {t.confirmDelete}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <Footer currentLang={lang} />
        </div>
    );
}
