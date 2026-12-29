"use client";

import { useState, KeyboardEvent, Fragment, useEffect } from "react";
import { BsTrash, BsShieldX, BsPlus, BsExclamationOctagon, BsSave, BsCheckCircle, BsExclamationTriangle, BsX } from "react-icons/bs";
import { saveBadwords } from "@/components/dashboard/[id]/moderation/action";

interface BadwordSettingsProps {
    serverId: string;
    initialBadwords: string[];
    lang: "en" | "id";
}

const content = {
    en: {
        sectionTitle: "// BLACKLISTED_WORDS_DATABASE",
        description: "Configure specific words that will trigger automatic filter actions. Press Enter or click the '+' button to queue words.",
        inputPlaceholder: "Type a word and press Enter...",
        addBtn: "ADD",
        clearAllBtn: "CLEAR DATABASE",
        syncBtn: "SYNC BLACKLIST",
        syncingBtn: "SYNCING DATABASE...",
        alertSuccess: "Badword blacklist database synchronized successfully!",
        alertError: "Failed to push blacklist payload to secure server.",
        emptyText: "No restricted keywords found in the local matrix database.",
        badgeTitle: "RESTRICTED",
        modalTitle: "// SECURITY_OVERRIDE_REQUIRED",
        modalDesc: "Are you absolutely sure you want to completely purge the restricted keywords database? This action cannot be automatically rolled back.",
        modalConfirm: "CONFIRM PURGE",
        modalCancel: "ABORT PROTOCOL"
    },
    id: {
        sectionTitle: "// DATABASE_KATA_TERLARANG",
        description: "Konfigurasikan kata-kata tertentu yang akan memicu aksi filter otomatis. Tekan Enter atau klik tombol '+' untuk mengantrekan kata.",
        inputPlaceholder: "Ketik kata lalu tekan Enter...",
        addBtn: "TAMBAH",
        clearAllBtn: "KOSONGKAN DATABASE",
        syncBtn: "SINKRONKAN BLACKLIST",
        syncingBtn: "MENYINKRONKAN DATABASE...",
        alertSuccess: "Database kata terlarang berhasil disinkronkan!",
        alertError: "Gagal mengirimkan data kata terlarang ke server aman.",
        emptyText: "Tidak ada kata terlarang yang tersimpan dalam database matriks lokal.",
        badgeTitle: "DIBATASI",
        modalTitle: "// PERINTAH_OVERRIDE_KEAMANAN",
        modalDesc: "Apakah Anda benar-benar yakin ingin menghapus seluruh database kata terlarang? Tindakan ini tidak dapat dibatalkan secara otomatis.",
        modalConfirm: "KONFIRMASI HAPUS",
        modalCancel: "BATALKAN PROTOKOL"
    }
};

