"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { BsTrophyFill, BsPeopleFill, BsChevronLeft, BsChevronRight, BsExclamationTriangle } from "react-icons/bs";
import Navbar from "@/components/Navbar";
import defaultGuildIcon from "@/assets/logo.png";

interface UserXP {
    userId: string;
    username: string;
    avatar: string;
    xp: number;
    level: number;
    rank: number;
}

interface PublicLeaderboardData {
    guildId: string;
    guildName: string;
    guildIcon: string | null;
    totalTrackedMembers: number;
    page: number;
    pageSize: number;
    totalPages: number;
    leaderboard: UserXP[];
    viewer: UserXP | null;
}

interface PublicLeaderboardProps {
    user: null;
    serverId: string;
    initialLang: "en" | "id";
    initialPage: number;
    initialData: PublicLeaderboardData | null;
    errored: boolean;
}

const content = {
    en: {
        eyebrow: "PUBLIC_LEADERBOARD_NODE",
        subtitle: "Anyone can view this leaderboard, even non-members.",
        members: "tracked members",
        rank: "RANK",
        user: "ENTITY",
        level: "LEVEL",
        xp: "TOTAL_XP",
        empty: "Nobody has earned XP in this server yet.",
        yourRank: "Your rank",
        prev: "Previous",
        next: "Next",
        pageOf: "Page {page} of {total}",
        notFoundTitle: "Server not found",
        notFoundDesc: "This server doesn't exist, or the Glitchtrap bot hasn't joined it yet.",
        poweredBy: "Powered by Glitchtrap"
    },
    id: {
        eyebrow: "SIMPUL_LEADERBOARD_PUBLIK",
        subtitle: "Leaderboard ini bisa dilihat siapa saja, termasuk yang bukan anggota.",
        members: "anggota tercatat",
        rank: "PERINGKAT",
        user: "ENTITAS",
        level: "LEVEL",
        xp: "TOTAL_XP",
        empty: "Belum ada yang mendapat XP di server ini.",
        yourRank: "Peringkat kamu",
        prev: "Sebelumnya",
        next: "Selanjutnya",
        pageOf: "Halaman {page} dari {total}",
        notFoundTitle: "Server tidak ditemukan",
        notFoundDesc: "Server ini tidak ada, atau bot Glitchtrap belum bergabung ke dalamnya.",
        poweredBy: "Didukung oleh Glitchtrap"
    }
};

