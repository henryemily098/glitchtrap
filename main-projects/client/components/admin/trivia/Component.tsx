"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
    AdminTriviaQuestion,
    AdminTriviaStats,
    fetchAdminTriviaAction,
    createAdminTriviaAction,
    updateAdminTriviaAction,
    approveAdminTriviaAction,
    rejectAdminTriviaAction,
    deleteAdminTriviaAction
} from "@/app/admin/trivia/actions";
import {
    BsArrowLeft,
    BsCheckCircle,
    BsXCircle,
    BsPencilSquare,
    BsTrash,
    BsPlusCircle,
    BsSearch
} from "react-icons/bs";

const OWNER_DISCORD_ID = "452264675099541505";
const CATEGORIES = ["fnaf1", "fnaf2", "fnaf3", "fnaf4", "sl", "ffps", "ucn", "hw", "sb", "quote", "books", "movie", "general"];
const TOPICS = ["lore", "character", "gameplay", "easter_egg", "quote", "timeline", "other"];
const LABELS = ["A", "B", "C", "D"];

interface Props {
    user: { id: string; username: string; avatar?: string; role?: string } | null;
    initialLang: "en" | "id";
    initialQuestions: AdminTriviaQuestion[];
    initialStats: AdminTriviaStats | null;
}

const emptyForm = () => ({
    category: "fnaf1",
    topic: "lore",
    difficulty: "medium",
    questionEn: "",
    questionId: "",
    optionsEn: ["", "", "", ""],
    optionsId: ["", "", "", ""],
    answerIndex: 0,
    explanationEn: "",
    explanationId: "",
    status: "APPROVED" as "PENDING" | "APPROVED" | "REJECTED"
});

