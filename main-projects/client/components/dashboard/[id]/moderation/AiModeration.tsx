"use client";

import { useState, useEffect, useCallback } from "react";
import {
    BsCpu,
    BsBell,
    BsCheckCircle,
    BsArrowCounterclockwise,
    BsExclamationTriangle,
    BsBoxArrowUpRight,
    BsSave
} from "react-icons/bs";
import {
    fetchAiModerationConfig,
    saveAiModerationConfig,
    fetchAiModerationAlerts,
    changeAiAlertStatus
} from "./action";

interface AiModerationProps {
    serverId: string;
    channels: any[];
    roles: { id: string; name: string; color?: string }[];
    lang: "en" | "id";
    actorName?: string;
}

const CATEGORIES = [
    { key: "child_safety", en: "Child Safety / Grooming", id: "Keamanan Anak / Grooming" },
    { key: "harassment", en: "Harassment / Bullying", id: "Pelecehan / Perundungan" },
    { key: "self_harm", en: "Self-Harm", id: "Menyakiti Diri Sendiri" },
    { key: "scam", en: "Scam / Phishing", id: "Penipuan / Phishing" },
    { key: "toxic", en: "Toxic / Hate Speech", id: "Toksik / Ujaran Kebencian" }
];

const copy = {
    en: {
        subConfig: "AI Configuration",
        subAlerts: "Early Warning History",
        apiMissing: "GEMINI_API_KEY is not yet configured on the server. Save your settings now, then add a free Google AI Studio key in your server .env.",
        enableLabel: "Enable AI Conversation Moderation",
        enableHint: "Checks recent messages in memory only. Raw sensitive chats are never stored permanently.",
        alertChannel: "Early Warning Notification Channel",
        selectChannel: "— Select a text channel —",
        alertRole: "Moderator Role Ping (High Risk Only)",
        noPing: "— No role ping —",
        categoriesLabel: "Monitored Categories",
        sensitivity: "Sensitivity",
        sensLow: "Low (Fewer false positives)",
        sensMed: "Medium (Balanced)",
        sensHigh: "High (Stricter)",
        defaultAction: "Default Action",
        actAlert: "Alert Only (Recommended)",
        actDelete: "Delete Trigger Message",
        actTimeout: "Timeout 10m (High Risk Only)",
        dailyQuota: "Daily Check Quota",
        includeSnippet: "Include spoiler-wrapped trigger snippet in Discord alert",
        guidelines: "Initial Policy & Guidelines (Admin Training)",
        guidelinesPh: "Describe what counts as concerning in your community, tone boundaries, age rules, etc.",
        safeExamples: "Safe Examples (False Positives to Ignore)",
        safeExamplesPh: "Optional examples of harmless jokes or discussions in your server.",
        suspiciousExamples: "Suspicious Examples (Patterns to Flag)",
        suspiciousExamplesPh: "Optional examples of phrases or patterns that should trigger an early warning.",
        watchedKeywords: "Local Keywords / Slang (comma-separated)",
        watchedKeywordsPh: "e.g., dm me privately, jangan bilang siapa2",
        monitorChannels: "Monitor Only These Channels (leave empty for all)",
        ignoreChannels: "Ignored Channels",
        ignoreRoles: "Ignored Roles (e.g., Staff)",
        saveBtn: "Save AI Config",
        saving: "Saving...",
        savedOk: "AI Moderation configuration saved.",
        quotaUsed: "Quota today",
        filterAll: "All",
        emptyAlerts: "No early warnings recorded yet.",
        dismiss: "Mark Safe",
        reopen: "Re-open",
        jump: "Jump to message",
        prev: "Prev",
        next: "Next"
    },
    id: {
        subConfig: "Konfigurasi AI",
        subAlerts: "Riwayat Peringatan Dini",
        apiMissing: "GEMINI_API_KEY belum diisi di server. Kamu bisa simpan pengaturan sekarang, lalu tambahkan API key gratis dari Google AI Studio ke file .env server.",
        enableLabel: "Aktifkan AI Moderasi Percakapan",
        enableHint: "Mengecek beberapa pesan terakhir di memori saja. Isi chat sensitif mentah tidak disimpan permanen.",
        alertChannel: "Channel Notifikasi Peringatan Dini",
        selectChannel: "— Pilih text channel —",
        alertRole: "Ping Role Moderator (Khusus High Risk)",
        noPing: "— Tanpa ping role —",
        categoriesLabel: "Kategori yang Dipantau",
        sensitivity: "Tingkat Sensitivitas",
        sensLow: "Rendah (Minim salah tangkap)",
        sensMed: "Sedang (Seimbang)",
        sensHigh: "Tinggi (Lebih ketat)",
        defaultAction: "Tindakan Default",
        actAlert: "Kirim Alert Saja (Direkomendasikan)",
        actDelete: "Hapus Pesan Pemicu",
        actTimeout: "Timeout 10m (Khusus High Risk)",
        dailyQuota: "Kuota Pengecekan / Hari",
        includeSnippet: "Sertakan cuplikan pesan pemicu (dibungkus spoiler) di alert Discord",
        guidelines: "Aturan & Pedoman Awal (Training Admin)",
        guidelinesPh: "Jelaskan batasan sensitif server ini, aturan umur, hal yang harus diwaspadai, dll.",
        safeExamples: "Contoh Aman (Abaikan / Bukan Pelanggaran)",
        safeExamplesPh: "Opsional: contoh bercandaan lokal atau diskusi berita yang aman.",
        suspiciousExamples: "Contoh Mencurigakan (Wajib Ditandai)",
        suspiciousExamplesPh: "Opsional: contoh pola kalimat yang harus memicu peringatan dini.",
        watchedKeywords: "Kata Kunci / Slang Lokal (pisahkan koma)",
        watchedKeywordsPh: "contoh: pindah ke dm, jangan bilang ortu",
        monitorChannels: "Pantau Khusus Channel Ini (kosong = semua)",
        ignoreChannels: "Channel yang Diabaikan",
        ignoreRoles: "Role yang Diabaikan (mis. Staff)",
        saveBtn: "Simpan Konfigurasi AI",
        saving: "Menyimpan...",
        savedOk: "Konfigurasi AI Moderation berhasil disimpan.",
        quotaUsed: "Kuota hari ini",
        filterAll: "Semua",
        emptyAlerts: "Belum ada peringatan dini yang tercatat.",
        dismiss: "Tandai Aman",
        reopen: "Buka Kembali",
        jump: "Lompat ke pesan",
        prev: "Sebelumnya",
        next: "Berikutnya"
    }
};

