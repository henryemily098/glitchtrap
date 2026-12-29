"use client";

import { useCallback, useEffect, useState } from "react";
import {
    BsBoxArrowUpRight,
    BsChevronLeft,
    BsChevronRight,
    BsClockHistory,
    BsExclamationTriangle,
    BsEye,
    BsHash,
    BsTrash,
    BsX
} from "react-icons/bs";
import {
    deleteAnnouncementAction,
    getAnnouncementHistoryAction,
    getAnnouncementMessageAction
} from "./actions";

interface HistoryItem {
    id: number;
    guildId: string;
    channelId: string;
    channelName: string;
    messageId: string;
    sentBy: string;
    sentByName: string;
    sentAt: string;
    messageUrl: string;
}

interface MessageDetail {
    deleted: boolean;
    removedFromDb?: boolean;
    content: string;
    attachments: { filename: string; url: string }[];
}

interface HistoryProps {
    serverId: string;
    lang: "en" | "id";
    refreshKey: number;
}

const content = {
    en: {
        title: "SENT HISTORY",
        subtitle: "Newest announcements appear first. Messages deleted manually on Discord are automatically cleaned up from the database.",
        empty: "No announcements have been sent from the dashboard yet.",
        loading: "Checking & loading history...",
        colOrder: "#",
        colChannel: "CHANNEL",
        colSender: "SENT BY",
        colDate: "SENT AT",
        colActions: "ACTIONS",
        viewBtn: "View",
        openBtn: "Discord",
        deleteBtn: "Delete",
        confirmTitle: "DELETE ANNOUNCEMENT",
        confirmDesc: "This will permanently delete the announcement message from Discord and remove its record from the database.",
        confirmCancel: "Cancel",
        confirmDeleteBtn: "Yes, Delete",
        confirmDeletingBtn: "Deleting...",
        prev: "Prev",
        next: "Next",
        pageOf: "Page {page} of {total}",
        modalTitle: "ANNOUNCEMENT CONTENT",
        loadingMsg: "Fetching message from Discord...",
        deletedMsg: "This message was deleted from Discord and has been removed from history.",
        noText: "(No text — image attachment only)"
    },
    id: {
        title: "RIWAYAT PENGUMUMAN",
        subtitle: "Urutan terbaru di atas. Pesan yang sudah dihapus manual di Discord akan otomatis dibersihkan dari database.",
        empty: "Belum ada pengumuman yang dikirim lewat dashboard.",
        loading: "Memeriksa & memuat riwayat...",
        colOrder: "#",
        colChannel: "CHANNEL",
        colSender: "PENGIRIM",
        colDate: "WAKTU KIRIM",
        colActions: "AKSI",
        viewBtn: "Lihat",
        openBtn: "Discord",
        deleteBtn: "Hapus",
        confirmTitle: "HAPUS PENGUMUMAN",
        confirmDesc: "Tindakan ini akan menghapus pesan pengumuman secara permanen dari Discord dan menghapus datanya dari database.",
        confirmCancel: "Batal",
        confirmDeleteBtn: "Ya, Hapus",
        confirmDeletingBtn: "Menghapus...",
        prev: "Sebelumnya",
        next: "Berikutnya",
        pageOf: "Halaman {page} dari {total}",
        modalTitle: "ISI PENGUMUMAN",
        loadingMsg: "Mengambil pesan dari Discord...",
        deletedMsg: "Pesan ini sudah dihapus dari Discord dan telah dibersihkan dari riwayat.",
        noText: "(Tanpa teks — hanya lampiran gambar)"
    }
};

function formatDate(value?: string) {
    if (!value) return "-";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleString(undefined, {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
    });
}