export default function Component({ user, serverId, initialLang, initialPage, initialData, errored }: PublicLeaderboardProps) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const t = content[lang];

    const onLanguageChange = (selectedLang: "en" | "id") => {
        setLang(selectedLang);
        document.cookie = `NEXT_LOCALE=${selectedLang}; path=/; max-age=31536000; SameSite=Lax`;
    };

    const getRankBadge = (rank: number) => {
        switch (rank) {
            case 1: return "text-yellow-400 font-bold drop-shadow-[0_0_6px_rgba(234,179,8,0.4)]";
            case 2: return "text-slate-300 font-bold drop-shadow-[0_0_6px_rgba(203,213,225,0.4)]";
            case 3: return "text-amber-600 font-bold drop-shadow-[0_0_6px_rgba(217,119,6,0.4)]";
            default: return "text-gray-500";
        }
    };

    if (errored || !initialData) {
        return (
            <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-purple-500 selection:text-black">
                <Navbar user={null} currentLang={lang} changeLang={onLanguageChange} />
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

    const { guildName, guildIcon, totalTrackedMembers, page, totalPages, leaderboard, viewer } = initialData;
    const viewerInTopList = viewer ? leaderboard.some(row => row.userId === viewer.userId) : true;

    return (
        <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-purple-500 selection:text-black">
            <Navbar user={user} currentLang={lang} changeLang={onLanguageChange} />

            <main className="pt-28 pb-16 px-4 max-w-3xl mx-auto space-y-8 font-mono">
                {/* HEADER */}
                <div className="flex flex-col items-center text-center gap-3">
                    <div className="inline-flex items-center gap-2 px-2.5 py-0.5 text-[10px] text-purple-400 bg-purple-950/40 border border-purple-500/30 rounded-full">
                        <BsTrophyFill className="w-3 h-3 text-purple-400" /> {t.eyebrow}
                    </div>

                    <div className="relative p-[2px] bg-gradient-to-b from-purple-500 to-green-500 rounded-2xl mt-2">
                        <Image
                            loading="eager"
                            src={guildIcon || defaultGuildIcon}
                            alt={guildName}
                            width={72}
                            height={72}
                            className="w-18 h-18 rounded-2xl object-cover bg-neutral-900"
                            unoptimized={!!guildIcon}
                        />
                    </div>

                    <h1 className="text-2xl font-bold text-white tracking-tight">{guildName}</h1>
                    <p className="text-xs text-gray-500 font-sans">{t.subtitle}</p>

                    <div className="inline-flex items-center gap-1.5 text-[11px] text-gray-400 mt-1">
                        <BsPeopleFill className="w-3 h-3 text-purple-400" />
                        {totalTrackedMembers.toLocaleString()} {t.members}
                    </div>
                </div>

                {/* VIEWER HIGHLIGHT (kalau link dibuka lewat command Discord & belum masuk top list halaman ini) */}
                {viewer && !viewerInTopList && (
                    <div className="p-3.5 bg-purple-950/20 border border-purple-800/40 rounded-xl flex items-center justify-between gap-3">
                        <span className="text-[10px] text-purple-300 font-sans uppercase tracking-wider shrink-0">{t.yourRank}</span>
                        <div className="flex items-center gap-3 min-w-0 flex-1 justify-end">
                            {viewer.avatar && (
                                <img src={viewer.avatar} alt="" className="w-6 h-6 rounded-lg object-cover border border-neutral-800 shrink-0" />
                            )}
                            <span className="text-xs text-gray-200 truncate">{viewer.username}</span>
                            <span className="px-1.5 py-0.5 bg-purple-950/40 border border-purple-800/40 text-purple-300 rounded text-[10px] font-bold shrink-0">
                                #{viewer.rank}
                            </span>
                            <span className="text-[10px] text-gray-500 shrink-0">{viewer.xp.toLocaleString()} XP</span>
                        </div>
                    </div>
                )}

                {/* TABLE */}
                <div className="p-4 md:p-6 bg-neutral-900/30 border border-neutral-900 rounded-xl overflow-hidden">
                    {leaderboard.length === 0 ? (
                        <div className="py-16 text-center text-gray-600 italic text-xs font-sans">{t.empty}</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse font-sans min-w-[480px]">
                                <thead>
                                    <tr className="border-b border-neutral-900 text-[10px] font-mono tracking-widest text-gray-500">
                                        <th className="pb-3 pl-2 w-20">{t.rank}</th>
                                        <th className="pb-3">{t.user}</th>
                                        <th className="pb-3 text-center w-24">{t.level}</th>
                                        <th className="pb-3 text-right pr-2 w-32">{t.xp}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-neutral-900/40 text-xs text-gray-300">
                                    {leaderboard.map((row) => (
                                        <tr
                                            key={row.userId}
                                            className={`hover:bg-neutral-950/40 transition-colors group ${viewer?.userId === row.userId ? "bg-purple-950/10" : ""}`}
                                        >
                                            <td className="py-3 pl-2 font-mono">
                                                <div className="flex items-center gap-1.5">
                                                    {row.rank <= 3 && <BsTrophyFill className={`w-3.5 h-3.5 ${getRankBadge(row.rank)}`} />}
                                                    <span className={row.rank <= 3 ? "text-white font-bold" : "text-gray-500"}>
                                                        #{String(row.rank).padStart(2, '0')}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="py-3">
                                                <div className="flex items-center gap-3 min-w-0">
                                                    {row.avatar ? (
                                                        <img src={row.avatar} alt="" className="w-7 h-7 rounded-lg object-cover border border-neutral-800 shrink-0" />
                                                    ) : (
                                                        <div className="w-7 h-7 rounded-lg bg-neutral-950 border border-neutral-800 flex items-center justify-center text-[10px] text-purple-400 font-mono shrink-0 font-bold">
                                                            {row.username.substring(0, 2).toUpperCase()}
                                                        </div>
                                                    )}
                                                    <span className="font-medium text-gray-200 truncate group-hover:text-purple-400 transition-colors">
                                                        {row.username}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="py-3 text-center font-mono">
                                                <span className="px-2 py-0.5 bg-purple-950/30 border border-purple-900/30 text-purple-400 font-bold rounded text-[11px]">
                                                    {row.level}
                                                </span>
                                            </td>
                                            <td className="py-3 text-right pr-2 font-mono text-gray-400 group-hover:text-white transition-colors">
                                                {row.xp.toLocaleString()} <span className="text-[10px] text-gray-600">XP</span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* PAGINATION */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between text-xs font-sans">
                        <Link
                            href={`/leaderboard/${serverId}?page=${Math.max(page - 1, 0)}`}
                            aria-disabled={page <= 0}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 border border-neutral-800 rounded-lg transition-colors ${
                                page <= 0 ? "text-gray-700 pointer-events-none" : "text-gray-300 hover:text-purple-400 hover:border-purple-500/40"
                            }`}
                        >
                            <BsChevronLeft className="w-3 h-3" /> {t.prev}
                        </Link>

                        <span className="text-gray-500 text-[11px]">
                            {t.pageOf.replace("{page}", String(page + 1)).replace("{total}", String(totalPages))}
                        </span>

                        <Link
                            href={`/leaderboard/${serverId}?page=${Math.min(page + 1, totalPages - 1)}`}
                            aria-disabled={page >= totalPages - 1}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 border border-neutral-800 rounded-lg transition-colors ${
                                page >= totalPages - 1 ? "text-gray-700 pointer-events-none" : "text-gray-300 hover:text-purple-400 hover:border-purple-500/40"
                            }`}
                        >
                            {t.next} <BsChevronRight className="w-3 h-3" />
                        </Link>
                    </div>
                )}

                <p className="text-center text-[10px] text-gray-700 font-sans pt-4">{t.poweredBy}</p>
            </main>
        </div>
    );
}
