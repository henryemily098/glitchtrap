"use client";

import { Fragment, useEffect, useState } from "react";
import { BsTrash3, BsTv, BsChatLeftText, BsTerminalDash, BsX, BsCheckCircle, BsExclamationTriangle } from "react-icons/bs";
import { StreamFeed } from "@/components/dashboard/[id]/notification/Component";
import { PLATFORM_CONFIG } from "@/components/dashboard/[id]/notification/NotificationForm";
import { removeNotificationFeed } from "@/components/dashboard/[id]/notification/action";

interface DiscordChannel {
    id: string;
    name: string;
}

interface NotificationFeedsProps {
    serverId: string;
    feeds: StreamFeed[];
    channels: DiscordChannel[];
    lang: "en" | "id";
    onFeedDeleted: (id: number) => void;
}

const content = {
    en: {
        title: "// ACTIVE_TELEMETRY_FEEDS",
        empty: "No stream telemetry vectors currently mapped to this node.",
        targetChannel: "Target:",
        messageTypePlain: "Plain",
        messageTypeEmbed: "Embed",
        btnDelete: "TERMINATE",
        deleting: "DISCONNECTING...",
        deleteSuccess: "Stream telemetry vector disconnected successfully!",
        deleteFailed: "Failed to remove this feed. Please try again."
    },
    id: {
        title: "// VEKTOR_FEED_AKTIF",
        empty: "Tidak ada vektor telemetri aliran yang dipetakan ke simpul ini.",
        targetChannel: "Target:",
        messageTypePlain: "Teks",
        messageTypeEmbed: "Embed",
        btnDelete: "PUTUSKAN",
        deleting: "MEMUTUSKAN...",
        deleteSuccess: "Vektor telemetri aliran berhasil diputuskan!",
        deleteFailed: "Gagal menghapus feed ini. Coba lagi."
    }
};