export default function AnnouncementHistory({ serverId, lang, refreshKey }: HistoryProps) {
    const t = content[lang];
    const PAGE_SIZE = 10;

    const [items, setItems] = useState<HistoryItem[]>([]);
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [deletingId, setDeletingId] = useState<number | null>(null);

    const [deleteTarget, setDeleteTarget] = useState<HistoryItem | null>(null);
    const [selectedItem, setSelectedItem] = useState<HistoryItem | null>(null);
    const [msgLoading, setMsgLoading] = useState(false);
    const [msgError, setMsgError] = useState<string | null>(null);
    const [msgDetail, setMsgDetail] = useState<MessageDetail | null>(null);

    const fetchHistory = useCallback(
        async (targetPage: number) => {
            setLoading(true);
            setError(null);
            const res = await getAnnouncementHistoryAction(serverId, targetPage, PAGE_SIZE);
            if (!res.ok) {
                setError(res.error || "Error");
                setLoading(false);
                return;
            }
            setItems(res.data?.items || []);
            setPage(res.data?.page || 0);
            setTotalPages(res.data?.totalPages || 0);
            setLoading(false);
        },
        [serverId]
    );

    useEffect(() => {
        fetchHistory(0);
    }, [fetchHistory, refreshKey]);

    const handleView = async (item: HistoryItem) => {
        setSelectedItem(item);
        setMsgDetail(null);
        setMsgError(null);
        setMsgLoading(true);
        const res = await getAnnouncementMessageAction(serverId, item.id);
        setMsgLoading(false);
        if (!res.ok) {
            setMsgError(res.error || "Error");
            return;
        }
        setMsgDetail(res.data);
        if (res.data?.deleted) {
            const nextPage = items.length === 1 && page > 0 ? page - 1 : page;
            fetchHistory(nextPage);
        }
    };

    const handleConfirmDelete = async () => {
        if (!deleteTarget) return;
        const target = deleteTarget;
        setDeletingId(target.id);
        const res = await deleteAnnouncementAction(serverId, target.id);
        setDeletingId(null);
        setDeleteTarget(null);
        if (!res.ok) {
            setError(res.error || "Error");
            return;
        }
        if (selectedItem?.id === target.id) {
            setSelectedItem(null);
        }
        const nextPage = items.length === 1 && page > 0 ? page - 1 : page;
        fetchHistory(nextPage);
    };

    return (
        <section className="p-5 md:p-6 bg-neutral-900/30 border border-neutral-900 rounded-xl space-y-4">
            <div className="space-y-1 border-b border-neutral-900 pb-3">
                <div className="flex items-center gap-2 text-xs font-bold text-white tracking-wider">
                    <BsClockHistory className="w-3.5 h-3.5 text-purple-400" />
                    {t.title}
                </div>
                <p className="text-[11px] text-gray-500 font-sans">{t.subtitle}</p>
            </div>

            {error && (
                <div className="px-3 py-2 rounded-lg bg-red-950/30 border border-red-800/50 text-red-300 text-xs font-sans">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="py-10 text-center text-gray-500 text-xs font-sans">{t.loading}</div>
            ) : items.length === 0 ? (
                <div className="py-10 text-center text-gray-600 italic text-xs font-sans">{t.empty}</div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse font-sans min-w-[600px]">
                        <thead>
                            <tr className="border-b border-neutral-900 text-[10px] font-mono tracking-widest text-gray-500">
                                <th className="pb-2.5 pl-2 w-12">{t.colOrder}</th>
                                <th className="pb-2.5">{t.colChannel}</th>
                                <th className="pb-2.5">{t.colSender}</th>
                                <th className="pb-2.5">{t.colDate}</th>
                                <th className="pb-2.5 text-right pr-2">{t.colActions}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-900/50 text-xs text-gray-300">
                            {items.map((item, idx) => (
                                <tr key={item.id} className="hover:bg-neutral-950/40 transition-colors">
                                    <td className="py-3 pl-2 font-mono text-[11px] text-gray-500">
                                        {page * PAGE_SIZE + idx + 1}
                                    </td>
                                    <td className="py-3">
                                        <span className="inline-flex items-center gap-1 text-gray-200 font-medium">
                                            <BsHash className="w-3.5 h-3.5 text-purple-400" />
                                            {item.channelName}
                                        </span>
                                    </td>
                                    <td className="py-3 text-gray-300">{item.sentByName}</td>
                                    <td className="py-3 text-[11px] text-gray-400 font-mono">
                                        {formatDate(item.sentAt)}
                                    </td>
                                    <td className="py-3 pr-2">
                                        <div className="flex items-center justify-end gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => handleView(item)}
                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-800 bg-neutral-950 hover:border-purple-500/50 hover:text-purple-300 text-[11px] transition-colors cursor-pointer"
                                            >
                                                <BsEye className="w-3 h-3" /> {t.viewBtn}
                                            </button>
                                            <a
                                                href={item.messageUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-800 bg-neutral-950 hover:border-neutral-600 text-gray-300 text-[11px] transition-colors"
                                            >
                                                <BsBoxArrowUpRight className="w-2.5 h-2.5" /> {t.openBtn}
                                            </a>
                                            <button
                                                type="button"
                                                onClick={() => setDeleteTarget(item)}
                                                disabled={deletingId === item.id}
                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-900/40 bg-red-950/20 hover:bg-red-950/50 text-red-400 text-[11px] transition-colors disabled:opacity-40 cursor-pointer"
                                            >
                                                <BsTrash className="w-3 h-3" /> {t.deleteBtn}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* PAGINATION */}
            {totalPages > 1 && (
                <div className="flex items-center justify-between pt-2 text-xs font-sans">
                    <button
                        type="button"
                        onClick={() => fetchHistory(Math.max(page - 1, 0))}
                        disabled={page <= 0 || loading}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-neutral-800 rounded-lg text-gray-300 hover:border-purple-500/40 hover:text-purple-300 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                        <BsChevronLeft className="w-3 h-3" /> {t.prev}
                    </button>
                    <span className="text-[11px] text-gray-500">
                        {t.pageOf.replace("{page}", String(page + 1)).replace("{total}", String(totalPages))}
                    </span>
                    <button
                        type="button"
                        onClick={() => fetchHistory(Math.min(page + 1, totalPages - 1))}
                        disabled={page >= totalPages - 1 || loading}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-neutral-800 rounded-lg text-gray-300 hover:border-purple-500/40 hover:text-purple-300 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                        {t.next} <BsChevronRight className="w-3 h-3" />
                    </button>
                </div>
            )}

            {/* MODAL KONFIRMASI HAPUS (CUSTOM POPUP) */}
            {deleteTarget && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
                    onClick={() => {
                        if (!deletingId) setDeleteTarget(null);
                    }}
                >
                    <div
                        className="w-full max-w-md bg-[#0f0c14] border border-red-900/40 rounded-xl overflow-hidden shadow-[0_0_40px_rgba(239,68,68,0.12)]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-neutral-800/80">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-lg bg-red-950/50 border border-red-900/50 text-red-400 shrink-0">
                                    <BsExclamationTriangle className="w-4 h-4" />
                                </div>
                                <div>
                                    <h3 className="text-xs font-bold tracking-wider text-white">
                                        {t.confirmTitle}
                                    </h3>
                                    <p className="text-[10px] text-gray-500 font-sans mt-0.5">
                                        #{deleteTarget.channelName} • {deleteTarget.sentByName} • {formatDate(deleteTarget.sentAt)}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setDeleteTarget(null)}
                                disabled={!!deletingId}
                                className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-neutral-800 disabled:opacity-40 cursor-pointer"
                            >
                                <BsX className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="px-5 py-4 space-y-5 font-sans">
                            <p className="text-xs text-gray-300 leading-relaxed">{t.confirmDesc}</p>

                            <div className="flex items-center justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setDeleteTarget(null)}
                                    disabled={!!deletingId}
                                    className="px-4 py-2 rounded-lg border border-neutral-800 bg-neutral-950 hover:border-neutral-600 text-gray-300 text-xs font-medium transition-colors disabled:opacity-40 cursor-pointer"
                                >
                                    {t.confirmCancel}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleConfirmDelete}
                                    disabled={!!deletingId}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                                >
                                    <BsTrash className="w-3.5 h-3.5" />
                                    {deletingId ? t.confirmDeletingBtn : t.confirmDeleteBtn}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL DETAIL PESAN LIVE */}
            {selectedItem && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
                    onClick={() => setSelectedItem(null)}
                >
                    <div
                        className="w-full max-w-lg bg-[#0f0c14] border border-neutral-800 rounded-xl overflow-hidden shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between px-5 py-3.5 border-b border-neutral-800">
                            <div className="space-y-0.5">
                                <h3 className="text-xs font-bold tracking-wider text-white">{t.modalTitle}</h3>
                                <p className="text-[10px] text-gray-500 font-sans">
                                    #{selectedItem.channelName} • {selectedItem.sentByName} • {formatDate(selectedItem.sentAt)}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedItem(null)}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-neutral-800 cursor-pointer"
                            >
                                <BsX className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-5 font-sans space-y-3 max-h-[70vh] overflow-y-auto">
                            {msgLoading ? (
                                <p className="text-xs text-gray-400 text-center py-6">{t.loadingMsg}</p>
                            ) : msgError ? (
                                <p className="text-xs text-red-400 text-center py-6">{msgError}</p>
                            ) : msgDetail?.deleted ? (
                                <p className="text-xs text-amber-300 text-center py-6">{t.deletedMsg}</p>
                            ) : (
                                <>
                                    <div className="p-3.5 rounded-lg bg-[#313338] text-sm text-[#DBDEE1] whitespace-pre-wrap break-words leading-relaxed">
                                        {msgDetail?.content?.trim() ? (
                                            msgDetail.content
                                        ) : (
                                            <span className="text-xs italic text-[#949BA4]">{t.noText}</span>
                                        )}
                                    </div>
                                    {msgDetail && msgDetail.attachments.length > 0 && (
                                        <div
                                            className={`grid gap-2 ${
                                                msgDetail.attachments.length > 1 ? "grid-cols-2" : "grid-cols-1"
                                            }`}
                                        >
                                            {msgDetail.attachments.map((att, idx) => (
                                                <a
                                                    key={`${att.url}-${idx}`}
                                                    href={att.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="block rounded-lg overflow-hidden border border-neutral-800"
                                                >
                                                    <img
                                                        src={att.url}
                                                        alt={att.filename}
                                                        className="w-full max-h-64 object-cover"
                                                    />
                                                </a>
                                            ))}
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}
