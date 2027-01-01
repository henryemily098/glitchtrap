"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Article, LocalizedText } from "@/data/dummy_articles";
import { assignStaffAction, revokeStaffAction, deleteArticleAction } from "./actions";
import { 
    BsServer, 
    BsPeople, 
    BsJournalPlus, 
    BsShieldCheck, 
    BsTerminal, 
    BsDatabase, 
    BsLightningCharge,
    BsArrowUpRight,
    BsFileText,
    BsPencilSquare,
    BsDiscord,
    BsTrash,
    BsExclamationTriangle,
    BsEye,
    BsGraphUp,
    BsShieldLock,
    BsArrowLeft,
    BsPersonPlus,
    BsShieldShaded,
    BsAward,
    BsCheckCircle
} from "react-icons/bs";

const OWNER_DISCORD_ID = "452264675099541505";

export type AdminRole = "owner" | "admin" | "developer" | "content_writer" | "moderator" | "analyst";

interface AdminUser {
    id: string;
    username: string;
    avatar: string;
    role: AdminRole;
    assignedAt: string;
}

interface AdminDashboardProps {
    user?: {
        id: string;
        username: string;
        avatar: string;
        role?: AdminRole | string;
    } | null;
    initialLang?: "en" | "id";
    initialStats?: { totalServers: number; totalUsers: number; botOnline: boolean; botPingMs: number; totalArticles: number };
    initialArticles?: Article[];
    initialStaff?: AdminUser[];
}

const DEFAULT_STATS = { totalServers: 0, totalUsers: 0, botOnline: false, botPingMs: 0, totalArticles: 0 };

const VALID_ROLES: AdminRole[] = ["owner", "admin", "developer", "content_writer", "moderator", "analyst"];

const TRANSLATIONS = {
    en: {
        forbiddenTitle: "403 // ACCESS FORBIDDEN",
        forbiddenDesc: "Access Denied. Your Discord account lacks the required privileges to view the Administrator Control Center.",
        backToHome: "Return to Home",
        povLabel: "POV Switcher (Owner/Admin View):",
        adminBadge: "ADMIN_CONTROL_CENTER // V2.0",
        adminTitle: "Administrator Dashboard",
        createArticleBtn: "Create Article / Patch",
        staffManager: {
            title: "Access Control & Role Promotion",
            assignBtn: "Promote / Assign Role",
            discordIdPlaceholder: "Discord User ID (e.g. 1234567890)",
            usernamePlaceholder: "Username",
            roleSelect: "Select Assign Role",
            staffList: "Assigned Staff List",
            revokeBtn: "Revoke Role"
        },
        stats: {
            servers: "Total Active Servers",
            users: "Total Bot Users",
            botStatus: "Discord Bot Status",
            articles: "Total Articles & Patches",
            cpu: "System CPU Load",
            logsCount: "System Audit Logs Count"
        },
        modules: {
            title: "Main Management Modules",
            systemOnline: "SYSTEM_ONLINE",
            manageArticlesTitle: "Manage Articles & Patches",
            manageArticlesDesc: "List all articles and edit buttons.",
            manageDbTitle: "Database Management",
            manageDbDesc: "Inspect server data and user tables.",
            manageSubsTitle: "Manage Subscriptions",
            manageSubsDesc: "View, extend, revoke, and give subscriptions."
        },
        quickList: {
            title: "Active Articles List",
            editBtn: "Edit",
            deleteBtn: "Delete",
            empty: "No articles available."
        },
        auditLogs: {
            title: "System Audit Logs",
            by: "By:"
        },
        deleteModal: {
            title: "Confirm Article Deletion",
            cancelBtn: "Cancel",
            confirmBtn: "Yes, Delete Permanently"
        }
    },
    id: {
        forbiddenTitle: "403 // AKSES DITOLAK",
        forbiddenDesc: "Akses Ditolak. Akun Discord Anda tidak memiliki hak akses yang cukup untuk membuka Control Center Administrator.",
        backToHome: "Kembali ke Beranda",
        povLabel: "Pengubah POV (Khusus Owner/Admin):",
        adminBadge: "ADMIN_CONTROL_CENTER // V2.0",
        adminTitle: "Dashboard Administrator",
        createArticleBtn: "Buat Artikel / Patch",
        staffManager: {
            title: "Kontrol Akses & Pengangkatan Admin / Staff",
            assignBtn: "Angkat / Beri Akses Role",
            discordIdPlaceholder: "Discord User ID (cth: 1234567890)",
            usernamePlaceholder: "Username Pengguna",
            roleSelect: "Pilih Role Akses",
            staffList: "Daftar Pengguna Berakses",
            revokeBtn: "Cabut Akses"
        },
        stats: {
            servers: "Total Server Active",
            users: "Total Pengguna Bot",
            botStatus: "Status Bot Discord",
            articles: "Total Artikel & Patch",
            cpu: "Beban CPU Sistem",
            logsCount: "Jumlah Audit Log"
        },
        modules: {
            title: "Modul Manajemen Utama",
            systemOnline: "SYSTEM_ONLINE",
            manageArticlesTitle: "Kelola Artikel & Patch",
            manageArticlesDesc: "Daftar semua artikel dan tombol edit.",
            manageDbTitle: "Manajemen Database",
            manageDbDesc: "Inspeksi data server dan tabel user.",
            manageSubsTitle: "Kelola Subscription",
            manageSubsDesc: "Pantau, perpanjang, cabut, dan berikan subscription."
        },
        quickList: {
            title: "Daftar Artikel Aktif",
            editBtn: "Edit",
            deleteBtn: "Hapus",
            empty: "Belum ada artikel yang tersedia."
        },
        auditLogs: {
            title: "System Audit Logs",
            by: "Oleh:"
        },
        deleteModal: {
            title: "Konfirmasi Hapus Artikel",
            cancelBtn: "Batal",
            confirmBtn: "Ya, Hapus Permanen"
        }
    }
};