export default function AdminTriviaComponent({ user, initialLang, initialQuestions, initialStats }: Props) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const isId = lang === "id";
    const isOwner = user?.id === OWNER_DISCORD_ID;
    const hasAccess = isOwner || !!user?.role;

    const [questions, setQuestions] = useState<AdminTriviaQuestion[]>(initialQuestions);
    const [stats, setStats] = useState<AdminTriviaStats | null>(initialStats);
    const [statusFilter, setStatusFilter] = useState<"ALL" | "PENDING" | "APPROVED" | "REJECTED">("ALL");
    const [search, setSearch] = useState("");
    const [editing, setEditing] = useState<AdminTriviaQuestion | "NEW" | null>(null);
    const [form, setForm] = useState(emptyForm());
    const [deleteTarget, setDeleteTarget] = useState<AdminTriviaQuestion | null>(null);
    const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);
    const [isPending, startTransition] = useTransition();

    const changeLang = (selected: "en" | "id") => {
        setLang(selected);
        document.cookie = `NEXT_LOCALE=${selected}; path=/; max-age=31536000; SameSite=Lax`;
    };

    const reload = (nextFilter = statusFilter) => {
        startTransition(async () => {
            const res = await fetchAdminTriviaAction(nextFilter);
            if (res.success) {
                setQuestions(res.questions);
                setStats(res.stats);
            }
        });
    };

    const openCreate = () => {
        setForm(emptyForm());
        setEditing("NEW");
    };

    const openEdit = (q: AdminTriviaQuestion) => {
        setForm({
            category: q.category,
            topic: q.topic || "lore",
            difficulty: q.difficulty,
            questionEn: q.questionEn || "",
            questionId: q.questionId || "",
            optionsEn: [...(q.optionsEn || ["", "", "", ""])].slice(0, 4).concat(["", "", "", ""]).slice(0, 4),
            optionsId: [...(q.optionsId || ["", "", "", ""])].slice(0, 4).concat(["", "", "", ""]).slice(0, 4),
            answerIndex: q.answerIndex,
            explanationEn: q.explanationEn || "",
            explanationId: q.explanationId || "",
            status: q.status
        });
        setEditing(q);
    };

    const saveModal = () => {
        setNotice(null);
        const payload = {
            ...form,
            optionsId: form.optionsId.every((x) => x.trim()) ? form.optionsId : null,
            reviewedByName: user?.username
        };
        startTransition(async () => {
            const res = editing === "NEW"
                ? await createAdminTriviaAction(payload)
                : await updateAdminTriviaAction((editing as AdminTriviaQuestion).id, payload);
            if (!res.success) {
                setNotice({ type: "err", text: res.message || "Error saving question" });
                return;
            }
            setEditing(null);
            setNotice({ type: "ok", text: isId ? "Soal berhasil disimpan." : "Question saved." });
            reload();
        });
    };

    const doApprove = (q: AdminTriviaQuestion) => {
        startTransition(async () => {
            const res = await approveAdminTriviaAction(q.id, user?.username);
            if (res.success) {
                setNotice({ type: "ok", text: isId ? `Soal #${q.id} disetujui.` : `Question #${q.id} approved.` });
                reload();
            } else {
                setNotice({ type: "err", text: res.message || "Failed to approve" });
            }
        });
    };

    const doReject = (q: AdminTriviaQuestion) => {
        startTransition(async () => {
            const res = await rejectAdminTriviaAction(q.id, user?.username);
            if (res.success) {
                setNotice({ type: "ok", text: isId ? `Soal #${q.id} ditolak.` : `Question #${q.id} rejected.` });
                reload();
            } else {
                setNotice({ type: "err", text: res.message || "Failed to reject" });
            }
        });
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;
        startTransition(async () => {
            const res = await deleteAdminTriviaAction(deleteTarget.id);
            setDeleteTarget(null);
            if (res.success) {
                setNotice({ type: "ok", text: isId ? "Soal berhasil dihapus." : "Question deleted." });
                reload();
            } else {
                setNotice({ type: "err", text: res.message || "Failed to delete" });
            }
        });
    };

    if (!hasAccess) {
        return (
            <div className="min-h-screen bg-[#0c0a0f] text-gray-200 flex flex-col">
                <Navbar user={user} currentLang={lang} changeLang={changeLang} />
                <main className="flex-1 flex items-center justify-center p-6">
                    <div className="bg-[#0f0c14] border border-red-500/30 rounded-2xl p-8 text-center max-w-md space-y-4">
                        <h1 className="text-xl font-mono font-bold text-red-400">403 // ACCESS FORBIDDEN</h1>
                        <p className="text-sm text-gray-400">{isId ? "Halaman ini khusus Admin Glitchtrap." : "This page is restricted to Glitchtrap Admins."}</p>
                        <Link href="/" className="inline-block px-5 py-2 rounded-lg bg-neutral-800 text-white font-mono text-xs">
                            {isId ? "Kembali" : "Back Home"}
                        </Link>
                    </div>
                </main>
                <Footer currentLang={lang} />
            </div>
        );
    }

    const filtered = questions.filter((q) => {
        if (!search.trim()) return true;
        const s = search.toLowerCase();
        return (
            q.questionEn?.toLowerCase().includes(s) ||
            q.questionId?.toLowerCase().includes(s) ||
            q.category?.toLowerCase().includes(s) ||
            q.submittedByName?.toLowerCase().includes(s)
        );
    });

    return (
        <div className="min-h-screen bg-[#0c0a0f] text-gray-200 flex flex-col">
            <Navbar user={user} currentLang={lang} changeLang={changeLang} />

            <main className="flex-1 max-w-6xl w-full mx-auto px-4 pt-28 pb-16 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <Link href="/admin" className="inline-flex items-center gap-1.5 text-xs font-mono text-gray-400 hover:text-white mb-2">
                            <BsArrowLeft /> {isId ? "Kembali ke Admin" : "Back to Admin"}
                        </Link>
                        <h1 className="text-2xl md:text-3xl font-bold text-white font-mono">
                            FNaF Trivia <span className="text-purple-400">Review Console</span>
                        </h1>
                    </div>
                    <button
                        onClick={openCreate}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-mono text-xs font-bold cursor-pointer"
                    >
                        <BsPlusCircle /> {isId ? "Tambah Soal Resmi" : "Add Official Question"}
                    </button>
                </div>

                {stats && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="p-4 rounded-xl bg-[#0f0c14] border border-neutral-800">
                            <div className="text-xs font-mono text-gray-400">APPROVED</div>
                            <div className="text-2xl font-bold text-green-400 mt-1">{stats.approvedCount}</div>
                        </div>
                        <div className="p-4 rounded-xl bg-[#0f0c14] border border-neutral-800">
                            <div className="text-xs font-mono text-gray-400">PENDING</div>
                            <div className="text-2xl font-bold text-amber-400 mt-1">{stats.pendingCount}</div>
                        </div>
                        <div className="p-4 rounded-xl bg-[#0f0c14] border border-neutral-800">
                            <div className="text-xs font-mono text-gray-400">REJECTED</div>
                            <div className="text-2xl font-bold text-red-400 mt-1">{stats.rejectedCount}</div>
                        </div>
                        <div className="p-4 rounded-xl bg-[#0f0c14] border border-neutral-800">
                            <div className="text-xs font-mono text-gray-400">PLAYERS</div>
                            <div className="text-2xl font-bold text-purple-400 mt-1">{stats.totalPlayers}</div>
                        </div>
                    </div>
                )}

                {notice && (
                    <div className={`p-3 rounded-xl text-xs font-mono border ${
                        notice.type === "ok"
                            ? "bg-green-500/10 border-green-500/30 text-green-300"
                            : "bg-red-500/10 border-red-500/30 text-red-300"
                    }`}>
                        {notice.text}
                    </div>
                )}

                {/* Filter + Search */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                        {(["ALL", "PENDING", "APPROVED", "REJECTED"] as const).map((st) => (
                            <button
                                key={st}
                                onClick={() => {
                                    setStatusFilter(st);
                                    reload(st);
                                }}
                                className={`px-3 py-1.5 rounded-lg text-xs font-mono border cursor-pointer ${
                                    statusFilter === st
                                        ? "bg-purple-600/25 border-purple-500 text-white"
                                        : "bg-[#0f0c14] border-neutral-800 text-gray-400 hover:text-white"
                                }`}
                            >
                                {st}
                            </button>
                        ))}
                    </div>
                    <div className="relative flex-1 max-w-xs">
                        <BsSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-xs" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={isId ? "Cari soal / kategori / pengirim..." : "Search question / category / author..."}
                            className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#0f0c14] border border-neutral-800 text-xs text-white"
                        />
                    </div>
                </div>

                {/* Question List */}
                <div className="space-y-3">
                    {filtered.length === 0 ? (
                        <div className="p-10 text-center bg-[#0f0c14] border border-neutral-800 rounded-2xl text-sm text-gray-500 font-mono">
                            {isId ? "Tidak ada soal yang cocok." : "No matching questions."}
                        </div>
                    ) : (
                        filtered.map((q) => (
                            <div key={q.id} className="bg-[#0f0c14] border border-neutral-800 rounded-2xl p-5 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                                        <span className="text-gray-500">#{q.id}</span>
                                        <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 uppercase">{q.category}</span>
                                        <span className="px-2 py-0.5 rounded bg-neutral-800 text-gray-300 uppercase">{q.difficulty}</span>
                                        <span className={`px-2 py-0.5 rounded border font-bold ${
                                            q.status === "APPROVED"
                                                ? "bg-green-500/15 text-green-400 border-green-500/30"
                                                : q.status === "REJECTED"
                                                    ? "bg-red-500/15 text-red-400 border-red-500/30"
                                                    : "bg-amber-500/15 text-amber-400 border-amber-500/30"
                                        }`}>
                                            {q.status}
                                        </span>
                                        <span className="text-gray-500">by {q.submittedByName || "Glitchtrap Core"}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {q.status !== "APPROVED" && (
                                            <button
                                                onClick={() => doApprove(q)}
                                                disabled={isPending}
                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-green-600/20 hover:bg-green-600/35 border border-green-500/40 text-green-300 text-xs font-mono cursor-pointer"
                                            >
                                                <BsCheckCircle /> Approve
                                            </button>
                                        )}
                                        {q.status !== "REJECTED" && (
                                            <button
                                                onClick={() => doReject(q)}
                                                disabled={isPending}
                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-600/20 hover:bg-amber-600/35 border border-amber-500/40 text-amber-300 text-xs font-mono cursor-pointer"
                                            >
                                                <BsXCircle /> Reject
                                            </button>
                                        )}
                                        <button
                                            onClick={() => openEdit(q)}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-gray-200 text-xs font-mono cursor-pointer"
                                        >
                                            <BsPencilSquare /> Edit
                                        </button>
                                        <button
                                            onClick={() => setDeleteTarget(q)}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600/20 hover:bg-red-600/35 border border-red-500/40 text-red-300 text-xs font-mono cursor-pointer"
                                        >
                                            <BsTrash />
                                        </button>
                                    </div>
                                </div>

                                <div className="text-sm font-semibold text-white">{q.questionEn}</div>
                                {q.questionId && <div className="text-xs text-gray-400 italic">ID: {q.questionId}</div>}

                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                                    {(q.optionsEn || []).map((opt, i) => (
                                        <div key={i} className={`px-3 py-1.5 rounded-lg border ${
                                            i === q.answerIndex
                                                ? "bg-green-500/15 border-green-500/40 text-green-300 font-semibold"
                                                : "bg-[#09070c] border-neutral-800 text-gray-400"
                                        }`}>
                                            {LABELS[i]}. {opt}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </main>

            {/* Edit / Create Modal */}
            {editing && (
                <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-[#0f0c14] border border-neutral-700 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
                        <h2 className="text-lg font-mono font-bold text-white">
                            {editing === "NEW" ? (isId ? "Tambah Soal Baru" : "Add Official Question") : `Edit Soal #${editing.id}`}
                        </h2>

                        <div className="grid grid-cols-3 gap-3">
                            <select
                                value={form.category}
                                onChange={(e) => setForm({ ...form, category: e.target.value })}
                                className="px-3 py-2 rounded-lg bg-[#09070c] border border-neutral-800 text-xs text-white uppercase"
                            >
                                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                            </select>
                            <select
                                value={form.topic}
                                onChange={(e) => setForm({ ...form, topic: e.target.value })}
                                className="px-3 py-2 rounded-lg bg-[#09070c] border border-neutral-800 text-xs text-white uppercase"
                            >
                                {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
                            </select>
                            <select
                                value={form.difficulty}
                                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                                className="px-3 py-2 rounded-lg bg-[#09070c] border border-neutral-800 text-xs text-white uppercase"
                            >
                                <option value="easy">easy</option>
                                <option value="medium">medium</option>
                                <option value="hard">hard</option>
                            </select>
                        </div>

                        <textarea
                            rows={2}
                            value={form.questionEn}
                            onChange={(e) => setForm({ ...form, questionEn: e.target.value })}
                            placeholder="Question (English)"
                            className="w-full px-3 py-2 rounded-lg bg-[#09070c] border border-neutral-800 text-sm text-white"
                        />
                        <textarea
                            rows={2}
                            value={form.questionId}
                            onChange={(e) => setForm({ ...form, questionId: e.target.value })}
                            placeholder="Pertanyaan (Indonesia)"
                            className="w-full px-3 py-2 rounded-lg bg-[#09070c] border border-neutral-800 text-sm text-white"
                        />

                        <div className="space-y-2">
                            <div className="text-xs font-mono text-gray-400">Options (EN) — select correct answer:</div>
                            {form.optionsEn.map((opt, i) => (
                                <div key={i} className="flex items-center gap-2">
                                    <input
                                        type="radio"
                                        checked={form.answerIndex === i}
                                        onChange={() => setForm({ ...form, answerIndex: i })}
                                        className="accent-green-500"
                                    />
                                    <span className="text-xs font-mono text-gray-400 w-4">{LABELS[i]}</span>
                                    <input
                                        type="text"
                                        value={opt}
                                        onChange={(e) => {
                                            const next = [...form.optionsEn];
                                            next[i] = e.target.value;
                                            setForm({ ...form, optionsEn: next });
                                        }}
                                        className="flex-1 px-3 py-1.5 rounded-lg bg-[#09070c] border border-neutral-800 text-xs text-white"
                                    />
                                </div>
                            ))}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <input
                                type="text"
                                value={form.explanationEn}
                                onChange={(e) => setForm({ ...form, explanationEn: e.target.value })}
                                placeholder="Explanation (EN)"
                                className="px-3 py-2 rounded-lg bg-[#09070c] border border-neutral-800 text-xs text-white"
                            />
                            <input
                                type="text"
                                value={form.explanationId}
                                onChange={(e) => setForm({ ...form, explanationId: e.target.value })}
                                placeholder="Penjelasan (ID)"
                                className="px-3 py-2 rounded-lg bg-[#09070c] border border-neutral-800 text-xs text-white"
                            />
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                onClick={() => setEditing(null)}
                                className="px-4 py-2 rounded-lg bg-neutral-800 text-gray-300 font-mono text-xs cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={saveModal}
                                disabled={isPending}
                                className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-mono text-xs font-bold cursor-pointer disabled:opacity-50"
                            >
                                Save
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deleteTarget && (
                <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-[#0f0c14] border border-red-500/40 rounded-2xl max-w-md w-full p-6 space-y-4">
                        <h3 className="text-base font-mono font-bold text-red-400">
                            {isId ? "Konfirmasi Hapus Soal" : "Confirm Delete Question"}
                        </h3>
                        <p className="text-xs text-gray-300">{deleteTarget.questionEn}</p>
                        <div className="flex justify-end gap-2">
                            <button
                                onClick={() => setDeleteTarget(null)}
                                className="px-4 py-2 rounded-lg bg-neutral-800 text-gray-300 font-mono text-xs cursor-pointer"
                            >
                                {isId ? "Batal" : "Cancel"}
                            </button>
                            <button
                                onClick={confirmDelete}
                                disabled={isPending}
                                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-mono text-xs font-bold cursor-pointer"
                            >
                                {isId ? "Ya, Hapus" : "Yes, Delete"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <Footer currentLang={lang} />
        </div>
    );
}
