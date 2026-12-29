"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
    BsMegaphone,
    BsHash,
    BsImage,
    BsSend,
    BsX,
    BsCheckCircleFill,
    BsExclamationTriangleFill,
    BsAt,
    BsClockHistory
} from "react-icons/bs";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/dashboard/[id]/Sidebar";
import defaultLogo from "@/assets/logo.png";
import { sendAnnouncementAction } from "./actions";
import AnnouncementHistory from "./History";

const MAX_IMAGES = 2;
const MAX_IMAGE_SIZE_BYTES = 8 * 1024 * 1024;
const MAX_CONTENT_LENGTH = 2000;
const ALLOWED_MIME = ["image/png", "image/jpeg", "image/webp", "image/gif"];

interface DiscordChannel {
    id: string;
    name: string;
    type: number;
}

interface DiscordRole {
    id: string;
    name: string;
    color?: number;
}

interface AnnouncementData {
    guild: {
        info: any;
        channels: DiscordChannel[];
        roles?: DiscordRole[];
    };
}

interface AnnouncementClientProps {
    user: any;
    serverId: string;
    initialLang: "en" | "id";
    initialData: AnnouncementData;
}

type MentionType = "none" | "everyone" | "here" | "role";

interface SelectedImage {
    file: File;
    previewUrl: string;
}

const content = {
    en: {
        nodeTitle: "BROADCAST_DISPATCH_NODE",
        mainTitle: "Announcements",
        subTitle: "Send plain-text announcements with up to 2 images directly to any text or announcement channel.",
        tabCompose: "Send Announcement",
        tabHistory: "History",
        channelLabel: "TARGET CHANNEL",
        channelPlaceholder: "Select a channel...",
        mentionLabel: "MENTION",
        mentionNone: "No mention",
        mentionEveryone: "@everyone",
        mentionHere: "@here",
        mentionRole: "Specific role",
        rolePlaceholder: "Select a role...",
        messageLabel: "MESSAGE (PLAIN TEXT)",
        messagePlaceholder: "Write your announcement message here...",
        imagesLabel: "IMAGES (OPTIONAL)",
        imagesHint: "PNG, JPG, WEBP, or GIF — max 8 MB each",
        addImage: "Add image",
        limitReached: "Maximum 2 images attached",
        sendBtn: "SEND ANNOUNCEMENT",
        sendingBtn: "SENDING...",
        previewTitle: "LIVE PREVIEW",
        previewEmpty: "Your announcement preview will appear here.",
        sentSuccess: "Announcement sent successfully!",
        errNoChannel: "Please select a target channel first.",
        errEmpty: "Please enter a message or attach at least 1 image.",
        errTooLong: "Message exceeds 2000 characters (including mention).",
        errNoRole: "Please select a role to mention.",
        errInvalidType: "Unsupported image format. Use PNG, JPG, WEBP, or GIF.",
        errTooLarge: "Each image must be 8 MB or smaller.",
        errMaxImages: "You can only attach up to 2 images.",
        botTag: "APP",
        todayAt: "Today"
    },
    id: {
        nodeTitle: "SIMPUL_SIARAN_PENGUMUMAN",
        mainTitle: "Pengumuman",
        subTitle: "Kirim pengumuman teks biasa (plain text) dengan maksimal 2 gambar langsung ke channel teks atau announcement.",
        tabCompose: "Kirim Pengumuman",
        tabHistory: "Riwayat",
        channelLabel: "CHANNEL TUJUAN",
        channelPlaceholder: "Pilih channel...",
        mentionLabel: "MENTION",
        mentionNone: "Tanpa mention",
        mentionEveryone: "@everyone",
        mentionHere: "@here",
        mentionRole: "Role tertentu",
        rolePlaceholder: "Pilih role...",
        messageLabel: "PESAN (PLAIN TEXT)",
        messagePlaceholder: "Tulis isi pengumuman di sini...",
        imagesLabel: "GAMBAR (OPSIONAL)",
        imagesHint: "PNG, JPG, WEBP, atau GIF — maks 8 MB per file",
        addImage: "Tambah gambar",
        limitReached: "Batas maksimal 2 gambar tercapai",
        sendBtn: "KIRIM PENGUMUMAN",
        sendingBtn: "MENGIRIM...",
        previewTitle: "PRATINJAU LANGSUNG",
        previewEmpty: "Pratinjau pengumuman akan muncul di sini.",
        sentSuccess: "Pengumuman berhasil dikirim!",
        errNoChannel: "Pilih channel tujuan terlebih dahulu.",
        errEmpty: "Isi pesan atau lampirkan minimal 1 gambar.",
        errTooLong: "Panjang pesan melebihi 2000 karakter (termasuk mention).",
        errNoRole: "Pilih role yang ingin di-mention.",
        errInvalidType: "Format gambar tidak didukung. Gunakan PNG, JPG, WEBP, atau GIF.",
        errTooLarge: "Ukuran maksimal gambar adalah 8 MB per file.",
        errMaxImages: "Maksimal hanya 2 gambar yang dapat dilampirkan.",
        botTag: "APP",
        todayAt: "Hari ini"
    }
};

