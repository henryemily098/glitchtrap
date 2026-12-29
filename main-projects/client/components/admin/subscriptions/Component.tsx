"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
    giveSubscriptionAction,
    updateSubscriptionAction,
    deleteSubscriptionAction,
    fetchSubscriptionsAction
} from "./actions";
import {
    BsArrowLeft,
    BsAward,
    BsGift,
    BsSearch,
    BsPencilSquare,
    BsTrash,
    BsCheckCircle,
    BsXCircle,
    BsClockHistory,
    BsInfinity,
    BsPlusCircle,
    BsShieldLock
} from "react-icons/bs";

const OWNER_DISCORD_ID = "452264675099541505";

export interface SubscriptionItem {
    id: number;
    targetType: "GUILD" | "USER";
    targetId: string;
    plan: string;
    status: string;
    effectiveStatus: string;
    source: string;
    startsAt: string | null;
    expiresAt: string | null;
    lifetime: boolean;
    grantedBy: string | null;
    note: string | null;
    createdAt: string | null;
    updatedAt: string | null;
}

export interface SubscriptionSummary {
    total: number;
    active: number;
    lifetime: number;
    expired: number;
    revoked: number;
}

interface Props {
    user?: {
        id: string;
        username: string;
        avatar: string;
        role?: string;
    } | null;
    initialLang?: "en" | "id";
    initialSubscriptions?: SubscriptionItem[];
    initialSummary?: SubscriptionSummary;
}

const DEFAULT_SUMMARY: SubscriptionSummary = {
    total: 0,
    active: 0,
    lifetime: 0,
    expired: 0,
    revoked: 0
};

const TEXT = {
    en: {
        forbiddenTitle: "403 // ACCESS FORBIDDEN",
        forbiddenDesc: "Only Owner and Admin roles can manage subscriptions.",
        backAdmin: "Back to Admin Dashboard",
        badge: "SUBSCRIPTION_MANAGER // FOUNDATION",
        title: "Manage All Subscriptions",
        subtitle: "Grant, inspect, extend, or revoke subscriptions. Feature gating is not applied yet.",
        stats: {
            total: "Total Records",
            active: "Active",
            lifetime: "Lifetime",
            inactive: "Expired / Revoked"
        },
        giveTitle: "Give Subscription",
        targetType: "Target Type",
        targetId: "Discord ID (Guild / User)",
        plan: "Plan",
        source: "Source",
        duration: "Duration",
        customDate: "Custom Expiry Date",
        note: "Note (optional)",
        notePlaceholder: "e.g. Giveaway winner, beta tester, manual invoice...",
        giveBtn: "Give Subscription",
        searchPlaceholder: "Search ID, plan, source, or note...",
        filterStatus: "All Status",
        filterType: "All Targets",
        empty: "No subscriptions found.",
        lifetimeLabel: "Lifetime",
        extend30: "+30d",
        edit: "Edit",
        revoke: "Revoke",
        reactivate: "Activate",
        delete: "Delete",
        cancel: "Cancel",
        save: "Save Changes",
        editModalTitle: "Edit Subscription",
        deleteModalTitle: "Delete Subscription?",
        deleteModalDesc: "This will permanently delete the subscription record.",
        confirmDelete: "Delete Permanently"
    },
    id: {
        forbiddenTitle: "403 // AKSES DITOLAK",
        forbiddenDesc: "Hanya role Owner dan Admin yang dapat mengelola subscription.",
        backAdmin: "Kembali ke Dashboard Admin",
        badge: "SUBSCRIPTION_MANAGER // FOUNDATION",
        title: "Kelola Semua Subscription",
        subtitle: "Berikan, pantau, perpanjang, atau cabut langganan. Belum di-apply ke fitur bot/dashboard mana pun.",
        stats: {
            total: "Total Data",
            active: "Aktif",
            lifetime: "Lifetime",
            inactive: "Expired / Dicabut"
        },
        giveTitle: "Berikan Subscription (Give)",
        targetType: "Tipe Target",
        targetId: "Discord ID (Server / User)",
        plan: "Paket (Plan)",
        source: "Sumber",
        duration: "Durasi",
        customDate: "Tanggal Kedaluwarsa",
        note: "Catatan (opsional)",
        notePlaceholder: "cth: Pemenang giveaway, tester, pembayaran manual...",
        giveBtn: "Berikan Subscription",
        searchPlaceholder: "Cari ID, plan, sumber, atau catatan...",
        filterStatus: "Semua Status",
        filterType: "Semua Tipe",
        empty: "Belum ada data subscription.",
        lifetimeLabel: "Lifetime",
        extend30: "+30h",
        edit: "Edit",
        revoke: "Cabut",
        reactivate: "Aktifkan",
        delete: "Hapus",
        cancel: "Batal",
        save: "Simpan Perubahan",
        editModalTitle: "Edit Subscription",
        deleteModalTitle: "Hapus Subscription?",
        deleteModalDesc: "Data subscription ini akan dihapus permanen dari database.",
        confirmDelete: "Ya, Hapus"
    }
};

