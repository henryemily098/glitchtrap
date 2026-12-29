"use client";

import { useEffect, useState, useTransition } from "react";
import {
    BsExclamationTriangle,
    BsSlashCircle,
    BsSearch,
    BsArrowClockwise,
    BsTrash,
    BsUnlock,
    BsCheckCircle,
    BsXCircle,
    BsInfoCircle,
    BsChevronLeft,
    BsChevronRight,
    BsX
} from "react-icons/bs";
import { fetchWarnings, removeWarning, fetchBans, unbanMember } from "./action";

interface WarningItem {
    id: number;
    userId: string;
    username: string;
    avatar: string;
    moderatorId: string;
    moderatorUsername: string;
    reason: string;
    createdAt: string | null;
}

interface BanItem {
    userId: string;
    username: string;
    avatar: string;
    reason: string | null;
    moderatorId: string | null;
    moderatorUsername: string | null;
    bannedAt: string | null;
}

interface Props {
    serverId: string;
    lang: "en" | "id";
}

const PAGE_SIZE = 10;

const TEXT = {
    en: {
        warningsTab: "Warnings",
        bansTab: "Banned Members",
        sourceDb: "Source: Database",
        sourceDiscord: "Source: Discord API (Live)",
        searchPlaceholder: "Search by username or Discord ID...",
        searchBtn: "Search",
        refresh: "Refresh",
        loading: "Loading data...",
        member: "Member",
        reason: "Reason",
        issuedBy: "Issued By",
        date: "Date / Time",
        actions: "Action",
        noReason: "No reason provided",
        unknown: "Unavailable",
        emptyWarnings: "No matching warnings found.",
        emptyBans: "No matching banned members found.",
        removeWarningBtn: "Remove Warning",
        unbanBtn: "Unban",
        auditNote: "Discord's ban list does not always include the moderator or ban timestamp. Enable the View Audit Log permission on the bot for recent bans (Discord stores audit logs for ~45 days).",
        confirmRemoveTitle: "Remove Warning?",
        confirmRemoveDesc: "This warning will be permanently deleted from the database.",
        confirmUnbanTitle: "Unban Member?",
        confirmUnbanDesc: "This member will be unbanned directly on Discord and can rejoin the server.",
        cancel: "Cancel",
        confirmDelete: "Yes, Remove",
        confirmUnban: "Yes, Unban",
        removedOk: "Warning removed successfully.",
        unbannedOk: "Member unbanned successfully.",
        showing: "Showing",
        of: "of",
        jumpTo: "Go to page",
        go: "Go"
    },
    id: {
        warningsTab: "Daftar Warning",
        bansTab: "Daftar Banned",
        sourceDb: "Sumber: Database",
        sourceDiscord: "Sumber: Discord API (Langsung)",
        searchPlaceholder: "Cari berdasarkan username atau Discord ID...",
        searchBtn: "Cari",
        refresh: "Muat Ulang",
        loading: "Memuat data...",
        member: "Member",
        reason: "Alasan",
        issuedBy: "Diberikan Oleh",
        date: "Tanggal / Waktu",
        actions: "Aksi",
        noReason: "Tidak ada alasan",
        unknown: "Tidak tersedia",
        emptyWarnings: "Tidak ada warning yang cocok.",
        emptyBans: "Tidak ada member banned yang cocok.",
        removeWarningBtn: "Hapus Warning",
        unbanBtn: "Unban",
        auditNote: "Daftar ban bawaan Discord tidak selalu menyertakan siapa yang mem-ban atau waktunya. Pastikan bot memiliki izin View Audit Log untuk melihat detail ban terbaru (Discord menyimpan audit log ~45 hari).",
        confirmRemoveTitle: "Hapus Warning?",
        confirmRemoveDesc: "Warning ini akan dihapus permanen dari database server.",
        confirmUnbanTitle: "Cabut Ban (Unban)?",
        confirmUnbanDesc: "Ban member ini akan langsung dicabut di Discord sehingga mereka dapat bergabung kembali.",
        cancel: "Batal",
        confirmDelete: "Ya, Hapus",
        confirmUnban: "Ya, Unban",
        removedOk: "Warning berhasil dihapus.",
        unbannedOk: "Ban member berhasil dicabut.",
        showing: "Menampilkan",
        of: "dari",
        jumpTo: "Ke hal.",
        go: "Lompat"
    }
};