export default function NotificationFeeds({ serverId, feeds, channels, lang, onFeedDeleted }: NotificationFeedsProps) {
    const t = content[lang];
    const [deletingId, setDeletingId] = useState<number | null>(null);

    const [toast, setToast] = useState<{ show: boolean; type: "success" | "error"; message: string }>({
        show: false,
        type: "success",
        message: ""
    });

    useEffect(() => {
        if (toast.show) {
            const timer = setTimeout(() => {
                setToast((prev) => ({ ...prev, show: false }));
            }, 4000);
            return () => clearTimeout(timer);
        }
    }, [toast.show]);

    // Fungsi pembantu untuk mendapatkan nama channel Discord berdasarkan ID
    const getChannelName = (channelId: string) => {
        const ch = channels.find(c => c.id === channelId);
        return ch ? `#${ch.name.toLowerCase()}` : `#unknown-channel`;
    };

    const handleDelete = async (id: number) => {
        setDeletingId(id);

        const success = await removeNotificationFeed(serverId, id);
        if (success) {
            onFeedDeleted(id);
            setToast({
                show: true,
                type: "success",
                message: t.deleteSuccess
            });
        } else {
            setToast({
                show: true,
                type: "error",
                message: t.deleteFailed
            });
        }
        setDeletingId(null);
    };

    return (
        <Fragment>
            {toast.show && (
                <div className="fixed bottom-5 right-5 z-50 animate-[slideIn_0.2s_ease-out] font-mono text-xs">
                    <div className={`p-4 rounded-xl border flex items-start gap-3 min-w-[320px] max-w-md backdrop-blur-md shadow-[0_0_30px_rgba(0,0,0,0.5)] transition-all ${
                        toast.type === "success" 
                            ? "bg-emerald-950/80 border-emerald-500/50 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.15)]" 
                            : "bg-red-955/80 border-red-500/50 text-red-300 shadow-[0_0_20px_rgba(239,68,68,0.15)]"
                    }`}>
                        {toast.type === "success" ? (
                            <BsCheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                            <BsExclamationTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                        )}
                        
                        <div className="flex-1 space-y-1">
                            <strong className="block text-white uppercase tracking-wider text-[10px]">
                                {toast.type === "success" ? "// VECTOR_DISCONNECTED" : "// CORE_ERROR"}
                            </strong>
                            <p className="leading-relaxed opacity-90 font-sans">{toast.message}</p>
                        </div>

                        <button 
                            onClick={() => setToast((prev) => ({ ...prev, show: false }))}
                            className="text-gray-400 hover:text-white transition-colors cursor-pointer"
                        >
                            <BsX className="w-4 h-4" />
                        </button>
                    </div>
                    {/* Progress Bar Line */}
                    <div className={`h-1 rounded-b-xl animate-[progress_4s_linear] ${
                        toast.type === "success" ? "bg-emerald-500" : "bg-red-500"
                    }`} />
                </div>
            )}

            <style jsx global>{`
                @keyframes slideIn {
                    from { transform: translateY(1rem); opacity: 0; }
                    to { transform: translateY(0); opacity: 1; }
                }
                @keyframes progress {
                    from { width: 100%; }
                    to { width: 0%; }
                }
            `}</style>

            <div className="p-4 md:p-6 bg-neutral-900/30 border border-neutral-900 rounded-xl flex flex-col h-full w-full">
                <h3 className="text-xs font-bold text-purple-400 tracking-wider mb-4 shrink-0">
                    {t.title}
                </h3>

                {feeds.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center py-20 border border-dashed border-neutral-900 rounded-lg bg-neutral-950/20">
                        <BsTerminalDash className="w-8 h-8 text-neutral-800 mb-2" />
                        <p className="text-gray-600 italic font-sans text-[11px] max-w-xs">
                            {t.empty}
                        </p>
                    </div>
                ) : (
                    /* Grid Kartu Feed: Responsif 1 kolom di mobile, 2 kolom di layar besar */
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
                        {feeds.map((feed) => {
                            // Ambil konfigurasi visual platform secara dinamis dari file Form
                            const config = PLATFORM_CONFIG.find(p => p.id === feed.platform);
                            const PlatformIcon = config?.icon || BsTv;
                            const isDeleting = deletingId === feed.id;

                            return (
                                <div
                                    key={feed.id}
                                    className="bg-neutral-950 border border-neutral-900 rounded-xl p-4 flex flex-col justify-between space-y-4 hover:border-neutral-800 transition-colors group relative overflow-hidden"
                                >
                                    {/* Konten Informasi Atas */}
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between gap-2">
                                            {/* Label Nama Channel & Ikon Platform Dinamis */}
                                            <div className="flex items-center gap-2 min-w-0">
                                                <div className={`p-1.5 rounded-lg shrink-0 ${config?.color || 'bg-neutral-800'}`}>
                                                    <PlatformIcon className="w-3.5 h-3.5" />
                                                </div>
                                                <span className="font-bold text-gray-200 text-xs truncate">
                                                    {feed.channelName}
                                                </span>
                                            </div>

                                            {/* Tag Target Channel Discord */}
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border ${
                                                    feed.messageType === "embed"
                                                    ? "bg-purple-950/30 text-purple-400 border-purple-900/40"
                                                    : "bg-neutral-900/60 text-gray-500 border-neutral-800"
                                                }`}>
                                                    {feed.messageType === "embed" ? t.messageTypeEmbed : t.messageTypePlain}
                                                </span>
                                                <span className="text-[10px] font-mono bg-purple-950/30 text-purple-400 border border-purple-900/40 px-2 py-0.5 rounded">
                                                    {getChannelName(feed.discordChannelId)}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Preview Pesan Kustom */}
                                        <div className="bg-neutral-900/40 border border-neutral-900/60 p-2.5 rounded-lg flex items-start gap-2">
                                            <BsChatLeftText className="w-3 h-3 text-gray-600 mt-0.5 shrink-0" />
                                            <p className="text-[11px] text-gray-400 font-sans line-clamp-2 break-all leading-relaxed">
                                                {feed.customMessage}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Tombol Aksi Bawah */}
                                    <div className="pt-2 border-t border-neutral-900/60 flex justify-end">
                                        <button
                                            type="button"
                                            disabled={isDeleting}
                                            onClick={() => handleDelete(feed.id)}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-red-955/20 hover:bg-red-900/30 border border-red-900/40 hover:border-red-600 text-red-400 text-[10px] font-mono tracking-wider font-bold transition-all disabled:opacity-50 cursor-pointer"
                                        >
                                            <BsTrash3 className="w-3 h-3" />
                                            {isDeleting ? t.deleting : t.btnDelete}
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </Fragment>
    );
}