export default function AiModeration({ serverId, channels, roles, lang, actorName }: AiModerationProps) {
    const t = copy[lang];
    const [subTab, setSubTab] = useState<"config" | "alerts">("config");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

    const [apiKeyConfigured, setApiKeyConfigured] = useState(true);
    const [modelName, setModelName] = useState("gemini-2.5-flash");
    const [usedQuotaToday, setUsedQuotaToday] = useState(0);

    const [enabled, setEnabled] = useState(false);
    const [alertChannelId, setAlertChannelId] = useState("");
    const [alertRoleId, setAlertRoleId] = useState("");
    const [guidelines, setGuidelines] = useState("");
    const [safeExamples, setSafeExamples] = useState("");
    const [suspiciousExamples, setSuspiciousExamples] = useState("");
    const [watchedKeywords, setWatchedKeywords] = useState("");
    const [categories, setCategories] = useState<string[]>(["child_safety", "harassment", "self_harm", "scam", "toxic"]);
    const [sensitivity, setSensitivity] = useState("medium");
    const [defaultAction, setDefaultAction] = useState("alert_only");
    const [monitorChannels, setMonitorChannels] = useState<string[]>([]);
    const [ignoreChannels, setIgnoreChannels] = useState<string[]>([]);
    const [ignoreRoles, setIgnoreRoles] = useState<string[]>([]);
    const [includeSnippet, setIncludeSnippet] = useState(false);
    const [dailyQuota, setDailyQuota] = useState(300);

    const [alerts, setAlerts] = useState<any[]>([]);
    const [statusFilter, setStatusFilter] = useState("");
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [alertsLoading, setAlertsLoading] = useState(false);

    const textChannels = (channels || []).filter((c) => c.type === 0 || c.type === 5);

    const loadConfig = useCallback(async () => {
        setLoading(true);
        const res = await fetchAiModerationConfig(serverId);
        if (res.success && res.data) {
            const d = res.data;
            setEnabled(Boolean(d.enabled));
            setAlertChannelId(d.alertChannelId || "");
            setAlertRoleId(d.alertRoleId || "");
            setGuidelines(d.guidelines || "");
            setSafeExamples(d.safeExamples || "");
            setSuspiciousExamples(d.suspiciousExamples || "");
            setWatchedKeywords(d.watchedKeywords || "");
            setCategories(Array.isArray(d.categories) && d.categories.length > 0 ? d.categories : ["child_safety"]);
            setSensitivity(d.sensitivity || "medium");
            setDefaultAction(d.defaultAction || "alert_only");
            setMonitorChannels(Array.isArray(d.monitorChannels) ? d.monitorChannels : []);
            setIgnoreChannels(Array.isArray(d.ignoreChannels) ? d.ignoreChannels : []);
            setIgnoreRoles(Array.isArray(d.ignoreRoles) ? d.ignoreRoles : []);
            setIncludeSnippet(Boolean(d.includeSnippet));
            setDailyQuota(Number(d.dailyQuota) || 300);
            setApiKeyConfigured(Boolean(d.apiKeyConfigured));
            setModelName(d.model || "gemini-2.5-flash");
            setUsedQuotaToday(Number(d.usedQuotaToday) || 0);
        }
        setLoading(false);
    }, [serverId]);

    const loadAlerts = useCallback(async () => {
        setAlertsLoading(true);
        const res = await fetchAiModerationAlerts(serverId, {
            status: statusFilter || undefined,
            page,
            size: 10
        });
        if (res.success) {
            setAlerts(res.items);
            setTotalPages(res.totalPages || 1);
        }
        setAlertsLoading(false);
    }, [serverId, statusFilter, page]);

    useEffect(() => {
        loadConfig();
    }, [loadConfig]);

    useEffect(() => {
        if (subTab === "alerts") loadAlerts();
    }, [subTab, loadAlerts]);

    const toggleListItem = (list: string[], setList: (v: string[]) => void, id: string) => {
        setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
    };

    const handleSave = async () => {
        setSaving(true);
        setFeedback(null);
        const res = await saveAiModerationConfig(serverId, {
            enabled,
            alertChannelId,
            alertRoleId,
            guidelines,
            safeExamples,
            suspiciousExamples,
            watchedKeywords,
            categories,
            sensitivity,
            defaultAction,
            monitorChannels,
            ignoreChannels,
            ignoreRoles,
            includeSnippet,
            dailyQuota
        });
        setSaving(false);
        if (res.success) {
            setFeedback({ type: "ok", text: t.savedOk });
            setApiKeyConfigured(Boolean(res.data?.apiKeyConfigured));
        } else {
            setFeedback({ type: "err", text: res.message || "Error" });
        }
    };

    const handleAlertStatus = async (alertId: number, nextStatus: "DISMISSED" | "REOPENED") => {
        const res = await changeAiAlertStatus(
            serverId,
            alertId,
            nextStatus,
            actorName || "Dashboard Mod",
            `Updated from dashboard to ${nextStatus}`
        );
        if (res.success) {
            loadAlerts();
        }
    };

    const statusBadgeClass = (s: string) => {
        if (s === "ESCALATED") return "bg-red-950/60 text-red-300 border-red-700/60";
        if (s === "REOPENED") return "bg-amber-950/60 text-amber-300 border-amber-700/60";
        if (s === "DISMISSED") return "bg-emerald-950/50 text-emerald-300 border-emerald-800/50";
        if (s === "ACTIONED") return "bg-purple-950/50 text-purple-300 border-purple-800/50";
        return "bg-neutral-900 text-gray-300 border-neutral-700";
    };

    if (loading) {
        return <div className="py-12 text-center text-gray-400 text-xs">Loading AI Moderation...</div>;
    }

    return (
        <div className="space-y-6 font-sans">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setSubTab("config")}
                        className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                            subTab === "config"
                                ? "bg-red-600/15 border-red-500/50 text-red-300"
                                : "bg-neutral-950 border-neutral-800 text-gray-400 hover:text-white"
                        }`}
                    >
                        <BsCpu /> {t.subConfig}
                    </button>
                    <button
                        type="button"
                        onClick={() => setSubTab("alerts")}
                        className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                            subTab === "alerts"
                                ? "bg-red-600/15 border-red-500/50 text-red-300"
                                : "bg-neutral-950 border-neutral-800 text-gray-400 hover:text-white"
                        }`}
                    >
                        <BsBell /> {t.subAlerts}
                    </button>
                </div>

                <div className="text-[11px] font-mono text-gray-400 flex items-center gap-3">
                    <span>Model: <strong className="text-gray-200">{modelName}</strong></span>
                    <span>{t.quotaUsed}: <strong className="text-gray-200">{usedQuotaToday}/{dailyQuota}</strong></span>
                </div>
            </div>

            {!apiKeyConfigured && (
                <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-700/50 text-amber-200 text-xs flex items-start gap-2.5">
                    <BsExclamationTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                    <span>{t.apiMissing}</span>
                </div>
            )}

            {subTab === "config" ? (
                <div className="space-y-6 bg-neutral-900/30 border border-neutral-800/80 rounded-2xl p-5 md:p-6">
                    {/* Toggle utama */}
                    <div className="flex items-start justify-between gap-4 pb-4 border-b border-neutral-800/80">
                        <div>
                            <h3 className="text-sm font-bold text-white">{t.enableLabel}</h3>
                            <p className="text-xs text-gray-400 mt-0.5">{t.enableHint}</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setEnabled(!enabled)}
                            className={`w-12 h-6 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
                                enabled ? "bg-red-600" : "bg-neutral-800"
                            }`}
                        >
                            <div
                                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                                    enabled ? "translate-x-6" : "translate-x-0"
                                }`}
                            />
                        </button>
                    </div>

                    {/* Channel Alert & Ping Role */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-300">{t.alertChannel}</label>
                            <select
                                value={alertChannelId}
                                onChange={(e) => setAlertChannelId(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-neutral-950 border border-neutral-800 text-xs text-gray-200 focus:border-red-500/60 focus:outline-none"
                            >
                                <option value="">{t.selectChannel}</option>
                                {textChannels.map((ch) => (
                                    <option key={ch.id} value={ch.id}>#{ch.name}</option>
                                ))}
                            </select>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-300">{t.alertRole}</label>
                            <select
                                value={alertRoleId}
                                onChange={(e) => setAlertRoleId(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-neutral-950 border border-neutral-800 text-xs text-gray-200 focus:border-red-500/60 focus:outline-none"
                            >
                                <option value="">{t.noPing}</option>
                                {roles.map((r) => (
                                    <option key={r.id} value={r.id}>@{r.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Kategori */}
                    <div className="space-y-2">
                        <label className="text-xs font-semibold text-gray-300">{t.categoriesLabel}</label>
                        <div className="flex flex-wrap gap-2">
                            {CATEGORIES.map((cat) => {
                                const active = categories.includes(cat.key);
                                return (
                                    <button
                                        key={cat.key}
                                        type="button"
                                        onClick={() => toggleListItem(categories, setCategories, cat.key)}
                                        className={`px-3 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                                            active
                                                ? "bg-red-600/20 border-red-500/60 text-red-200 font-semibold"
                                                : "bg-neutral-950 border-neutral-800 text-gray-400 hover:border-neutral-600"
                                        }`}
                                    >
                                        {cat[lang]}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Sensitivitas, Aksi Default, Kuota */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-300">{t.sensitivity}</label>
                            <select
                                value={sensitivity}
                                onChange={(e) => setSensitivity(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-neutral-950 border border-neutral-800 text-xs text-gray-200"
                            >
                                <option value="low">{t.sensLow}</option>
                                <option value="medium">{t.sensMed}</option>
                                <option value="high">{t.sensHigh}</option>
                            </select>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-300">{t.defaultAction}</label>
                            <select
                                value={defaultAction}
                                onChange={(e) => setDefaultAction(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-neutral-950 border border-neutral-800 text-xs text-gray-200"
                            >
                                <option value="alert_only">{t.actAlert}</option>
                                <option value="delete">{t.actDelete}</option>
                                <option value="timeout">{t.actTimeout}</option>
                            </select>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-300">{t.dailyQuota}</label>
                            <input
                                type="number"
                                min={10}
                                max={5000}
                                value={dailyQuota}
                                onChange={(e) => setDailyQuota(Number(e.target.value) || 300)}
                                className="w-full px-3 py-2 rounded-lg bg-neutral-950 border border-neutral-800 text-xs text-gray-200"
                            />
                        </div>
                    </div>

                    <label className="flex items-center gap-2.5 text-xs text-gray-300 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={includeSnippet}
                            onChange={(e) => setIncludeSnippet(e.target.checked)}
                            className="accent-red-600"
                        />
                        {t.includeSnippet}
                    </label>

                    {/* Training Awal / Policy Guidelines */}
                    <div className="space-y-4 pt-3 border-t border-neutral-800/80">
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-200">{t.guidelines}</label>
                            <textarea
                                rows={3}
                                maxLength={2000}
                                value={guidelines}
                                onChange={(e) => setGuidelines(e.target.value)}
                                placeholder={t.guidelinesPh}
                                className="w-full px-3 py-2 rounded-lg bg-neutral-950 border border-neutral-800 text-xs text-gray-200 focus:border-red-500/60 focus:outline-none"
                            />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-emerald-300">{t.safeExamples}</label>
                                <textarea
                                    rows={2}
                                    maxLength={1000}
                                    value={safeExamples}
                                    onChange={(e) => setSafeExamples(e.target.value)}
                                    placeholder={t.safeExamplesPh}
                                    className="w-full px-3 py-2 rounded-lg bg-neutral-950 border border-neutral-800 text-xs text-gray-200"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-amber-300">{t.suspiciousExamples}</label>
                                <textarea
                                    rows={2}
                                    maxLength={1000}
                                    value={suspiciousExamples}
                                    onChange={(e) => setSuspiciousExamples(e.target.value)}
                                    placeholder={t.suspiciousExamplesPh}
                                    className="w-full px-3 py-2 rounded-lg bg-neutral-950 border border-neutral-800 text-xs text-gray-200"
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-300">{t.watchedKeywords}</label>
                            <input
                                type="text"
                                maxLength={500}
                                value={watchedKeywords}
                                onChange={(e) => setWatchedKeywords(e.target.value)}
                                placeholder={t.watchedKeywordsPh}
                                className="w-full px-3 py-2 rounded-lg bg-neutral-950 border border-neutral-800 text-xs text-gray-200"
                            />
                        </div>
                    </div>

                    {/* Filter Channel & Role */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-neutral-800/80">
                        <div className="space-y-1.5">
                            <label className="text-[11px] font-semibold text-gray-400">{t.monitorChannels}</label>
                            <div className="max-h-32 overflow-y-auto space-y-1 p-2 rounded-lg bg-neutral-950 border border-neutral-800">
                                {textChannels.map((ch) => (
                                    <label key={ch.id} className="flex items-center gap-2 text-[11px] text-gray-300 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={monitorChannels.includes(ch.id)}
                                            onChange={() => toggleListItem(monitorChannels, setMonitorChannels, ch.id)}
                                            className="accent-red-600"
                                        />
                                        #{ch.name}
                                    </label>
                                ))}
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[11px] font-semibold text-gray-400">{t.ignoreChannels}</label>
                            <div className="max-h-32 overflow-y-auto space-y-1 p-2 rounded-lg bg-neutral-950 border border-neutral-800">
                                {textChannels.map((ch) => (
                                    <label key={ch.id} className="flex items-center gap-2 text-[11px] text-gray-300 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={ignoreChannels.includes(ch.id)}
                                            onChange={() => toggleListItem(ignoreChannels, setIgnoreChannels, ch.id)}
                                            className="accent-red-600"
                                        />
                                        #{ch.name}
                                    </label>
                                ))}
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[11px] font-semibold text-gray-400">{t.ignoreRoles}</label>
                            <div className="max-h-32 overflow-y-auto space-y-1 p-2 rounded-lg bg-neutral-950 border border-neutral-800">
                                {roles.map((r) => (
                                    <label key={r.id} className="flex items-center gap-2 text-[11px] text-gray-300 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={ignoreRoles.includes(r.id)}
                                            onChange={() => toggleListItem(ignoreRoles, setIgnoreRoles, r.id)}
                                            className="accent-red-600"
                                        />
                                        @{r.name}
                                    </label>
                                ))}
                            </div>
                        </div>
                    </div>

                    {feedback && (
                        <div className={`p-3 rounded-lg text-xs ${
                            feedback.type === "ok"
                                ? "bg-emerald-950/40 border border-emerald-700/50 text-emerald-300"
                                : "bg-red-950/40 border border-red-700/50 text-red-300"
                        }`}>
                            {feedback.text}
                        </div>
                    )}

                    <div className="flex justify-end">
                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={saving}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
                        >
                            <BsSave /> {saving ? t.saving : t.saveBtn}
                        </button>
                    </div>
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                        {["", "OPEN", "ESCALATED", "REOPENED", "DISMISSED", "ACTIONED"].map((st) => (
                            <button
                                key={st || "ALL"}
                                type="button"
                                onClick={() => {
                                    setStatusFilter(st);
                                    setPage(0);
                                }}
                                className={`px-3 py-1 rounded-lg text-[11px] font-mono border cursor-pointer ${
                                    statusFilter === st
                                        ? "bg-red-600/20 border-red-500/50 text-red-200"
                                        : "bg-neutral-950 border-neutral-800 text-gray-400 hover:text-white"
                                }`}
                            >
                                {st || t.filterAll}
                            </button>
                        ))}
                    </div>

                    {alertsLoading ? (
                        <div className="py-10 text-center text-xs text-gray-400">Loading...</div>
                    ) : alerts.length === 0 ? (
                        <div className="py-12 text-center text-xs text-gray-500 bg-neutral-900/20 border border-neutral-800/60 rounded-xl">
                            {t.emptyAlerts}
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {alerts.map((a) => (
                                <div
                                    key={a.id}
                                    className="p-4 rounded-xl bg-neutral-900/30 border border-neutral-800/80 space-y-2.5"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                                            <span className={`px-2 py-0.5 rounded border font-bold ${
                                                a.riskLevel === "HIGH_RISK"
                                                    ? "bg-red-950/60 text-red-300 border-red-700/60"
                                                    : "bg-amber-950/60 text-amber-300 border-amber-700/60"
                                            }`}>
                                                {a.riskLevel}
                                            </span>
                                            <span className={`px-2 py-0.5 rounded border ${statusBadgeClass(a.status)}`}>
                                                {a.status}
                                            </span>
                                            <span className="text-gray-400">#{a.id} • {a.category} • {a.confidence}%</span>
                                        </div>
                                        <span className="text-[10px] text-gray-500 font-mono">
                                            {a.createdAt ? new Date(a.createdAt).toLocaleString() : ""}
                                        </span>
                                    </div>

                                    <p className="text-xs text-gray-200 leading-relaxed">{a.summary}</p>

                                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[11px]">
                                        <div className="text-gray-400 space-x-3">
                                            <span>Target: <strong className="text-white">{a.targetUsername || a.targetUserId}</strong></span>
                                            {a.otherUserId && (
                                                <span>With: <strong className="text-gray-200">{a.otherUsername || a.otherUserId}</strong></span>
                                            )}
                                            {a.resolvedByName && (
                                                <span>Mod: <strong className="text-gray-300">{a.resolvedByName}</strong></span>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-2">
                                            {a.messageUrl && (
                                                <a
                                                    href={a.messageUrl}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-neutral-950 border border-neutral-800 hover:border-neutral-600 text-gray-300"
                                                >
                                                    <BsBoxArrowUpRight /> {t.jump}
                                                </a>
                                            )}
                                            {a.status === "DISMISSED" ? (
                                                <button
                                                    type="button"
                                                    onClick={() => handleAlertStatus(a.id, "REOPENED")}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-950/40 border border-amber-700/50 text-amber-300 hover:bg-amber-900/40 cursor-pointer"
                                                >
                                                    <BsArrowCounterclockwise /> {t.reopen}
                                                </button>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() => handleAlertStatus(a.id, "DISMISSED")}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-950/40 border border-emerald-700/50 text-emerald-300 hover:bg-emerald-900/40 cursor-pointer"
                                                >
                                                    <BsCheckCircle /> {t.dismiss}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {totalPages > 1 && (
                        <div className="flex items-center justify-end gap-2 pt-2 text-xs">
                            <button
                                type="button"
                                disabled={page <= 0}
                                onClick={() => setPage((p) => Math.max(0, p - 1))}
                                className="px-3 py-1 rounded border border-neutral-800 bg-neutral-950 disabled:opacity-40 cursor-pointer"
                            >
                                {t.prev}
                            </button>
                            <span className="text-gray-400 font-mono">{page + 1} / {totalPages}</span>
                            <button
                                type="button"
                                disabled={page + 1 >= totalPages}
                                onClick={() => setPage((p) => p + 1)}
                                className="px-3 py-1 rounded border border-neutral-800 bg-neutral-950 disabled:opacity-40 cursor-pointer"
                            >
                                {t.next}
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