function formatDateTime(iso: string | null, lang: "en" | "id", fallback: string) {
    if (!iso) return fallback;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString(lang === "id" ? "id-ID" : "en-US", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function buildPageNumbers(current: number, total: number): (number | "ellipsis")[] {
    if (total <= 7) {
        return Array.from({ length: total }, (_, i) => i);
    }
    const pages: (number | "ellipsis")[] = [0];
    const start = Math.max(1, current - 1);
    const end = Math.min(total - 2, current + 1);
    if (start > 1) pages.push("ellipsis");
    for (let i = start; i <= end; i++) pages.push(i);
    if (end < total - 2) pages.push("ellipsis");
    pages.push(total - 1);
    return pages;
}

export default function WarningsAndBans({ serverId, lang }: Props) {
    const t = TEXT[lang];
    const [activeSubTab, setActiveSubTab] = useState<"warnings" | "bans">("warnings");
    const [isPending, startTransition] = useTransition();

    // Shared search input + applied query per tab
    const [searchInput, setSearchInput] = useState("");
    const [appliedSearch, setAppliedSearch] = useState("");
    const [jumpInput, setJumpInput] = useState("");

    // Warnings state
    const [warnings, setWarnings] = useState<WarningItem[]>([]);
    const [warningsPage, setWarningsPage] = useState(0);
    const [warningsTotal, setWarningsTotal] = useState(0);
    const [warningsTotalPages, setWarningsTotalPages] = useState(1);
    const [warningsLoaded, setWarningsLoaded] = useState(false);
    const [warningsError, setWarningsError] = useState<string | null>(null);

    // Bans state
    const [bans, setBans] = useState<BanItem[]>([]);
    const [auditLogAvailable, setAuditLogAvailable] = useState(true);
    const [bansPage, setBansPage] = useState(0);
    const [bansTotal, setBansTotal] = useState(0);
    const [bansTotalPages, setBansTotalPages] = useState(1);
    const [bansLoaded, setBansLoaded] = useState(false);
    const [bansError, setBansError] = useState<string | null>(null);

    const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
    const [confirmWarning, setConfirmWarning] = useState<WarningItem | null>(null);
    const [confirmBan, setConfirmBan] = useState<BanItem | null>(null);

    const showFeedback = (type: "ok" | "err", msg: string) => {
        setFeedback({ type, msg });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadWarnings = (targetPage = warningsPage, query = appliedSearch) => {
        setWarningsError(null);
        startTransition(async () => {
            const res = await fetchWarnings(serverId, {
                page: targetPage,
                size: PAGE_SIZE,
                search: query.trim() || undefined
            });
            if (!res.success) {
                setWarningsError(res.message || "Gagal memuat warning.");
            } else {
                setWarnings(res.warnings || []);
                setWarningsPage(res.page ?? targetPage);
                setWarningsTotal(res.totalItems ?? 0);
                setWarningsTotalPages(Math.max(1, res.totalPages ?? 1));
            }
            setWarningsLoaded(true);
        });
    };

    const loadBans = (targetPage = bansPage, query = appliedSearch) => {
        setBansError(null);
        startTransition(async () => {
            const res = await fetchBans(serverId, {
                page: targetPage,
                size: PAGE_SIZE,
                search: query.trim() || undefined
            });
            if (!res.success) {
                setBansError(res.message || "Gagal memuat ban.");
            } else {
                setBans(res.bans || []);
                setAuditLogAvailable(Boolean(res.auditLogAvailable));
                setBansPage(res.page ?? targetPage);
                setBansTotal(res.totalItems ?? 0);
                setBansTotalPages(Math.max(1, res.totalPages ?? 1));
            }
            setBansLoaded(true);
        });
    };

    useEffect(() => {
        if (activeSubTab === "warnings" && !warningsLoaded) loadWarnings(0, appliedSearch);
        if (activeSubTab === "bans" && !bansLoaded) loadBans(0, appliedSearch);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeSubTab, serverId]);

    const currentPage = activeSubTab === "warnings" ? warningsPage : bansPage;
    const totalItems = activeSubTab === "warnings" ? warningsTotal : bansTotal;
    const totalPages = activeSubTab === "warnings" ? warningsTotalPages : bansTotalPages;
    const currentCount = activeSubTab === "warnings" ? warnings.length : bans.length;

    const goToPage = (targetPage: number) => {
        const clamped = Math.max(0, Math.min(targetPage, totalPages - 1));
        if (activeSubTab === "warnings") {
            loadWarnings(clamped, appliedSearch);
        } else {
            loadBans(clamped, appliedSearch);
        }
    };

    const handleSwitchTab = (tab: "warnings" | "bans") => {
        setActiveSubTab(tab);
        setSearchInput("");
        setAppliedSearch("");
        setJumpInput("");
        if (tab === "warnings") {
            loadWarnings(0, "");
        } else {
            loadBans(0, "");
        }
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = searchInput.trim();
        setAppliedSearch(trimmed);
        if (activeSubTab === "warnings") {
            loadWarnings(0, trimmed);
        } else {
            loadBans(0, trimmed);
        }
    };

    const handleClearSearch = () => {
        setSearchInput("");
        setAppliedSearch("");
        if (activeSubTab === "warnings") {
            loadWarnings(0, "");
        } else {
            loadBans(0, "");
        }
    };

    const handleJumpSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const parsed = Number.parseInt(jumpInput, 10);
        if (Number.isNaN(parsed)) return;
        goToPage(parsed - 1);
        setJumpInput("");
    };

    const handleConfirmRemoveWarning = () => {
        if (!confirmWarning) return;
        startTransition(async () => {
            const res = await removeWarning(serverId, confirmWarning.id);
            if (!res.success) {
                showFeedback("err", res.message || "Gagal menghapus warning.");
                return;
            }
            setConfirmWarning(null);
            showFeedback("ok", t.removedOk);
            const nextPage = warnings.length === 1 && warningsPage > 0 ? warningsPage - 1 : warningsPage;
            loadWarnings(nextPage, appliedSearch);
        });
    };

    const handleConfirmUnban = () => {
        if (!confirmBan) return;
        startTransition(async () => {
            const res = await unbanMember(serverId, confirmBan.userId);
            if (!res.success) {
                showFeedback("err", res.message || "Gagal melakukan unban.");
                return;
            }
            setConfirmBan(null);
            showFeedback("ok", t.unbannedOk);
            const nextPage = bans.length === 1 && bansPage > 0 ? bansPage - 1 : bansPage;
            loadBans(nextPage, appliedSearch);
        });
    };

    const rangeStart = totalItems === 0 ? 0 : currentPage * PAGE_SIZE + 1;
    const rangeEnd = totalItems === 0 ? 0 : currentPage * PAGE_SIZE + currentCount;
    const pageNumbers = buildPageNumbers(currentPage, totalPages);

    return (
        <div className="space-y-5 font-mono text-xs">
            {/* Sub-Tab Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#0c0a0f] border border-neutral-800 p-3 rounded-xl">
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => handleSwitchTab("warnings")}
                        className={`px-3.5 py-2 rounded-lg text-[11px] font-bold uppercase flex items-center gap-2 transition-all cursor-pointer ${
                            activeSubTab === "warnings"
                                ? "bg-amber-500/15 border border-amber-500/40 text-amber-300"
                                : "bg-neutral-900 border border-neutral-800 text-gray-400 hover:text-white"
                        }`}
                    >
                        <BsExclamationTriangle /> {t.warningsTab}
                        {warningsLoaded && (
                            <span className="px-1.5 py-0.5 rounded bg-neutral-950/80 text-[10px]">{warningsTotal}</span>
                        )}
                    </button>
                    <button
                        type="button"
                        onClick={() => handleSwitchTab("bans")}
                        className={`px-3.5 py-2 rounded-lg text-[11px] font-bold uppercase flex items-center gap-2 transition-all cursor-pointer ${
                            activeSubTab === "bans"
                                ? "bg-red-500/15 border border-red-500/40 text-red-300"
                                : "bg-neutral-900 border border-neutral-800 text-gray-400 hover:text-white"
                        }`}
                    >
                        <BsSlashCircle /> {t.bansTab}
                        {bansLoaded && (
                            <span className="px-1.5 py-0.5 rounded bg-neutral-950/80 text-[10px]">{bansTotal}</span>
                        )}
                    </button>
                </div>

                <span className="text-[10px] text-gray-500 px-2">
                    {activeSubTab === "warnings" ? t.sourceDb : t.sourceDiscord}
                </span>
            </div>

            {feedback && (
                <div
                    className={`px-4 py-3 rounded-xl border text-xs flex items-center gap-2 ${
                        feedback.type === "ok"
                            ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-300"
                            : "bg-red-950/60 border-red-500/40 text-red-300"
                    }`}
                >
                    {feedback.type === "ok" ? <BsCheckCircle /> : <BsXCircle />}
                    <span>{feedback.msg}</span>
                </div>
            )}

            {/* Search & Refresh */}
            <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                    <BsSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-xs" />
                    <input
                        type="text"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder={t.searchPlaceholder}
                        className="w-full bg-[#0c0a0f] border border-neutral-800 rounded-xl pl-9 pr-8 py-2.5 text-xs text-white focus:outline-none focus:border-red-500/50"
                    />
                    {(searchInput || appliedSearch) && (
                        <button
                            type="button"
                            onClick={handleClearSearch}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white cursor-pointer"
                            aria-label="Clear search"
                        >
                            <BsX className="text-base" />
                        </button>
                    )}
                </div>
                <button
                    type="submit"
                    disabled={isPending}
                    className="px-4 py-2.5 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-red-300 text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                    {t.searchBtn}
                </button>
                <button
                    type="button"
                    onClick={() => (activeSubTab === "warnings" ? loadWarnings(currentPage, appliedSearch) : loadBans(currentPage, appliedSearch))}
                    disabled={isPending}
                    className="px-4 py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-gray-300 hover:text-white text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                    <BsArrowClockwise className={isPending ? "animate-spin" : ""} /> {t.refresh}
                </button>
            </form>

            {activeSubTab === "bans" && !auditLogAvailable && bansLoaded && !bansError && (
                <div className="px-4 py-3 rounded-xl bg-amber-950/30 border border-amber-500/30 text-amber-200/90 text-[11px] flex items-start gap-2.5 font-sans">
                    <BsInfoCircle className="mt-0.5 shrink-0 text-amber-400" />
                    <span>{t.auditNote}</span>
                </div>
            )}

            {/* Content Table */}
            <div className="bg-[#0c0a0f] border border-neutral-800 rounded-xl overflow-hidden">
                {activeSubTab === "warnings" ? (
                    warningsError ? (
                        <div className="p-8 text-center text-red-400 text-xs">{warningsError}</div>
                    ) : !warningsLoaded || isPending ? (
                        <div className="p-10 text-center text-gray-500 text-xs">{t.loading}</div>
                    ) : warnings.length === 0 ? (
                        <div className="p-10 text-center text-gray-500 text-xs">{t.emptyWarnings}</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-neutral-950/60 border-b border-neutral-800 text-[10px] uppercase text-gray-400">
                                        <th className="py-3 px-4">{t.member}</th>
                                        <th className="py-3 px-4">{t.reason}</th>
                                        <th className="py-3 px-4">{t.issuedBy}</th>
                                        <th className="py-3 px-4 whitespace-nowrap">{t.date}</th>
                                        <th className="py-3 px-4 text-right">{t.actions}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-neutral-900 text-[11px]">
                                    {warnings.map((w) => (
                                        <tr key={w.id} className="hover:bg-neutral-900/35">
                                            <td className="py-3 px-4">
                                                <div className="flex items-center gap-2.5">
                                                    <img src={w.avatar} alt="" className="w-7 h-7 rounded-full border border-neutral-800 bg-neutral-950 shrink-0" />
                                                    <div>
                                                        <div className="text-white font-semibold">{w.username}</div>
                                                        <div className="text-[10px] text-gray-500">{w.userId}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-3 px-4 text-gray-300 font-sans max-w-xs break-words">
                                                {w.reason || t.noReason}
                                            </td>
                                            <td className="py-3 px-4">
                                                <div className="text-amber-300">{w.moderatorUsername}</div>
                                                <div className="text-[10px] text-gray-500">{w.moderatorId}</div>
                                            </td>
                                            <td className="py-3 px-4 text-gray-400 whitespace-nowrap">
                                                {formatDateTime(w.createdAt, lang, t.unknown)}
                                            </td>
                                            <td className="py-3 px-4 text-right whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() => setConfirmWarning(w)}
                                                    disabled={isPending}
                                                    className="px-2.5 py-1.5 rounded-lg bg-red-950/60 hover:bg-red-900 border border-red-500/30 text-red-300 text-[10px] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                                >
                                                    <BsTrash /> {t.removeWarningBtn}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )
                ) : bansError ? (
                    <div className="p-8 text-center text-red-400 text-xs">{bansError}</div>
                ) : !bansLoaded || isPending ? (
                    <div className="p-10 text-center text-gray-500 text-xs">{t.loading}</div>
                ) : bans.length === 0 ? (
                    <div className="p-10 text-center text-gray-500 text-xs">{t.emptyBans}</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-neutral-950/60 border-b border-neutral-800 text-[10px] uppercase text-gray-400">
                                    <th className="py-3 px-4">{t.member}</th>
                                    <th className="py-3 px-4">{t.reason}</th>
                                    <th className="py-3 px-4">{t.issuedBy}</th>
                                    <th className="py-3 px-4 whitespace-nowrap">{t.date}</th>
                                    <th className="py-3 px-4 text-right">{t.actions}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-900 text-[11px]">
                                {bans.map((b) => (
                                    <tr key={b.userId} className="hover:bg-neutral-900/35">
                                        <td className="py-3 px-4">
                                            <div className="flex items-center gap-2.5">
                                                <img src={b.avatar} alt="" className="w-7 h-7 rounded-full border border-neutral-800 bg-neutral-950 shrink-0" />
                                                <div>
                                                    <div className="text-white font-semibold">{b.username}</div>
                                                    <div className="text-[10px] text-gray-500">{b.userId}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-3 px-4 text-gray-300 font-sans max-w-xs break-words">
                                            {b.reason || t.noReason}
                                        </td>
                                        <td className="py-3 px-4">
                                            {b.moderatorUsername ? (
                                                <>
                                                    <div className="text-red-300">{b.moderatorUsername}</div>
                                                    <div className="text-[10px] text-gray-500">{b.moderatorId}</div>
                                                </>
                                            ) : (
                                                <span className="text-gray-500 italic">{t.unknown}</span>
                                            )}
                                        </td>
                                        <td className="py-3 px-4 text-gray-400 whitespace-nowrap">
                                            {formatDateTime(b.bannedAt, lang, t.unknown)}
                                        </td>
                                        <td className="py-3 px-4 text-right whitespace-nowrap">
                                            <button
                                                type="button"
                                                onClick={() => setConfirmBan(b)}
                                                disabled={isPending}
                                                className="px-2.5 py-1.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-900 border border-emerald-500/30 text-emerald-300 text-[10px] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                            >
                                                <BsUnlock /> {t.unbanBtn}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Pagination Bar */}
                <div className="px-4 py-3 border-t border-neutral-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-neutral-950/30">
                    <span className="text-[11px] text-gray-500">
                        {t.showing} <span className="text-gray-200">{rangeStart}–{rangeEnd}</span> {t.of}{" "}
                        <span className="text-gray-200">{totalItems}</span>
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                onClick={() => goToPage(currentPage - 1)}
                                disabled={currentPage <= 0 || isPending}
                                className="p-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-gray-400 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                            >
                                <BsChevronLeft />
                            </button>

                            {pageNumbers.map((p, idx) =>
                                p === "ellipsis" ? (
                                    <span key={`el-${idx}`} className="px-1.5 text-gray-600">…</span>
                                ) : (
                                    <button
                                        key={p}
                                        type="button"
                                        onClick={() => goToPage(p)}
                                        disabled={isPending}
                                        className={`min-w-[28px] h-7 px-2 rounded-lg text-[11px] border transition-colors cursor-pointer ${
                                            p === currentPage
                                                ? "bg-red-600/25 border-red-500/50 text-red-200 font-bold"
                                                : "bg-neutral-900 border-neutral-800 text-gray-400 hover:text-white"
                                        }`}
                                    >
                                        {p + 1}
                                    </button>
                                )
                            )}

                            <button
                                type="button"
                                onClick={() => goToPage(currentPage + 1)}
                                disabled={currentPage + 1 >= totalPages || isPending}
                                className="p-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-gray-400 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                            >
                                <BsChevronRight />
                            </button>
                        </div>

                        {totalPages > 1 && (
                            <form onSubmit={handleJumpSubmit} className="flex items-center gap-1.5 pl-2 border-l border-neutral-800">
                                <span className="text-[10px] text-gray-500">{t.jumpTo}</span>
                                <input
                                    type="number"
                                    min={1}
                                    max={totalPages}
                                    value={jumpInput}
                                    onChange={(e) => setJumpInput(e.target.value)}
                                    placeholder={String(currentPage + 1)}
                                    className="w-14 bg-neutral-900 border border-neutral-800 rounded-lg px-2 py-1 text-[11px] text-white text-center focus:outline-none focus:border-red-500/50"
                                />
                                <button
                                    type="submit"
                                    disabled={isPending || !jumpInput}
                                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-[10px] text-gray-200 cursor-pointer disabled:opacity-40"
                                >
                                    {t.go}
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            </div>

            {/* Confirm Remove Warning Modal */}
            {confirmWarning && (
                <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
                    <div className="w-full max-w-sm bg-[#0c0a0f] border border-red-500/30 rounded-2xl p-6 space-y-4">
                        <h3 className="text-sm font-bold text-red-400">{t.confirmRemoveTitle}</h3>
                        <p className="text-xs text-gray-400 font-sans">
                            {t.confirmRemoveDesc}{" "}
                            <span className="text-white font-mono">({confirmWarning.username})</span>
                        </p>
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setConfirmWarning(null)}
                                className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs text-gray-200 cursor-pointer"
                            >
                                {t.cancel}
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmRemoveWarning}
                                disabled={isPending}
                                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-xs text-white font-bold cursor-pointer"
                            >
                                {t.confirmDelete}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Confirm Unban Modal */}
            {confirmBan && (
                <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
                    <div className="w-full max-w-sm bg-[#0c0a0f] border border-emerald-500/30 rounded-2xl p-6 space-y-4">
                        <h3 className="text-sm font-bold text-emerald-400">{t.confirmUnbanTitle}</h3>
                        <p className="text-xs text-gray-400 font-sans">
                            {t.confirmUnbanDesc}{" "}
                            <span className="text-white font-mono">({confirmBan.username})</span>
                        </p>
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setConfirmBan(null)}
                                className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs text-gray-200 cursor-pointer"
                            >
                                {t.cancel}
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmUnban}
                                disabled={isPending}
                                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs text-black font-bold cursor-pointer"
                            >
                                {t.confirmUnban}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
