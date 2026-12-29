"use client";

import { memo } from "react";
import Link from "next/link";
import { BsTrophyFill, BsBoxArrowUpRight } from "react-icons/bs";

interface UserXP {
    userId: string;
    username: string;
    avatar: string;
    xp: number;
    level: number;
}

interface LeaderboardTableProps {
    leaderboard: UserXP[];
    serverId: string;
    lang: "en" | "id";
}

const content = {
    en: {
        title: "// LEADERBOARD_RANK_MATRIX",
        viewPublic: "Public leaderboard",
        rank: "RANK",
        user: "ENTITY",
        level: "LEVEL",
        xp: "TOTAL_XP",
        empty: "No neural telemetry data found inside the database pipeline."
    },
    id: {
        title: "// MATRIKS_PERINGKAT_PAPAN_SKOR",
        viewPublic: "Leaderboard publik",
        rank: "PERINGKAT",
        user: "ENTITAS",
        level: "LEVEL",
        xp: "TOTAL_XP",
        empty: "Tidak ada data telemetri neural yang ditemukan di dalam pipa database."
    }
};

function LeaderboardTable({ leaderboard = [], serverId, lang }: LeaderboardTableProps) {
    const t = content[lang];

    const topLeaderboard = leaderboard.slice(0, 20);

    const getRankBadge = (index: number) => {
        switch (index) {
            case 0: return "text-yellow-400 font-bold drop-shadow-[0_0_6px_rgba(234,179,8,0.4)]";
            case 1: return "text-slate-300 font-bold drop-shadow-[0_0_6px_rgba(203,213,225,0.4)]";
            case 2: return "text-amber-600 font-bold drop-shadow-[0_0_6px_rgba(217,119,6,0.4)]";
            default: return "text-gray-500";
        }
    };

    return (
        <div className="p-4 md:p-6 bg-neutral-900/30 border border-neutral-900 rounded-xl flex flex-col h-full overflow-hidden w-full">
            <div className="flex items-center justify-between mb-4 shrink-0 gap-2">
                <h3 className="text-xs font-bold text-purple-400 tracking-wider">
                    {t.title}
                </h3>
                <Link
                    href={`/leaderboard/${serverId}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] text-gray-400 hover:text-purple-400 border border-neutral-800 hover:border-purple-500/40 rounded-full transition-colors font-sans shrink-0"
                >
                    {t.viewPublic} <BsBoxArrowUpRight className="w-2.5 h-2.5" />
                </Link>
            </div>

            <div
                className="flex-1 min-h-[300px] overflow-x-auto w-full pr-1"
                style={{
                    scrollbarWidth: 'thin',
                    scrollbarColor: 'rgba(147, 51, 234, 0.3) transparent',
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
                        background: rgba(147, 51, 234, 0.25) !important;
                        border: 1px solid rgba(38, 38, 38, 1) !important;
                        border-radius: 6px !important;
                    }
                    div::-webkit-scrollbar-thumb:hover {
                        background: rgba(147, 51, 234, 0.6) !important;
                    }
                `}</style>

                {topLeaderboard.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-center py-20 text-gray-600 italic font-sans text-[11px]">
                        {t.empty}
                    </div>
                ) : (
                    <table className="w-full text-left border-collapse font-sans min-w-[500px]">
                        <thead>
                            <tr className="border-b border-neutral-900 text-[10px] font-mono tracking-widest text-gray-500">
                                <th className="pb-3 pl-2 w-20">{t.rank}</th>
                                <th className="pb-3">{t.user}</th>
                                <th className="pb-3 text-center w-24">{t.level}</th>
                                <th className="pb-3 text-right pr-4 w-32">{t.xp}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-900/40 text-xs text-gray-300">
                            {topLeaderboard.map((row, index) => (
                                <tr key={row.userId} className="hover:bg-neutral-950/40 transition-colors group">
                                    <td className="py-3 pl-2 font-mono">
                                        <div className="flex items-center gap-1.5">
                                            {index < 3 && <BsTrophyFill className={`w-3.5 h-3.5 ${getRankBadge(index)}`} />}
                                            <span className={index < 3 ? "text-white font-bold" : "text-gray-500"}>
                                                #{String(index + 1).padStart(2, '0')}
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
                                    <td className="py-3 text-right pr-4 font-mono text-gray-400 group-hover:text-white transition-colors">
                                        {row.xp.toLocaleString()} <span className="text-[10px] text-gray-600">XP</span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}

export default memo(LeaderboardTable);