export default function Badwords({ serverId, initialBadwords = [], lang }: BadwordSettingsProps) {
    const t = content[lang];
    const [badwords, setBadwords] = useState<string[]>(initialBadwords);
    const [inputValue, setInputValue] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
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

    const handleAddWord = () => {
        const trimmed = inputValue.trim().toLowerCase();
        if (trimmed && !badwords.includes(trimmed)) {
            setBadwords([...badwords, trimmed]);
            setInputValue("");
        }
    };

    const handleKeyPress = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
            e.preventDefault();
            handleAddWord();
        }
    };

    const handleRemoveWord = (wordToRemove: string) => {
        setBadwords(badwords.filter((word) => word !== wordToRemove));
    };

    const handleClearAllTrigger = () => {
        setShowConfirmModal(true);
    };

    const handleExecuteClearAll = () => {
        setBadwords([]);
        setShowConfirmModal(false);
    };

    const handleSync = async () => {
        setIsSaving(true);
        try {
            await saveBadwords(serverId, badwords);
            setToast({
                show: true,
                type: "success",
                message: t.alertSuccess
            });
        } catch (err) {
            console.error(err);
            setToast({
                show: true,
                type: "error",
                message: t.alertError
            });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Fragment>
            {showConfirmModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-[fadeIn_0.15s_ease-out]">
                    <div className="w-full max-w-md p-6 bg-[#0c0a0f] border border-red-500/40 rounded-xl shadow-[0_0_50px_rgba(239,68,68,0.15)] font-mono text-xs text-gray-300 space-y-5 animate-[slideIn_0.2s_ease-out]">
                        <div className="flex items-center gap-2.5 text-red-400 font-bold">
                            <BsShieldX className="w-5 h-5 shrink-0 text-red-500 animate-pulse" />
                            <span className="tracking-wider text-sm">{t.modalTitle}</span>
                        </div>
                        <p className="font-sans text-gray-400 leading-relaxed text-[11px] bg-red-950/10 border border-red-955/50 p-3 rounded-lg">
                            {t.modalDesc}
                        </p>
                        <div className="flex flex-col sm:flex-row gap-2 pt-1">
                            <button type="button" onClick={() => setShowConfirmModal(false)} className="flex-1 px-4 py-2.5 bg-neutral-900 border border-neutral-800 hover:border-neutral-700 hover:text-white transition-all rounded-lg font-bold cursor-pointer text-center">{t.modalCancel}</button>
                            <button type="button" onClick={handleExecuteClearAll} className="flex-1 px-4 py-2.5 bg-red-955/40 border border-red-600/60 hover:bg-red-600 hover:text-white text-red-400 transition-all rounded-lg font-bold cursor-pointer text-center">{t.modalConfirm}</button>
                        </div>
                    </div>
                </div>
            )}

            {toast.show && (
                <div className="fixed bottom-5 right-5 z-50 animate-[slideIn_0.2s_ease-out] font-mono text-xs">
                    <div className={`p-4 rounded-xl border flex items-start gap-3 min-w-[320px] max-w-md backdrop-blur-md shadow-[0_0_30px_rgba(0,0,0,0.5)] transition-all ${
                        toast.type === "success" ? "bg-emerald-955/80 border-emerald-500/50 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.15)]" : "bg-red-955/80 border-red-500/50 text-red-300 shadow-[0_0_20px_rgba(239,68,68,0.15)]"
                    }`}>
                        {toast.type === "success" ? <BsCheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" /> : <BsExclamationTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />}
                        <div className="flex-1 space-y-1">
                            <strong className="block text-white uppercase tracking-wider text-[10px]">{toast.type === "success" ? "// DATABASE_SYNCED" : "// DATABASE_ERR"}</strong>
                            <p className="leading-relaxed opacity-90 font-sans">{toast.message}</p>
                        </div>
                        <button onClick={() => setToast((prev) => ({ ...prev, show: false }))} className="text-gray-400 hover:text-white transition-colors cursor-pointer"><BsX className="w-4 h-4" /></button>
                    </div>
                    <div className={`h-1 rounded-b-xl animate-[progress_4s_linear] ${toast.type === "success" ? "bg-emerald-500" : "bg-red-500"}`} />
                </div>
            )}

            <div className="p-6 bg-neutral-900/30 border border-neutral-900 rounded-xl space-y-6 font-mono text-xs text-gray-300">
                <div className="space-y-1">
                    <h3 className="text-sm font-bold tracking-wider text-white uppercase text-red-400 flex items-center gap-2">
                        <BsExclamationOctagon className="w-4 h-4 text-red-500 animate-pulse" /> {t.sectionTitle}
                    </h3>
                    <p className="text-[11px] text-gray-400 font-sans leading-relaxed">{t.description}</p>
                </div>

                <div className="flex gap-2">
                    <input type="text" value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyDown={handleKeyPress} placeholder={t.inputPlaceholder} className="flex-1 px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-lg text-sm text-red-400 focus:outline-none focus:border-red-500 transition-all font-sans" />
                    <button type="button" onClick={handleAddWord} className="px-4 bg-neutral-950 border border-neutral-800 hover:border-red-500 hover:text-red-400 text-gray-300 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"><BsPlus className="w-4 h-4" /> {t.addBtn}</button>
                </div>

                <div className="min-h-[120px] p-4 bg-neutral-950/40 border border-neutral-900 rounded-xl flex flex-wrap gap-2.5 items-start content-start max-h-[250px] overflow-y-auto">
                    {badwords.length === 0 ? (
                        <div className="w-full text-center py-10 text-gray-600 italic font-sans text-[11px]">{t.emptyText}</div>
                    ) : (
                        badwords.map((word) => (
                            <div key={word} className="flex items-center bg-red-955/20 border border-red-900/40 text-red-400 rounded-lg pl-3 pr-1.5 py-1 text-xs font-sans transition-all hover:bg-red-955/30">
                                <span className="font-bold tracking-wide mr-2 text-[11px] uppercase text-red-500/80 font-mono">[{t.badgeTitle}]</span>
                                <span className="mr-3 font-medium text-gray-200">{word}</span>
                                <button type="button" onClick={() => handleRemoveWord(word)} className="text-red-500/60 hover:text-red-400 p-0.5 rounded-md hover:bg-red-955/50 transition-all cursor-pointer"><BsX className="w-4 h-4" /></button>
                            </div>
                        ))
                    )}
                </div>

                <div className="flex justify-between items-center pt-2">
                    {badwords.length > 0 ? (
                        <button type="button" onClick={handleClearAllTrigger} className="text-[10px] text-gray-500 hover:text-red-400 hover:underline transition-colors cursor-pointer flex items-center gap-1.5"><BsTrash className="w-3.5 h-3.5" /> {t.clearAllBtn}</button>
                    ) : (
                        <div />
                    )}
                    <button type="button" onClick={handleSync} disabled={isSaving} className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-neutral-900 to-neutral-950 border border-neutral-800 hover:border-red-500 hover:text-red-400 text-white font-bold text-xs rounded-xl transition-all cursor-pointer disabled:opacity-50"><BsSave className="w-3.5 h-3.5" /> {isSaving ? t.syncingBtn : t.syncBtn}</button>
                </div>
            </div>
        </Fragment>
    );
}