const RECENT_LOGS = [
    { id: 1, time: "14:20:05", type: "UPDATE", msg: "Patch Note v2.1.0 published successfully.", author: "GlitchTrap Dev" },
    { id: 2, time: "13:45:12", type: "SYSTEM", msg: "Database indexing completed in 1.2s.", author: "System" },
    { id: 3, time: "11:10:00", type: "SECURITY", msg: "Unauthorized access attempt blocked on IP 192.168.x.x", author: "AutoMod AI" },
    { id: 4, time: "09:30:22", type: "SHARD", msg: "Shard #3 restarted automatically for memory cleanup.", author: "DevOps Bot" }
];

export default function AdminDashboard({ user, initialLang = "id", initialStats, initialArticles, initialStaff }: AdminDashboardProps) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const t = TRANSLATIONS[lang];

    const isOwnerUser = user?.id === OWNER_DISCORD_ID;
    const userRole = user?.role as AdminRole;
    const hasValidRole = userRole && VALID_ROLES.includes(userRole);
    const hasAdminAccess = isOwnerUser || hasValidRole;

    const effectiveInitialRole: AdminRole = isOwnerUser ? "owner" : (hasValidRole ? userRole : "analyst");

    const [activeRole, setActiveRole] = useState<AdminRole>(effectiveInitialRole);
    const [stats, setStats] = useState(initialStats ?? DEFAULT_STATS);
    const [articles, setArticles] = useState<Article[]>(initialArticles ?? []);
    const [deletingArticleId, setDeletingArticleId] = useState<string | null>(null);

    const [staffList, setStaffList] = useState<AdminUser[]>(initialStaff ?? []);
    const [newUserId, setNewUserId] = useState("");
    const [newUsername, setNewUsername] = useState("");
    
    // Default role pilihan awal saat merender form promote
    const [newRole, setNewRole] = useState<AdminRole>("developer");
    const [isPending, startTransition] = useTransition();
    const [notice, setNotice] = useState<{
        type: "success" | "error" | "warning";
        title: string;
        message: string;
    } | null>(null);

    const showNotice = (type: "success" | "error" | "warning", title: string, message: string) => {
        setNotice({ type, title, message });
    };

    const canChangeRolePOV = isOwnerUser || userRole === "admin";

    const onLanguageChange = (selectedLang: "en" | "id") => {
        setLang(selectedLang);
        document.cookie = `NEXT_LOCALE=${selectedLang}; path=/; max-age=31536000; SameSite=Lax`;
    };

    const getText = (textObj: LocalizedText): string => {
        if (!textObj) return "";
        return lang === "id" && textObj.id ? textObj.id : textObj.en;
    };

    const handleAssignRole = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newUserId || !newUsername) return;

        // Validasi tambahan jika role aktif adalah 'admin'
        if (activeRole === "admin" && (newRole === "admin" || newRole === "owner")) {
            showNotice(
                "warning",
                lang === "id" ? "Izin Tidak Cukup" : "Insufficient Permission",
                lang === "id"
                    ? "Admin tidak memiliki izin untuk mengangkat role Admin lain atau Owner!"
                    : "Admins do not have permission to assign another Admin or Owner role!"
            );
            return;
        }

        startTransition(async () => {
            const result = await assignStaffAction(newUserId.trim(), newUsername.trim(), newRole);
            if (!result.success) {
                showNotice(
                    "error",
                    lang === "id" ? "Gagal Memberikan Role" : "Failed to Assign Role",
                    result.message || (lang === "id" ? "Gagal memberikan role." : "Failed to assign role.")
                );
                return;
            }

            const assignedUsername = newUsername.trim();
            const newStaff: AdminUser = {
                id: newUserId.trim(),
                username: assignedUsername,
                avatar: result.staff?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${assignedUsername}`,
                role: newRole,
                assignedAt: result.staff?.assignedAt || new Date().toISOString().split("T")[0]
            };

            setStaffList([...staffList, newStaff]);
            setNewUserId("");
            setNewUsername("");
            showNotice(
                "success",
                lang === "id" ? "Role Berhasil Diberikan" : "Role Assigned Successfully",
                lang === "id"
                    ? `Role ${newRole} berhasil diberikan kepada ${assignedUsername}!`
                    : `Role ${newRole} has been assigned to ${assignedUsername}!`
            );
        });
    };

    const handleRevokeRole = (id: string, targetRole: AdminRole) => {
        if (id === OWNER_DISCORD_ID || targetRole === "owner") {
            showNotice(
                "warning",
                lang === "id" ? "Akses Dilindungi" : "Protected Access",
                lang === "id"
                    ? "Akses Owner tingkat tertinggi tidak dapat dicabut!"
                    : "Top-level Owner access cannot be revoked!"
            );
            return;
        }
        if (activeRole === "admin" && targetRole === "admin") {
            showNotice(
                "warning",
                lang === "id" ? "Izin Tidak Cukup" : "Insufficient Permission",
                lang === "id"
                    ? "Admin tidak dapat mencabut akses sesama Admin!"
                    : "Admins cannot revoke another Admin's access!"
            );
            return;
        }

        startTransition(async () => {
            const result = await revokeStaffAction(id);
            if (!result.success) {
                showNotice(
                    "error",
                    lang === "id" ? "Gagal Mencabut Role" : "Failed to Revoke Role",
                    result.message || (lang === "id" ? "Gagal mencabut role." : "Failed to revoke role.")
                );
                return;
            }
            const removed = staffList.find((s) => s.id === id);
            setStaffList(staffList.filter((s) => s.id !== id));
            showNotice(
                "success",
                lang === "id" ? "Role Dicabut" : "Role Revoked",
                lang === "id"
                    ? `Akses ${removed?.username || id} berhasil dicabut.`
                    : `${removed?.username || id}'s access has been revoked.`
            );
        });
    };

    const confirmDelete = () => {
        if (!deletingArticleId) return;
        const articleId = deletingArticleId;
        startTransition(async () => {
            const result = await deleteArticleAction(articleId);
            if (!result.success) {
                setDeletingArticleId(null);
                showNotice(
                    "error",
                    lang === "id" ? "Gagal Menghapus Artikel" : "Failed to Delete Article",
                    result.message || (lang === "id" ? "Gagal menghapus artikel." : "Failed to delete article.")
                );
                return;
            }
            setArticles(articles.filter((art) => art.id !== articleId));
            setDeletingArticleId(null);
        });
    };

    const targetArticle = articles.find(a => a.id === deletingArticleId);

    if (!hasAdminAccess) {
        return (
            <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-purple-500 selection:text-black flex flex-col justify-between">
                <Navbar user={user} currentLang={lang} changeLang={onLanguageChange} />

                <main className="max-w-xl w-full mx-auto px-4 py-32 flex-1 flex flex-col items-center justify-center text-center space-y-6">
                    <div className="relative">
                        <div className="w-24 h-24 rounded-2xl bg-red-950/50 border border-red-500/40 flex items-center justify-center text-red-400 text-4xl shadow-2xl shadow-red-600/20">
                            <BsShieldLock />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-950/80 border border-red-500/40 text-red-300 text-[10px] font-mono">
                            <span>HTTP_STATUS_403_FORBIDDEN</span>
                        </div>
                        <h1 className="text-2xl font-extrabold text-white tracking-tight">{t.forbiddenTitle}</h1>
                        <p className="text-gray-400 text-xs leading-relaxed max-w-md mx-auto">{t.forbiddenDesc}</p>
                    </div>

                    <div className="pt-2">
                        <Link href="/" className="px-5 py-2.5 bg-neutral-900 border border-neutral-800 hover:border-purple-500 text-white rounded-xl font-semibold text-xs inline-flex items-center gap-2 transition-all">
                            <BsArrowLeft /> {t.backToHome}
                        </Link>
                    </div>
                </main>

                <Footer currentLang={lang} />
            </div>
        );
    }

    return (
        <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-purple-500 selection:text-black overflow-x-hidden flex flex-col justify-between">
            <Navbar user={user} currentLang={lang} changeLang={onLanguageChange} />

            <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-24 space-y-6 flex-1 text-xs text-gray-300">
                {/* POV SWITCHER */}
                {canChangeRolePOV && (
                    <div className="bg-purple-950/40 border border-purple-500/40 p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-purple-300 font-semibold text-xs">
                            <BsEye className="text-purple-400 text-sm" />
                            <span>{t.povLabel}</span>
                        </div>

                        <div className="flex items-center gap-1.5 overflow-x-auto">
                            {VALID_ROLES.map((r) => (
                                <button
                                    key={r}
                                    onClick={() => setActiveRole(r)}
                                    className={`px-2.5 py-1 rounded-lg text-[10px] font-mono uppercase transition-all cursor-pointer ${
                                        activeRole === r 
                                            ? "bg-purple-600 text-white font-bold shadow-md shadow-purple-600/30" 
                                            : "bg-neutral-900 border border-neutral-800 text-gray-400 hover:text-white"
                                    }`}
                                >
                                    {r.replace("_", " ")}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* HEADER BANNER */}
                <div className="bg-[#0c0a0f] border border-purple-500/30 p-6 md:p-8 rounded-2xl relative overflow-hidden bg-gradient-to-r from-purple-950/30 via-transparent to-transparent">
                    <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="space-y-2">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/80 border border-purple-500/40 text-purple-300 text-[11px] font-mono uppercase">
                                <BsShieldCheck className="text-purple-400" />
                                <span>{t.adminBadge} // POV: {activeRole}</span>
                            </div>
                            <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                                {t.adminTitle}
                            </h1>
                        </div>

                        {(activeRole === "owner" || activeRole === "admin" || activeRole === "content_writer") && (
                            <Link 
                                href="/admin/articles/create"
                                className="px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-semibold flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-purple-600/20 text-xs"
                            >
                                <BsJournalPlus className="text-sm" /> {t.createArticleBtn}
                            </Link>
                        )}
                    </div>
                </div>

                {/* MODUL PENGANGKATAN ROLE (BISA DILAKUKAN OLEH OWNER MAUPUN ADMIN) */}
                {(activeRole === "owner" || activeRole === "admin") && (
                    <div className="bg-[#0c0a0f] border border-amber-500/30 rounded-2xl p-5 space-y-4 bg-amber-950/10">
                        <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
                            <h2 className="text-sm font-bold text-white flex items-center gap-2">
                                <BsShieldShaded className="text-amber-400" /> {t.staffManager.title}
                            </h2>
                            <span className="text-[10px] font-mono text-amber-400 bg-amber-950 px-2.5 py-0.5 rounded border border-amber-500/30 uppercase">
                                {activeRole === "owner" ? "FULL_ACCESS_PROMOTION" : "SUB_ROLE_PROMOTION"}
                            </span>
                        </div>

                        {/* FORM ANGKAT ROLE BARU */}
                        <form onSubmit={handleAssignRole} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                            <input 
                                type="text"
                                required
                                value={newUserId}
                                onChange={(e) => setNewUserId(e.target.value)}
                                placeholder={t.staffManager.discordIdPlaceholder}
                                className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500 text-xs"
                            />
                            <input 
                                type="text"
                                required
                                value={newUsername}
                                onChange={(e) => setNewUsername(e.target.value)}
                                placeholder={t.staffManager.usernamePlaceholder}
                                className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500 text-xs"
                            />

                            {/* OPSI SELECT DIBATASI BERDASARKAN ROLE (ADMIN TIDAK BISA PILIH ROLE ADMIN/OWNER) */}
                            <select 
                                value={newRole}
                                onChange={(e: any) => setNewRole(e.target.value)}
                                className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500 text-xs"
                            >
                                {activeRole === "owner" && <option value="admin">Admin</option>}
                                <option value="developer">Developer</option>
                                <option value="content_writer">Content Writer</option>
                                <option value="moderator">Moderator</option>
                                <option value="analyst">Analyst</option>
                            </select>

                            <button
                                type="submit"
                                className="px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-black font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-lg shadow-amber-600/20 text-xs"
                            >
                                <BsPersonPlus className="text-sm" /> {t.staffManager.assignBtn}
                            </button>
                        </form>

                        {/* LIST STAFF YANG MEMILIKI AKSES */}
                        <div className="pt-2 space-y-2">
                            <h3 className="text-xs font-semibold text-gray-400 font-mono uppercase">{t.staffManager.staffList} ({staffList.length})</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                {staffList.map((staff) => (
                                    <div key={staff.id} className="p-3 bg-neutral-900/60 border border-neutral-800 rounded-xl flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-2.5 overflow-hidden">
                                            <img src={staff.avatar} alt="" className="w-8 h-8 rounded-lg bg-neutral-950 border border-neutral-800 flex-shrink-0" />
                                            <div className="truncate">
                                                <div className="text-white font-bold truncate flex items-center gap-1 text-xs">
                                                    {staff.username}
                                                    {staff.role === "owner" && <span className="text-[9px] text-amber-400 font-mono">👑</span>}
                                                </div>
                                                <div className="text-[9px] text-purple-400 font-mono uppercase">{staff.role}</div>
                                            </div>
                                        </div>

                                        {/* TOMBOL CABUT AKSES (SAMPINGNYA BATASI AGAR ADMIN TIDAK BISA HAPUS SAMA-SAMA ADMIN ATAU OWNER) */}
                                        {staff.role !== "owner" && !(activeRole === "admin" && staff.role === "admin") && (
                                            <button 
                                                onClick={() => handleRevokeRole(staff.id, staff.role)}
                                                className="px-2 py-1 bg-red-950/80 hover:bg-red-900 border border-red-500/30 text-red-300 rounded text-[10px] cursor-pointer whitespace-nowrap"
                                            >
                                                {t.staffManager.revokeBtn}
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* STATS GRID DINAMIS */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {activeRole === "developer" ? (
                        <>
                            <div className="bg-[#0c0a0f] border border-emerald-500/20 p-5 rounded-xl space-y-2">
                                <span className="text-gray-400 text-[11px]">{t.stats.cpu}</span>
                                <div className="text-2xl font-extrabold text-white font-mono">18.4%</div>
                                <div className="text-[10px] text-emerald-400 font-mono">● 4 Shards Normal</div>
                            </div>
                            <div className="bg-[#0c0a0f] border border-blue-500/20 p-5 rounded-xl space-y-2">
                                <span className="text-gray-400 text-[11px]">Gateway Latency</span>
                                <div className="text-2xl font-extrabold text-white font-mono">{stats.botOnline ? `${stats.botPingMs}ms` : "-"}</div>
                                <div className="text-[10px] text-gray-500 font-mono">Discord WebSocket</div>
                            </div>
                            <div className="bg-[#0c0a0f] border border-purple-500/20 p-5 rounded-xl space-y-2">
                                <span className="text-gray-400 text-[11px]">{t.stats.botStatus}</span>
                                <div className={`text-2xl font-extrabold font-mono ${stats.botOnline ? "text-emerald-400" : "text-red-400"}`}>{stats.botOnline ? "ONLINE" : "OFFLINE"}</div>
                                <div className="text-[10px] text-gray-500 font-mono">Cluster #1 Active</div>
                            </div>
                            <div className="bg-[#0c0a0f] border border-amber-500/20 p-5 rounded-xl space-y-2">
                                <span className="text-gray-400 text-[11px]">{t.stats.logsCount}</span>
                                <div className="text-2xl font-extrabold text-white font-mono">45,210</div>
                                <div className="text-[10px] text-gray-500 font-mono">Stored Logs</div>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="bg-[#0c0a0f] border border-purple-500/20 p-5 rounded-xl space-y-2">
                                <div className="flex items-center justify-between text-gray-400 text-[11px]">
                                    <span>{t.stats.servers}</span>
                                    <BsServer className="text-purple-400" />
                                </div>
                                <div className="text-2xl font-extrabold text-white font-mono">{stats.totalServers.toLocaleString("en-US")}</div>
                            </div>
                            <div className="bg-[#0c0a0f] border border-blue-500/20 p-5 rounded-xl space-y-2">
                                <div className="flex items-center justify-between text-gray-400 text-[11px]">
                                    <span>{t.stats.users}</span>
                                    <BsPeople className="text-blue-400" />
                                </div>
                                <div className="text-2xl font-extrabold text-white font-mono">{stats.totalUsers.toLocaleString("en-US")}</div>
                            </div>
                            <div className="bg-[#0c0a0f] border border-emerald-500/20 p-5 rounded-xl space-y-2">
                                <div className="flex items-center justify-between text-gray-400 text-[11px]">
                                    <span>{t.stats.botStatus}</span>
                                    <BsDiscord className="text-emerald-400" />
                                </div>
                                <div className={`text-2xl font-extrabold font-mono ${stats.botOnline ? "text-emerald-400" : "text-red-400"}`}>{stats.botOnline ? "ONLINE" : "OFFLINE"}</div>
                            </div>
                            <div className="bg-[#0c0a0f] border border-amber-500/20 p-5 rounded-xl space-y-2">
                                <div className="flex items-center justify-between text-gray-400 text-[11px]">
                                    <span>{t.stats.articles}</span>
                                    <BsFileText className="text-amber-400" />
                                </div>
                                <div className="text-2xl font-extrabold text-white font-mono">{articles.length}</div>
                            </div>
                        </>
                    )}
                </div>

                {/* LAYOUT MODUL BERDASARKAN ROLE */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-7 space-y-6">
                        {(activeRole === "owner" || activeRole === "admin") && (
                            <div className="bg-[#0c0a0f] border border-neutral-800 rounded-xl p-5 space-y-4">
                                <div className="flex items-center justify-between border-b border-neutral-800/80 pb-3">
                                    <h2 className="text-sm font-bold text-white flex items-center gap-2">
                                        <BsLightningCharge className="text-purple-400" /> {t.modules.title}
                                    </h2>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <Link href="/admin/articles" className="p-4 rounded-xl border border-neutral-800 bg-neutral-900/50 hover:bg-neutral-900 hover:border-purple-500/40 transition-all group flex flex-col justify-between space-y-3">
                                        <div className="flex items-center justify-between">
                                            <div className="w-8 h-8 rounded-lg bg-purple-950/80 border border-purple-500/30 flex items-center justify-center text-purple-400"><BsFileText /></div>
                                            <BsArrowUpRight className="text-gray-600 group-hover:text-purple-400 transition-colors" />
                                        </div>
                                        <div>
                                            <h3 className="text-xs font-bold text-white group-hover:text-purple-400 transition-colors">{t.modules.manageArticlesTitle}</h3>
                                            <p className="text-[11px] text-gray-500 mt-1">{t.modules.manageArticlesDesc}</p>
                                        </div>
                                    </Link>

                                    <Link href="/admin/database" className="p-4 rounded-xl border border-neutral-800 bg-neutral-900/50 hover:bg-neutral-900 hover:border-purple-500/40 transition-all group flex flex-col justify-between space-y-3">
                                        <div className="flex items-center justify-between">
                                            <div className="w-8 h-8 rounded-lg bg-blue-950/80 border border-blue-500/30 flex items-center justify-center text-blue-400"><BsDatabase /></div>
                                            <BsArrowUpRight className="text-gray-600 group-hover:text-blue-400 transition-colors" />
                                        </div>
                                        <div>
                                            <h3 className="text-xs font-bold text-white group-hover:text-blue-400 transition-colors">{t.modules.manageDbTitle}</h3>
                                            <p className="text-[11px] text-gray-500 mt-1">{t.modules.manageDbDesc}</p>
                                        </div>
                                    </Link>

                                    <Link href="/admin/subscriptions" className="p-4 rounded-xl border border-neutral-800 bg-neutral-900/50 hover:bg-neutral-900 hover:border-amber-500/40 transition-all group flex flex-col justify-between space-y-3">
                                        <div className="flex items-center justify-between">
                                            <div className="w-8 h-8 rounded-lg bg-amber-950/80 border border-amber-500/30 flex items-center justify-center text-amber-400"><BsAward /></div>
                                            <BsArrowUpRight className="text-gray-600 group-hover:text-amber-400 transition-colors" />
                                        </div>
                                        <div>
                                            <h3 className="text-xs font-bold text-white group-hover:text-amber-400 transition-colors">{t.modules.manageSubsTitle}</h3>
                                            <p className="text-[11px] text-gray-500 mt-1">{t.modules.manageSubsDesc}</p>
                                        </div>
                                    </Link>

                                    <Link href="/admin/trivia" className="p-4 rounded-xl border border-neutral-800 bg-neutral-900/50 hover:bg-neutral-900 hover:border-green-500/40 transition-all group flex flex-col justify-between space-y-3">
                                        <div className="flex items-center justify-between">
                                            <div className="w-8 h-8 rounded-lg bg-green-950/80 border border-green-500/30 flex items-center justify-center text-green-400"><BsCheckCircle /></div>
                                            <BsArrowUpRight className="text-gray-600 group-hover:text-green-400 transition-colors" />
                                        </div>
                                        <div>
                                            <h3 className="text-xs font-bold text-white group-hover:text-green-400 transition-colors">
                                                {lang === "id" ? "Review FNaF Trivia" : "FNaF Trivia Review"}
                                            </h3>
                                            <p className="text-[11px] text-gray-500 mt-1">
                                                {lang === "id" ? "Approve, edit, dan kelola soal komunitas." : "Approve, edit, and manage community questions."}
                                            </p>
                                        </div>
                                    </Link>
                                </div>
                            </div>
                        )}

                        {(activeRole === "owner" || activeRole === "admin" || activeRole === "content_writer") && (
                            <div className="bg-[#0c0a0f] border border-neutral-800 rounded-xl p-5 space-y-4">
                                <div className="flex items-center justify-between border-b border-neutral-800/80 pb-3">
                                    <h2 className="text-sm font-bold text-white flex items-center gap-2">
                                        <BsFileText className="text-purple-400" /> {t.quickList.title}
                                    </h2>
                                </div>

                                <div className="space-y-2.5">
                                    {articles.map((art) => (
                                        <div key={art.id} className="flex items-center justify-between p-3 rounded-xl bg-neutral-900/40 border border-neutral-800 hover:border-neutral-700 transition-all">
                                            <div className="space-y-1 max-w-[60%] sm:max-w-[70%]">
                                                <span className="bg-purple-950/80 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded text-[9px] font-mono uppercase mr-2">{art.category}</span>
                                                <h4 className="text-white font-semibold truncate inline">{getText(art.title)}</h4>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <Link href={`/admin/articles/edit/${art.id}`} className="px-2.5 py-1.5 bg-neutral-800 hover:bg-purple-600 text-white rounded-lg font-medium flex items-center gap-1.5 transition-colors text-[11px]">
                                                    <BsPencilSquare /> {t.quickList.editBtn}
                                                </Link>
                                                {(activeRole === "owner" || activeRole === "admin") && (
                                                    <button onClick={() => setDeletingArticleId(art.id)} className="px-2.5 py-1.5 bg-red-950/60 hover:bg-red-600 border border-red-500/30 text-red-300 hover:text-white rounded-lg font-medium flex items-center gap-1.5 transition-colors text-[11px] cursor-pointer">
                                                        <BsTrash /> {t.quickList.deleteBtn}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {(activeRole === "moderator" || activeRole === "analyst") && (
                            <div className="bg-[#0c0a0f] border border-neutral-800 rounded-xl p-5 space-y-3">
                                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                                    <BsGraphUp className="text-purple-400" />
                                    {activeRole === "moderator" ? "Komunitas & Laporan Bot" : "Analytics & Insight Growth"}
                                </h3>
                                <p className="text-gray-400 text-xs">
                                    {activeRole === "moderator" 
                                        ? "Tidak ada laporan pelanggaran baru dari server Discord aktif." 
                                        : "Grafik statistik menunjukkan peningkatan 12% penggunaan command bot minggu ini."}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* RIGHT COLUMN */}
                    {(activeRole === "owner" || activeRole === "admin" || activeRole === "developer" || activeRole === "moderator") && (
                        <div className="lg:col-span-5 space-y-6">
                            <div className="bg-[#0c0a0f] border border-neutral-800 rounded-xl p-5 space-y-4">
                                <div className="flex items-center justify-between border-b border-neutral-800/80 pb-3">
                                    <h2 className="text-sm font-bold text-white flex items-center gap-2">
                                        <BsTerminal className="text-purple-400" /> {t.auditLogs.title}
                                    </h2>
                                    <span className="text-[10px] font-mono text-purple-400 flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> LIVE
                                    </span>
                                </div>

                                <div className="space-y-3 font-mono text-[11px]">
                                    {RECENT_LOGS.map((log) => (
                                        <div key={log.id} className="p-2.5 rounded-lg bg-neutral-900/60 border border-neutral-800/80 space-y-1">
                                            <div className="flex items-center justify-between text-[10px]">
                                                <span className="text-purple-400 font-bold">[{log.type}]</span>
                                                <span className="text-gray-500">{log.time}</span>
                                            </div>
                                            <p className="text-gray-300 font-sans leading-snug">{log.msg}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </main>

            {/* MODAL HAPUS */}
            {deletingArticleId && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
                    <div className="bg-[#0c0a0f] border border-red-500/40 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
                        <div className="flex items-center gap-3 border-b border-neutral-800 pb-3">
                            <div className="w-10 h-10 rounded-xl bg-red-950/80 border border-red-500/40 flex items-center justify-center text-red-400 text-lg">
                                <BsExclamationTriangle />
                            </div>
                            <h3 className="text-sm font-bold text-white">{t.deleteModal.title}</h3>
                        </div>
                        <p className="text-xs text-gray-300">
                            Apakah Anda yakin ingin menghapus artikel <strong className="text-white">"{targetArticle ? getText(targetArticle.title) : ""}"</strong>?
                        </p>
                        <div className="flex justify-end gap-3 pt-2">
                            <button onClick={() => setDeletingArticleId(null)} className="px-4 py-2 bg-neutral-900 border border-neutral-800 text-gray-300 rounded-xl text-xs font-semibold">
                                {t.deleteModal.cancelBtn}
                            </button>
                            <button onClick={confirmDelete} className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5">
                                <BsTrash /> {t.deleteModal.confirmBtn}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* POPUP NOTIFIKASI CUSTOM */}
            {notice && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
                    onClick={() => setNotice(null)}
                >
                    <div
                        className={`bg-[#0c0a0f] rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl border ${
                            notice.type === "success"
                                ? "border-emerald-500/40 shadow-emerald-950/40"
                                : notice.type === "warning"
                                ? "border-amber-500/40 shadow-amber-950/40"
                                : "border-red-500/40 shadow-red-950/40"
                        }`}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center gap-3 border-b border-neutral-800 pb-3">
                            <div
                                className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 border ${
                                    notice.type === "success"
                                        ? "bg-emerald-950/80 border-emerald-500/40 text-emerald-400"
                                        : notice.type === "warning"
                                        ? "bg-amber-950/80 border-amber-500/40 text-amber-400"
                                        : "bg-red-950/80 border-red-500/40 text-red-400"
                                }`}
                            >
                                {notice.type === "success" ? <BsCheckCircle /> : <BsExclamationTriangle />}
                            </div>
                            <h3 className="text-sm font-bold text-white">{notice.title}</h3>
                        </div>

                        <p className="text-xs text-gray-300 leading-relaxed">{notice.message}</p>

                        <div className="flex justify-end pt-1">
                            <button
                                type="button"
                                onClick={() => setNotice(null)}
                                className={`px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer transition-colors ${
                                    notice.type === "success"
                                        ? "bg-emerald-600 hover:bg-emerald-500"
                                        : notice.type === "warning"
                                        ? "bg-amber-600 hover:bg-amber-500"
                                        : "bg-red-600 hover:bg-red-500"
                                }`}
                            >
                                {lang === "id" ? "Mengerti" : "OK"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <Footer currentLang={lang} />
        </div>
    );
}