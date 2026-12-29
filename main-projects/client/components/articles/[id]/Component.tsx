"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { CommentItem, ArticleBlock } from "@/data/dummy_articles";
import { 
    BsArrowLeft, 
    BsClock, 
    BsPatchCheckFill, 
    BsChatSquareText, 
    BsSend, 
    BsLock 
} from "react-icons/bs";

export default function ArticleDetailPage({ user, initialLang = "en", article }: { user?: any; initialLang?: "en" | "id"; article: any }) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);

    // Comment TIDAK dipersist ke backend (masih ephemeral client-side state,
    // sama kayak sebelumnya) - cuma sumber ARTIKEL-nya yang sekarang dari
    // API asli (lewat prop `article`), bukan DUMMY_ARTICLES.find() lagi.
    const [comments, setComments] = useState<CommentItem[]>([]);
    const [newCommentText, setNewCommentText] = useState("");

    const onLanguageChange = (selectedLang: "en" | "id") => {
        setLang(selectedLang);
        document.cookie = `NEXT_LOCALE=${selectedLang}; path=/; max-age=31536000; SameSite=Lax`;
    };

    const getText = (textObj: any): string => {
        if (!textObj) return "";
        if (lang === "id" && textObj.id) {
            return textObj.id;
        }
        return textObj.en;
    };

    const handleAddComment = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newCommentText.trim() || !user) return;

        const newComment: CommentItem = {
            id: crypto.randomUUID(),
            userName: user.username || "Authenticated User",
            userAvatar: user.avatar || "https://api.dicebear.com/7.x/bottts/svg?seed=User",
            content: newCommentText,
            createdAt: "Just now"
        };

        setComments([newComment, ...comments]);
        setNewCommentText("");
    };

    if (!article) {
        return (
            <div className="bg-[#0c0a0f] text-gray-100 min-h-screen flex flex-col justify-between font-sans">
                <Navbar user={user} currentLang={lang} changeLang={onLanguageChange} />
                <main className="max-w-4xl mx-auto px-4 py-32 text-center space-y-4">
                    <h1 className="text-2xl font-bold text-white">
                        Article Not Found
                    </h1>
                    <Link href="/articles" className="inline-flex items-center gap-2 text-purple-400 hover:text-purple-300 text-xs font-semibold">
                        <BsArrowLeft /> Back to Articles
                    </Link>
                </main>
                <Footer currentLang={lang} />
            </div>
        );
    }

    return (
        <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-purple-500 selection:text-black flex flex-col justify-between">
            <Navbar user={user} currentLang={lang} changeLang={onLanguageChange} />

            <main className="max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-24 space-y-8 flex-1 text-xs text-gray-300">
                {/* BACK BUTTON */}
                <Link 
                    href="/articles" 
                    className="inline-flex items-center gap-2 text-gray-400 hover:text-white text-xs font-medium transition-colors"
                >
                    <BsArrowLeft /> Back to all articles
                </Link>

                <article className="bg-[#0c0a0f] border border-neutral-800 rounded-2xl p-6 md:p-12 space-y-8 shadow-2xl">
                    {/* ARTICLE HEADER */}
                    <div className="space-y-4 border-b border-neutral-800/80 pb-6">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="bg-purple-950/80 border border-purple-500/50 text-purple-300 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase">
                                {article.category}
                            </span>
                            {article.versionBadge && (
                                <span className="bg-neutral-900 border border-neutral-700 text-gray-300 px-2 py-0.5 rounded text-[10px] font-mono">
                                    {article.versionBadge}
                                </span>
                            )}
                            <span className="text-gray-500 text-[11px] font-mono flex items-center gap-1">
                                <BsClock /> {getText(article.readTime)}
                            </span>
                            <span className="text-gray-500 text-[11px] font-mono">• {article.publishedAt}</span>
                        </div>

                        <h1 className="text-2xl md:text-4xl font-extrabold text-white leading-tight">
                            {getText(article.title)}
                        </h1>

                        {/* AUTHOR INFO */}
                        <div className="flex items-center gap-3 pt-2">
                            <img src={article.author.avatar} alt="" className="w-10 h-10 rounded-full bg-neutral-900 border border-neutral-700" />
                            <div>
                                <div className="text-white font-semibold text-xs flex items-center gap-1">
                                    {article.author.name}
                                    <BsPatchCheckFill className="text-purple-400 w-3 h-3" />
                                </div>
                                <div className="text-[10px] text-gray-500 font-mono">{article.author.role}</div>
                            </div>
                        </div>
                    </div>

                    {/* MAIN BANNER IMAGE */}
                    <div className="rounded-xl overflow-hidden border border-neutral-800 max-h-[420px] bg-neutral-900">
                        <img src={article.bannerImage} alt="" className="w-full h-full object-cover" />
                    </div>

                    {/* MODULAR BLOCKS CONTENT RENDERING */}
                    <div className="space-y-5 leading-relaxed text-xs md:text-sm">
                        {article.contentBlocks.map((block: ArticleBlock) => {
                            const textVal = getText({ 
                                en: block.valueEn, 
                                id: block.valueId 
                            });

                            if (block.type === "heading") {
                                return (
                                    <h2 
                                        key={block.id} 
                                        className="text-lg font-bold text-white pt-4 border-t border-neutral-800/60"
                                    >
                                        {textVal}
                                    </h2>
                                );
                            }

                            if (block.type === "paragraph") {
                                return (
                                    <p 
                                        key={block.id} 
                                        className="text-gray-300 leading-relaxed text-xs md:text-sm"
                                    >
                                        {textVal}
                                    </p>
                                );
                            }

                            if (block.type === "image") {
                                return (
                                    <div 
                                        key={block.id} 
                                        className="rounded-xl overflow-hidden border border-neutral-800 my-6 bg-neutral-900 max-h-[400px]"
                                    >
                                        <img 
                                            src={textVal} 
                                            alt="Article block asset" 
                                            className="w-full h-full object-cover" 
                                        />
                                    </div>
                                );
                            }

                            return null;
                        })}
                    </div>

                    {/* TAGS FOOTER */}
                    <div className="pt-6 border-t border-neutral-800 flex items-center justify-between">
                        <div className="flex flex-wrap gap-1.5">
                            {article.tags.map((t:any, i:number) => (
                                <span key={i} className="bg-neutral-900 border border-neutral-800 text-gray-400 px-2.5 py-1 rounded-md text-[10px] font-mono">
                                    #{t}
                                </span>
                            ))}
                        </div>
                    </div>
                </article>

                {/* COMMENTS SECTION */}
                <section className="bg-[#0c0a0f] border border-neutral-800 rounded-2xl p-6 md:p-8 space-y-6">
                    <div className="flex items-center gap-2 border-b border-neutral-800 pb-4">
                        <BsChatSquareText className="text-purple-400 text-base" />
                        <h2 className="text-sm font-bold text-white tracking-wide">
                            Comments ({comments.length})
                        </h2>
                    </div>

                    {/* COMMENT FORM (DISABLED IF USER IS NULL / UNDEFINED) */}
                    <form onSubmit={handleAddComment} className="space-y-3">
                        <div className="relative">
                            <textarea 
                                rows={3}
                                value={newCommentText}
                                onChange={(e) => setNewCommentText(e.target.value)}
                                disabled={!user}
                                placeholder={
                                    user 
                                        ? "Write your comment or feedback..." 
                                        : "Please log in first to leave a comment."
                                }
                                className={`w-full bg-neutral-900 border rounded-xl p-3 text-white text-xs focus:outline-none transition-all resize-none ${
                                    user 
                                        ? "border-neutral-800 focus:border-purple-500 placeholder:text-gray-600" 
                                        : "border-neutral-800/50 text-gray-500 cursor-not-allowed bg-neutral-950/50"
                                }`}
                            />
                            {!user && (
                                <div className="absolute top-3 right-3 flex items-center gap-1.5 text-amber-400/80 bg-amber-950/50 border border-amber-500/30 px-2.5 py-1 rounded-lg text-[10px] font-mono">
                                    <BsLock /> Authentication Required
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end">
                            <button
                                type="submit"
                                disabled={!user || !newCommentText.trim()}
                                className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
                                    user && newCommentText.trim()
                                        ? "bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-600/20 cursor-pointer"
                                        : "bg-neutral-800 text-neutral-500 cursor-not-allowed opacity-60"
                                }`}
                            >
                                <BsSend /> Post Comment
                            </button>
                        </div>
                    </form>

                    {/* COMMENTS LIST */}
                    <div className="space-y-4 pt-4 border-t border-neutral-800/80">
                        {comments.length > 0 ? (
                            comments.map((comment) => (
                                <div key={comment.id} className="p-4 rounded-xl bg-neutral-900/40 border border-neutral-800/80 space-y-2">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2.5">
                                            <img src={comment.userAvatar} alt="" className="w-6 h-6 rounded-full bg-neutral-900 border border-neutral-700" />
                                            <span className="text-white font-semibold text-xs">{comment.userName}</span>
                                        </div>
                                        <span className="text-[10px] text-gray-500 font-mono">{comment.createdAt}</span>
                                    </div>
                                    <p className="text-gray-300 text-xs pl-8 leading-relaxed">
                                        {comment.content}
                                    </p>
                                </div>
                            ))
                        ) : (
                            <div className="text-center py-6 text-gray-500 text-xs italic">
                                No comments yet. Be the first one!
                            </div>
                        )}
                    </div>
                </section>
            </main>

            <Footer currentLang={lang} />
        </div>
    );
}