function formatDate(iso: string | null) {
    if (!iso) return "-";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
    return d.toISOString().slice(0, 10);
}

function statusBadge(effectiveStatus: string) {
    if (effectiveStatus === "active") {
        return "bg-emerald-950/70 border-emerald-500/40 text-emerald-300";
    }
    if (effectiveStatus === "revoked") {
        return "bg-red-950/70 border-red-500/40 text-red-300";
    }
    return "bg-amber-950/70 border-amber-500/40 text-amber-300";
}

function planBadge(plan: string) {
    if (plan === "enterprise") return "bg-amber-950/70 border-amber-500/40 text-amber-300";
    if (plan === "premium") return "bg-purple-950/70 border-purple-500/40 text-purple-300";
    return "bg-blue-950/70 border-blue-500/40 text-blue-300";
}

export default function AdminSubscriptionsComponent({
    user,
    initialLang = "id",
    initialSubscriptions = [],
    initialSummary = DEFAULT_SUMMARY
}: Props) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const t = TEXT[lang];

    const isOwner = user?.id === OWNER_DISCORD_ID;
    const canManage = isOwner || user?.role === "owner" || user?.role === "admin";

    const [items, setItems] = useState<SubscriptionItem[]>(initialSubscriptions);
    const [summary, setSummary] = useState<SubscriptionSummary>(initialSummary);
    const [isPending, startTransition] = useTransition();

    // Give form state
    const [targetType, setTargetType] = useState<"GUILD" | "USER">("GUILD");
    const [targetId, setTargetId] = useState("");
    const [plan, setPlan] = useState("pro");
    const [source, setSource] = useState("manual");
    const [durationOption, setDurationOption] = useState<"7" | "30" | "90" | "365" | "lifetime" | "custom">("30");
    const [customExpiry, setCustomExpiry] = useState("");
    const [note, setNote] = useState("");

    // Filter state
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [typeFilter, setTypeFilter] = useState("ALL");

    // Feedback toast/message
    const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

    // Edit & Delete modals
    const [editing, setEditing] = useState<SubscriptionItem | null>(null);
    const [editPlan, setEditPlan] = useState("pro");
    const [editStatus, setEditStatus] = useState("active");
    const [editSource, setEditSource] = useState("manual");
    const [editLifetime, setEditLifetime] = useState(false);
    const [editExpiry, setEditExpiry] = useState("");
    const [editExtendDays, setEditExtendDays] = useState("");
    const [editNote, setEditNote] = useState("");
    const [deleting, setDeleting] = useState<SubscriptionItem | null>(null);

    const onLanguageChange = (selectedLang: "en" | "id") => {
        setLang(selectedLang);
        document.cookie = `NEXT_LOCALE=${selectedLang}; path=/; max-age=31536000; SameSite=Lax`;
    };

    const showMsg = (type: "ok" | "err", msg: string) => {
        setFeedback({ type, msg });
        setTimeout(() => setFeedback(null), 4000);
    };

    const reloadList = (nextStatus = statusFilter, nextType = typeFilter, nextSearch = search) => {
        startTransition(async () => {
            const res = await fetchSubscriptionsAction({
                status: nextStatus === "all" ? undefined : nextStatus,
                targetType: nextType === "ALL" ? undefined : nextType,
                search: nextSearch.trim() || undefined
            });
            if (res.success && res.subscriptions) {
                setItems(res.subscriptions);
                if (res.summary) setSummary(res.summary);
            } else {
                showMsg("err", res.message || "Failed to load subscriptions.");
            }
        });
    };

    const handleGive = (e: React.FormEvent) => {
        e.preventDefault();
        if (!targetId.trim()) return;

        startTransition(async () => {
            const payload = {
                targetType,
                targetId: targetId.trim(),
                plan,
                source,
                lifetime: durationOption === "lifetime",
                durationDays: ["7", "30", "90", "365"].includes(durationOption) ? Number(durationOption) : undefined,
                expiresAt: durationOption === "custom" ? customExpiry : undefined,
                note: note.trim() || undefined
            };

            const res = await giveSubscriptionAction(payload);
            if (!res.success || !res.subscription) {
                showMsg("err", res.message || "Gagal memberikan subscription.");
                return;
            }

            setItems((prev) => [res.subscription, ...prev]);
            if (res.summary) setSummary(res.summary);
            setTargetId("");
            setNote("");
            setCustomExpiry("");
            showMsg("ok", `Subscription ${plan.toUpperCase()} diberikan ke ${targetType} ${payload.targetId}.`);
        });
    };

    const handleQuickExtend = (item: SubscriptionItem, days: number) => {
        startTransition(async () => {
            const res = await updateSubscriptionAction(item.id, { extendDays: days });
            if (!res.success || !res.subscription) {
                showMsg("err", res.message || "Gagal memperpanjang.");
                return;
            }
            setItems((prev) => prev.map((it) => (it.id === item.id ? res.subscription : it)));
            if (res.summary) setSummary(res.summary);
            showMsg("ok", `Subscription #${item.id} diperpanjang +${days} hari.`);
        });
    };

    const handleToggleRevoke = (item: SubscriptionItem) => {
        const nextStatus = item.status === "revoked" ? "active" : "revoked";
        startTransition(async () => {
            const res = await updateSubscriptionAction(item.id, { status: nextStatus });
            if (!res.success || !res.subscription) {
                showMsg("err", res.message || "Gagal mengubah status.");
                return;
            }
            setItems((prev) => prev.map((it) => (it.id === item.id ? res.subscription : it)));
            if (res.summary) setSummary(res.summary);
            showMsg("ok", `Subscription #${item.id} diubah menjadi ${nextStatus}.`);
        });
    };

    const openEdit = (item: SubscriptionItem) => {
        setEditing(item);
        setEditPlan(item.plan);
        setEditStatus(item.status);
        setEditSource(item.source);
        setEditLifetime(item.lifetime);
        setEditExpiry(item.expiresAt ? item.expiresAt.slice(0, 10) : "");
        setEditExtendDays("");
        setEditNote(item.note || "");
    };

    const handleSaveEdit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editing) return;
        startTransition(async () => {
            const res = await updateSubscriptionAction(editing.id, {
                plan: editPlan,
                status: editStatus,
                source: editSource,
                lifetime: editLifetime,
                expiresAt: !editLifetime && editExpiry ? editExpiry : undefined,
                extendDays: !editLifetime && editExtendDays ? Number(editExtendDays) : undefined,
                note: editNote
            });
            if (!res.success || !res.subscription) {
                showMsg("err", res.message || "Gagal menyimpan perubahan.");
                return;
            }
            setItems((prev) => prev.map((it) => (it.id === editing.id ? res.subscription : it)));
            if (res.summary) setSummary(res.summary);
            setEditing(null);
            showMsg("ok", `Subscription #${editing.id} berhasil diperbarui.`);
        });
    };

    const handleConfirmDelete = () => {
        if (!deleting) return;
        startTransition(async () => {
            const res = await deleteSubscriptionAction(deleting.id);
            if (!res.success) {
                showMsg("err", res.message || "Gagal menghapus.");
                return;
            }
            setItems((prev) => prev.filter((it) => it.id !== deleting.id));
            if (res.summary) setSummary(res.summary);
            setDeleting(null);
            showMsg("ok", `Subscription #${deleting.id} berhasil dihapus.`);
        });
    };

    if (!canManage) {
        return (
            <div className="min-h-screen bg-[#060409] text-gray-200 flex flex-col">
                <Navbar user={user} currentLang={lang} onLanguageChange={onLanguageChange} />
                <main className="flex-1 flex items-center justify-center p-6">
                    <div className="max-w-md w-full bg-[#0c0a0f] border border-red-500/30 rounded-2xl p-8 text-center space-y-4">
                        <BsShieldLock className="text-4xl text-red-400 mx-auto" />
                        <h1 className="text-xl font-bold font-mono text-red-400">{t.forbiddenTitle}</h1>
                        <p className="text-sm text-gray-400">{t.forbiddenDesc}</p>
                        <Link
                            href="/admin"
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-sm"
                        >
                            <BsArrowLeft /> {t.backAdmin}
                        </Link>
                    </div>
                </main>
                <Footer currentLang={lang} />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#060409] text-gray-200 flex flex-col">
            <Navbar user={user} currentLang={lang} onLanguageChange={onLanguageChange} />

            <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16 space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-neutral-800 pb-5">
                    <div className="space-y-1.5">
                        <Link href="/admin" className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-purple-400 transition-colors">
                            <BsArrowLeft /> {t.backAdmin}
                        </Link>
                        <div className="text-[10px] font-mono tracking-widest text-amber-400 uppercase">{t.badge}</div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
                            <BsAward className="text-amber-400" /> {t.title}
                        </h1>
                        <p className="text-xs text-gray-400">{t.subtitle}</p>
                    </div>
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

                {/* Summary Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-[#0c0a0f] border border-neutral-800 rounded-xl p-5 space-y-1">
                        <div className="text-[11px] text-gray-400">{t.stats.total}</div>
                        <div className="text-2xl font-extrabold font-mono text-white">{summary.total}</div>
                    </div>
                    <div className="bg-[#0c0a0f] border border-emerald-500/20 rounded-xl p-5 space-y-1">
                        <div className="text-[11px] text-emerald-400">{t.stats.active}</div>
                        <div className="text-2xl font-extrabold font-mono text-white">{summary.active}</div>
                    </div>
                    <div className="bg-[#0c0a0f] border border-purple-500/20 rounded-xl p-5 space-y-1">
                        <div className="text-[11px] text-purple-400 flex items-center gap-1"><BsInfinity /> {t.stats.lifetime}</div>
                        <div className="text-2xl font-extrabold font-mono text-white">{summary.lifetime}</div>
                    </div>
                    <div className="bg-[#0c0a0f] border border-amber-500/20 rounded-xl p-5 space-y-1">
                        <div className="text-[11px] text-amber-400 flex items-center gap-1"><BsClockHistory /> {t.stats.inactive}</div>
                        <div className="text-2xl font-extrabold font-mono text-white">{summary.expired + summary.revoked}</div>
                    </div>
                </div>

                {/* Give Subscription Form */}
                <form onSubmit={handleGive} className="bg-[#0c0a0f] border border-amber-500/25 rounded-xl p-5 space-y-4">
                    <h2 className="text-sm font-bold text-amber-400 flex items-center gap-2 border-b border-neutral-800 pb-3">
                        <BsGift /> {t.giveTitle}
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                        <div className="space-y-1">
                            <label className="text-[11px] text-gray-400">{t.targetType}</label>
                            <select
                                value={targetType}
                                onChange={(e) => setTargetType(e.target.value as "GUILD" | "USER")}
                                className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                            >
                                <option value="GUILD">GUILD (Server)</option>
                                <option value="USER">USER (Akun)</option>
                            </select>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[11px] text-gray-400">{t.targetId}</label>
                            <input
                                type="text"
                                required
                                value={targetId}
                                onChange={(e) => setTargetId(e.target.value)}
                                placeholder="e.g. 772740285221699624"
                                className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2.5 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-[11px] text-gray-400">{t.plan}</label>
                            <select
                                value={plan}
                                onChange={(e) => setPlan(e.target.value)}
                                className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                            >
                                <option value="pro">Pro</option>
                                <option value="premium">Premium</option>
                                <option value="enterprise">Enterprise</option>
                            </select>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[11px] text-gray-400">{t.source}</label>
                            <select
                                value={source}
                                onChange={(e) => setSource(e.target.value)}
                                className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                            >
                                <option value="manual">Manual</option>
                                <option value="giveaway">Giveaway</option>
                                <option value="promo">Promo</option>
                                <option value="payment">Payment</option>
                            </select>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[11px] text-gray-400">{t.duration}</label>
                            <select
                                value={durationOption}
                                onChange={(e) => setDurationOption(e.target.value as any)}
                                className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                            >
                                <option value="7">7 Hari</option>
                                <option value="30">30 Hari</option>
                                <option value="90">90 Hari</option>
                                <option value="365">365 Hari</option>
                                <option value="lifetime">Lifetime</option>
                                <option value="custom">Custom Date</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
                        {durationOption === "custom" && (
                            <div className="lg:col-span-3 space-y-1">
                                <label className="text-[11px] text-gray-400">{t.customDate}</label>
                                <input
                                    type="date"
                                    required
                                    value={customExpiry}
                                    onChange={(e) => setCustomExpiry(e.target.value)}
                                    className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                                />
                            </div>
                        )}
                        <div className={`${durationOption === "custom" ? "lg:col-span-6" : "lg:col-span-9"} space-y-1`}>
                            <label className="text-[11px] text-gray-400">{t.note}</label>
                            <input
                                type="text"
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                placeholder={t.notePlaceholder}
                                className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                            />
                        </div>
                        <div className="lg:col-span-3">
                            <button
                                type="submit"
                                disabled={isPending}
                                className="w-full px-4 py-2.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-black font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer text-xs"
                            >
                                <BsPlusCircle /> {t.giveBtn}
                            </button>
                        </div>
                    </div>
                </form>

                {/* Filter Bar + Table */}
                <div className="bg-[#0c0a0f] border border-neutral-800 rounded-xl p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="relative flex-1">
                            <BsSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-xs" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") reloadList(statusFilter, typeFilter, search);
                                }}
                                placeholder={t.searchPlaceholder}
                                className="w-full bg-neutral-900 border border-neutral-800 rounded-xl pl-8 pr-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
                            />
                        </div>
                        <select
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                reloadList(e.target.value, typeFilter, search);
                            }}
                            className="bg-neutral-900 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white"
                        >
                            <option value="all">{t.filterStatus}</option>
                            <option value="active">Active</option>
                            <option value="expired">Expired</option>
                            <option value="revoked">Revoked</option>
                        </select>
                        <select
                            value={typeFilter}
                            onChange={(e) => {
                                setTypeFilter(e.target.value);
                                reloadList(statusFilter, e.target.value, search);
                            }}
                            className="bg-neutral-900 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white"
                        >
                            <option value="ALL">{t.filterType}</option>
                            <option value="GUILD">GUILD</option>
                            <option value="USER">USER</option>
                        </select>
                        <button
                            type="button"
                            onClick={() => reloadList(statusFilter, typeFilter, search)}
                            disabled={isPending}
                            className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold cursor-pointer"
                        >
                            Filter
                        </button>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-neutral-800 text-[11px] font-mono uppercase text-gray-400">
                                    <th className="py-3 px-2">#</th>
                                    <th className="py-3 px-2">Target</th>
                                    <th className="py-3 px-2">Plan</th>
                                    <th className="py-3 px-2">Status</th>
                                    <th className="py-3 px-2">Source</th>
                                    <th className="py-3 px-2">Expires</th>
                                    <th className="py-3 px-2">Note</th>
                                    <th className="py-3 px-2 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-800/70 text-xs">
                                {items.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="py-10 text-center text-gray-500">
                                            {t.empty}
                                        </td>
                                    </tr>
                                ) : (
                                    items.map((item) => (
                                        <tr key={item.id} className="hover:bg-neutral-900/40">
                                            <td className="py-3 px-2 font-mono text-gray-500">{item.id}</td>
                                            <td className="py-3 px-2">
                                                <div className="text-[10px] font-mono text-gray-400">{item.targetType}</div>
                                                <div className="font-mono text-white">{item.targetId}</div>
                                            </td>
                                            <td className="py-3 px-2">
                                                <span className={`px-2 py-0.5 rounded-full border text-[10px] font-mono uppercase ${planBadge(item.plan)}`}>
                                                    {item.plan}
                                                </span>
                                            </td>
                                            <td className="py-3 px-2">
                                                <span className={`px-2 py-0.5 rounded-full border text-[10px] font-mono uppercase ${statusBadge(item.effectiveStatus)}`}>
                                                    {item.effectiveStatus}
                                                </span>
                                            </td>
                                            <td className="py-3 px-2 text-gray-300 font-mono text-[11px]">{item.source}</td>
                                            <td className="py-3 px-2 font-mono text-gray-300">
                                                {item.lifetime ? (
                                                    <span className="inline-flex items-center gap-1 text-purple-300">
                                                        <BsInfinity /> {t.lifetimeLabel}
                                                    </span>
                                                ) : (
                                                    formatDate(item.expiresAt)
                                                )}
                                            </td>
                                            <td className="py-3 px-2 text-gray-400 max-w-[200px] truncate" title={item.note || ""}>
                                                {item.note || "-"}
                                            </td>
                                            <td className="py-3 px-2 text-right whitespace-nowrap space-x-1.5">
                                                {!item.lifetime && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleQuickExtend(item, 30)}
                                                        disabled={isPending}
                                                        className="px-2 py-1 rounded bg-emerald-950/70 hover:bg-emerald-900 border border-emerald-500/30 text-emerald-300 text-[10px] cursor-pointer"
                                                    >
                                                        {t.extend30}
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => openEdit(item)}
                                                    className="px-2 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-gray-200 text-[10px] cursor-pointer inline-flex items-center gap-1"
                                                >
                                                    <BsPencilSquare /> {t.edit}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleRevoke(item)}
                                                    disabled={isPending}
                                                    className={`px-2 py-1 rounded border text-[10px] cursor-pointer ${
                                                        item.status === "revoked"
                                                            ? "bg-emerald-950/70 border-emerald-500/30 text-emerald-300"
                                                            : "bg-amber-950/70 border-amber-500/30 text-amber-300"
                                                    }`}
                                                >
                                                    {item.status === "revoked" ? t.reactivate : t.revoke}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setDeleting(item)}
                                                    className="px-2 py-1 rounded bg-red-950/70 hover:bg-red-900 border border-red-500/30 text-red-300 text-[10px] cursor-pointer"
                                                >
                                                    <BsTrash />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </main>

            {/* Edit Modal */}
            {editing && (
                <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
                    <form onSubmit={handleSaveEdit} className="w-full max-w-md bg-[#0c0a0f] border border-neutral-700 rounded-2xl p-6 space-y-4">
                        <h3 className="text-base font-bold text-white">
                            {t.editModalTitle} #{editing.id}
                        </h3>
                        <div className="text-xs font-mono text-gray-400">
                            {editing.targetType} / {editing.targetId}
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <label className="text-[11px] text-gray-400">{t.plan}</label>
                                <select
                                    value={editPlan}
                                    onChange={(e) => setEditPlan(e.target.value)}
                                    className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2 text-xs text-white"
                                >
                                    <option value="pro">Pro</option>
                                    <option value="premium">Premium</option>
                                    <option value="enterprise">Enterprise</option>
                                </select>
                            </div>
                            <div className="space-y-1">
                                <label className="text-[11px] text-gray-400">Status</label>
                                <select
                                    value={editStatus}
                                    onChange={(e) => setEditStatus(e.target.value)}
                                    className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2 text-xs text-white"
                                >
                                    <option value="active">Active</option>
                                    <option value="revoked">Revoked</option>
                                    <option value="expired">Expired</option>
                                </select>
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[11px] text-gray-400">{t.source}</label>
                            <select
                                value={editSource}
                                onChange={(e) => setEditSource(e.target.value)}
                                className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2 text-xs text-white"
                            >
                                <option value="manual">Manual</option>
                                <option value="giveaway">Giveaway</option>
                                <option value="promo">Promo</option>
                                <option value="payment">Payment</option>
                            </select>
                        </div>

                        <label className="flex items-center gap-2 text-xs text-gray-300">
                            <input
                                type="checkbox"
                                checked={editLifetime}
                                onChange={(e) => setEditLifetime(e.target.checked)}
                            />
                            Lifetime
                        </label>

                        {!editLifetime && (
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-[11px] text-gray-400">{t.customDate}</label>
                                    <input
                                        type="date"
                                        value={editExpiry}
                                        onChange={(e) => setEditExpiry(e.target.value)}
                                        className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2 text-xs text-white"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[11px] text-gray-400">Extend (+days)</label>
                                    <input
                                        type="number"
                                        min={1}
                                        value={editExtendDays}
                                        onChange={(e) => setEditExtendDays(e.target.value)}
                                        placeholder="e.g. 30"
                                        className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2 text-xs text-white"
                                    />
                                </div>
                            </div>
                        )}

                        <div className="space-y-1">
                            <label className="text-[11px] text-gray-400">{t.note}</label>
                            <textarea
                                rows={2}
                                value={editNote}
                                onChange={(e) => setEditNote(e.target.value)}
                                className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2 text-xs text-white"
                            />
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setEditing(null)}
                                className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs text-gray-200 cursor-pointer"
                            >
                                {t.cancel}
                            </button>
                            <button
                                type="submit"
                                disabled={isPending}
                                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs text-black font-bold cursor-pointer"
                            >
                                {t.save}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Delete Modal */}
            {deleting && (
                <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
                    <div className="w-full max-w-sm bg-[#0c0a0f] border border-red-500/30 rounded-2xl p-6 space-y-4">
                        <h3 className="text-base font-bold text-red-400">{t.deleteModalTitle}</h3>
                        <p className="text-xs text-gray-400">
                            {t.deleteModalDesc} <span className="font-mono text-white">#{deleting.id} ({deleting.targetId})</span>
                        </p>
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setDeleting(null)}
                                className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs text-gray-200 cursor-pointer"
                            >
                                {t.cancel}
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmDelete}
                                disabled={isPending}
                                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-xs text-white font-bold cursor-pointer"
                            >
                                {t.confirmDelete}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <Footer currentLang={lang} />
        </div>
    );
}