export default function AnnouncementComponent({ user, serverId, initialLang, initialData }: AnnouncementClientProps) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const [activeView, setActiveView] = useState<"compose" | "history">("compose");
    const t = content[lang];

    const onLanguageChange = (selectedLang: "en" | "id") => {
        setLang(selectedLang);
        document.cookie = `NEXT_LOCALE=${selectedLang}; path=/; max-age=31536000; SameSite=Lax`;
    };

    const textChannels = useMemo(() => {
        const list = initialData.guild?.channels || [];
        return list.filter((c) => c.type === 0 || c.type === 5);
    }, [initialData.guild?.channels]);

    const roles = useMemo(() => {
        const list = initialData.guild?.roles || [];
        return list.filter((r) => r.id !== serverId && r.name !== "@everyone");
    }, [initialData.guild?.roles, serverId]);

    const [channelId, setChannelId] = useState<string>(textChannels[0]?.id || "");
    const [mentionType, setMentionType] = useState<MentionType>("none");
    const [mentionRoleId, setMentionRoleId] = useState<string>("");
    const [message, setMessage] = useState<string>("");
    const [images, setImages] = useState<SelectedImage[]>([]);
    const [sending, setSending] = useState(false);
    const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
    const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

    const fileInputRef = useRef<HTMLInputElement>(null);

    // Bersihkan object URL saat unmount
    useEffect(() => {
        return () => {
            images.forEach((img) => URL.revokeObjectURL(img.previewUrl));
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const selectedRole = roles.find((r) => r.id === mentionRoleId);
    const selectedChannel = textChannels.find((c) => c.id === channelId);

    const mentionDisplayPrefix = useMemo(() => {
        if (mentionType === "everyone") return message.trim().startsWith("@everyone") ? "" : "@everyone";
        if (mentionType === "here") return message.trim().startsWith("@here") ? "" : "@here";
        if (mentionType === "role" && selectedRole) {
            return message.trim().startsWith(`<@&${selectedRole.id}>`) ? "" : `@${selectedRole.name}`;
        }
        return "";
    }, [mentionType, message, selectedRole]);

    const mentionRawPrefix = useMemo(() => {
        if (mentionType === "everyone") return message.trim().startsWith("@everyone") ? "" : "@everyone";
        if (mentionType === "here") return message.trim().startsWith("@here") ? "" : "@here";
        if (mentionType === "role" && mentionRoleId) {
            const tag = `<@&${mentionRoleId}>`;
            return message.trim().startsWith(tag) ? "" : tag;
        }
        return "";
    }, [mentionType, message, mentionRoleId]);

    const estimatedLength = useMemo(() => {
        const trimmed = message.trim();
        if (mentionRawPrefix && trimmed) return mentionRawPrefix.length + 1 + trimmed.length;
        if (mentionRawPrefix) return mentionRawPrefix.length;
        return trimmed.length;
    }, [mentionRawPrefix, message]);

    const handleFilesSelected = (fileList: FileList | null) => {
        if (!fileList || fileList.length === 0) return;
        setFeedback(null);

        const next: SelectedImage[] = [...images];
        for (const file of Array.from(fileList)) {
            if (next.length >= MAX_IMAGES) {
                setFeedback({ type: "error", text: t.errMaxImages });
                break;
            }
            if (!ALLOWED_MIME.includes(file.type)) {
                setFeedback({ type: "error", text: t.errInvalidType });
                continue;
            }
            if (file.size > MAX_IMAGE_SIZE_BYTES) {
                setFeedback({ type: "error", text: t.errTooLarge });
                continue;
            }
            next.push({
                file,
                previewUrl: URL.createObjectURL(file)
            });
        }
        setImages(next);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const removeImage = (idx: number) => {
        setImages((prev) => {
            const target = prev[idx];
            if (target) URL.revokeObjectURL(target.previewUrl);
            return prev.filter((_, i) => i !== idx);
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setFeedback(null);

        if (!channelId) {
            setFeedback({ type: "error", text: t.errNoChannel });
            return;
        }
        if (mentionType === "role" && !mentionRoleId) {
            setFeedback({ type: "error", text: t.errNoRole });
            return;
        }
        if (!message.trim() && images.length === 0 && mentionType === "none") {
            setFeedback({ type: "error", text: t.errEmpty });
            return;
        }
        if (estimatedLength > MAX_CONTENT_LENGTH) {
            setFeedback({ type: "error", text: t.errTooLong });
            return;
        }

        const formData = new FormData();
        formData.append("channelId", channelId);
        formData.append("content", message);
        formData.append("mentionType", mentionType);
        if (mentionType === "role" && mentionRoleId) {
            formData.append("mentionRoleId", mentionRoleId);
        }
        images.forEach((img) => {
            formData.append("images", img.file);
        });

        setSending(true);
        try {
            const result = await sendAnnouncementAction(serverId, formData);
            if (!result.ok) {
                setFeedback({ type: "error", text: result.error });
                return;
            }

            setFeedback({ type: "success", text: t.sentSuccess });
            setMessage("");
            setMentionType("none");
            setMentionRoleId("");
            images.forEach((img) => URL.revokeObjectURL(img.previewUrl));
            setImages([]);
            setHistoryRefreshKey((k) => k + 1);
        } finally {
            setSending(false);
        }
    };

    return (
        <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-purple-500 selection:text-black">
            <Navbar user={user} currentLang={lang} changeLang={onLanguageChange} />

            <div className="flex pt-20 h-auto md:h-[calc(100vh)] overflow-y-auto md:overflow-hidden w-full">
                <Sidebar serverId={serverId} serverData={initialData.guild?.info} lang={lang} />

                <main className="w-full md:flex-1 md:overflow-y-auto p-4 md:p-8 bg-[#09070c] scroll-smooth pb-24 md:pb-8">
                    <div className="w-full max-w-none space-y-6 md:space-y-8 font-mono text-xs text-gray-300">
                        {/* HEADER */}
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <div className="inline-flex items-center gap-2 px-2.5 py-0.5 text-[10px] text-purple-400 bg-purple-950/40 border border-purple-500/30 rounded-full">
                                    <BsMegaphone className="w-3 h-3 text-purple-400" /> {t.nodeTitle}
                                </div>
                                <h1 className="text-2xl font-bold tracking-tight text-white">{t.mainTitle}</h1>
                                <p className="text-[11px] text-gray-400 font-sans">{t.subTitle}</p>
                            </div>

                            {/* VIEW SWITCHER: MIRIP HALAMAN MODERATION */}
                            <div className="flex flex-wrap items-center gap-2 border-b border-neutral-800 pb-4">
                                <button
                                    type="button"
                                    onClick={() => setActiveView("compose")}
                                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[11px] font-bold uppercase transition-all cursor-pointer border ${
                                        activeView === "compose"
                                            ? "bg-purple-600/15 border-purple-500/40 text-purple-300"
                                            : "bg-neutral-900 border-neutral-800 text-gray-400 hover:text-white"
                                    }`}
                                >
                                    <BsSend /> {t.tabCompose}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveView("history")}
                                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[11px] font-bold uppercase transition-all cursor-pointer border ${
                                        activeView === "history"
                                            ? "bg-purple-600/15 border-purple-500/40 text-purple-300"
                                            : "bg-neutral-900 border-neutral-800 text-gray-400 hover:text-white"
                                    }`}
                                >
                                    <BsClockHistory /> {t.tabHistory}
                                </button>
                            </div>
                        </div>

                        {activeView === "compose" ? (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                            {/* FORM EDITOR */}
                            <form
                                onSubmit={handleSubmit}
                                className="lg:col-span-7 p-5 md:p-6 bg-neutral-900/30 border border-neutral-900 rounded-xl space-y-5"
                            >
                                {/* Channel Selector */}
                                <div className="space-y-2">
                                    <label className="flex items-center gap-1.5 text-[10px] text-gray-400 tracking-widest uppercase">
                                        <BsHash className="w-3.5 h-3.5 text-purple-400" />
                                        {t.channelLabel}
                                    </label>
                                    <select
                                        value={channelId}
                                        onChange={(e) => setChannelId(e.target.value)}
                                        className="w-full px-3.5 py-2.5 bg-neutral-950 border border-neutral-800 rounded-lg text-xs text-gray-200 font-sans focus:outline-none focus:border-purple-500/60"
                                    >
                                        <option value="">{t.channelPlaceholder}</option>
                                        {textChannels.map((ch) => (
                                            <option key={ch.id} value={ch.id}>
                                                # {ch.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Mention Selector */}
                                <div className="space-y-2">
                                    <label className="flex items-center gap-1.5 text-[10px] text-gray-400 tracking-widest uppercase">
                                        <BsAt className="w-3.5 h-3.5 text-purple-400" />
                                        {t.mentionLabel}
                                    </label>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                        {(
                                            [
                                                { value: "none", label: t.mentionNone },
                                                { value: "everyone", label: t.mentionEveryone },
                                                { value: "here", label: t.mentionHere },
                                                { value: "role", label: t.mentionRole }
                                            ] as { value: MentionType; label: string }[]
                                        ).map((opt) => (
                                            <button
                                                key={opt.value}
                                                type="button"
                                                onClick={() => setMentionType(opt.value)}
                                                className={`px-3 py-2 rounded-lg border text-[11px] font-sans transition-colors cursor-pointer ${
                                                    mentionType === opt.value
                                                        ? "bg-purple-950/40 border-purple-500/60 text-purple-300 font-semibold"
                                                        : "bg-neutral-950 border-neutral-800 text-gray-400 hover:border-neutral-700 hover:text-gray-200"
                                                }`}
                                            >
                                                {opt.label}
                                            </button>
                                        ))}
                                    </div>

                                    {mentionType === "role" && (
                                        <select
                                            value={mentionRoleId}
                                            onChange={(e) => setMentionRoleId(e.target.value)}
                                            className="w-full mt-2 px-3.5 py-2.5 bg-neutral-950 border border-neutral-800 rounded-lg text-xs text-gray-200 font-sans focus:outline-none focus:border-purple-500/60"
                                        >
                                            <option value="">{t.rolePlaceholder}</option>
                                            {roles.map((r) => (
                                                <option key={r.id} value={r.id}>
                                                    @{r.name}
                                                </option>
                                            ))}
                                        </select>
                                    )}
                                </div>

                                {/* Plain Text Message */}
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <label className="text-[10px] text-gray-400 tracking-widest uppercase">
                                            {t.messageLabel}
                                        </label>
                                        <span
                                            className={`text-[10px] font-mono ${
                                                estimatedLength > MAX_CONTENT_LENGTH ? "text-red-400" : "text-gray-500"
                                            }`}
                                        >
                                            {estimatedLength} / {MAX_CONTENT_LENGTH}
                                        </span>
                                    </div>
                                    <textarea
                                        value={message}
                                        onChange={(e) => setMessage(e.target.value)}
                                        rows={7}
                                        placeholder={t.messagePlaceholder}
                                        className="w-full px-3.5 py-3 bg-neutral-950 border border-neutral-800 rounded-lg text-xs text-gray-100 font-sans leading-relaxed focus:outline-none focus:border-purple-500/60 resize-y"
                                    />
                                </div>

                                {/* Images Upload (Max 2) */}
                                <div className="space-y-2.5">
                                    <div className="flex items-center justify-between">
                                        <label className="flex items-center gap-1.5 text-[10px] text-gray-400 tracking-widest uppercase">
                                            <BsImage className="w-3.5 h-3.5 text-purple-400" />
                                            {t.imagesLabel}
                                        </label>
                                        <span className="text-[10px] font-mono text-gray-500">
                                            {images.length} / {MAX_IMAGES}
                                        </span>
                                    </div>

                                    {images.length > 0 && (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            {images.map((img, idx) => (
                                                <div
                                                    key={img.previewUrl}
                                                    className="relative group rounded-lg overflow-hidden border border-neutral-800 bg-neutral-950"
                                                >
                                                    <img
                                                        src={img.previewUrl}
                                                        alt={img.file.name}
                                                        className="w-full h-36 object-cover"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => removeImage(idx)}
                                                        aria-label="Remove image"
                                                        className="absolute top-2 right-2 p-1.5 rounded-full bg-black/75 border border-neutral-700 text-gray-200 hover:text-red-400 hover:border-red-500/50 transition-colors cursor-pointer"
                                                    >
                                                        <BsX className="w-4 h-4" />
                                                    </button>
                                                    <div className="px-2.5 py-1.5 text-[10px] text-gray-400 font-sans truncate border-t border-neutral-900">
                                                        {img.file.name}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp,image/gif"
                                        multiple
                                        onChange={(e) => handleFilesSelected(e.target.files)}
                                        className="hidden"
                                    />

                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        disabled={images.length >= MAX_IMAGES}
                                        className="w-full py-3 px-4 rounded-lg border border-dashed border-neutral-700 bg-neutral-950/60 hover:border-purple-500/50 hover:bg-purple-950/10 text-gray-300 text-xs font-sans flex items-center justify-center gap-2 transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                                    >
                                        <BsImage className="w-3.5 h-3.5 text-purple-400" />
                                        {images.length >= MAX_IMAGES ? t.limitReached : t.addImage}
                                    </button>
                                    <p className="text-[10px] text-gray-500 font-sans">{t.imagesHint}</p>
                                </div>

                                {/* Feedback Banner */}
                                {feedback && (
                                    <div
                                        className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg border text-xs font-sans ${
                                            feedback.type === "success"
                                                ? "bg-emerald-950/30 border-emerald-800/50 text-emerald-300"
                                                : "bg-red-950/30 border-red-800/50 text-red-300"
                                        }`}
                                    >
                                        {feedback.type === "success" ? (
                                            <BsCheckCircleFill className="w-3.5 h-3.5 shrink-0" />
                                        ) : (
                                            <BsExclamationTriangleFill className="w-3.5 h-3.5 shrink-0" />
                                        )}
                                        <span>{feedback.text}</span>
                                    </div>
                                )}

                                {/* Submit */}
                                <div className="pt-1">
                                    <button
                                        type="submit"
                                        disabled={sending || estimatedLength > MAX_CONTENT_LENGTH}
                                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-[11px] tracking-wider transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                                    >
                                        <BsSend className="w-3.5 h-3.5" />
                                        {sending ? t.sendingBtn : t.sendBtn}
                                    </button>
                                </div>
                            </form>

                            {/* LIVE DISCORD PREVIEW */}
                            <div className="lg:col-span-5 p-5 md:p-6 bg-neutral-900/30 border border-neutral-900 rounded-xl space-y-4">
                                <div className="flex items-center justify-between border-b border-neutral-900 pb-3">
                                    <span className="text-[10px] text-gray-400 tracking-widest uppercase">
                                        {t.previewTitle}
                                    </span>
                                    {selectedChannel && (
                                        <span className="text-[10px] text-purple-300 font-sans">
                                            # {selectedChannel.name}
                                        </span>
                                    )}
                                </div>

                                <div className="p-4 bg-[#313338] rounded-lg flex items-start gap-3 font-sans">
                                    <Image
                                        src={defaultLogo}
                                        alt="Glitchtrap"
                                        width={40}
                                        height={40}
                                        className="w-10 h-10 rounded-full object-cover shrink-0 bg-neutral-900"
                                    />
                                    <div className="min-w-0 flex-1 space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-semibold text-white">Glitchtrap</span>
                                            <span className="px-1.5 py-0.5 text-[9px] font-bold bg-[#5865F2] text-white rounded">
                                                {t.botTag}
                                            </span>
                                            <span className="text-[10px] text-[#949BA4]">{t.todayAt}</span>
                                        </div>

                                        {!mentionDisplayPrefix && !message.trim() && images.length === 0 ? (
                                            <p className="text-xs text-[#949BA4] italic">{t.previewEmpty}</p>
                                        ) : (
                                            <div className="space-y-2">
                                                {(mentionDisplayPrefix || message.trim()) && (
                                                    <div className="text-sm text-[#DBDEE1] whitespace-pre-wrap break-words leading-snug">
                                                        {mentionDisplayPrefix && (
                                                            <span className="inline-block mr-1 px-1 rounded bg-[#5865F2]/30 text-[#C9CDFB] font-medium">
                                                                {mentionDisplayPrefix}
                                                            </span>
                                                        )}
                                                        {mentionDisplayPrefix && message.trim() ? <br /> : null}
                                                        {message}
                                                    </div>
                                                )}

                                                {images.length > 0 && (
                                                    <div
                                                        className={`grid gap-1.5 pt-1 ${
                                                            images.length === 2 ? "grid-cols-2" : "grid-cols-1"
                                                        }`}
                                                    >
                                                        {images.map((img) => (
                                                            <img
                                                                key={img.previewUrl}
                                                                src={img.previewUrl}
                                                                alt=""
                                                                className="w-full max-h-56 object-cover rounded-md"
                                                            />
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                        ) : (
                        <AnnouncementHistory
                            serverId={serverId}
                            lang={lang}
                            refreshKey={historyRefreshKey}
                        />
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
}
