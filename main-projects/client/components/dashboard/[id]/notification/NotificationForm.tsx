"use client";

import { Fragment, useEffect, useState } from "react";
import { BsPlusCircle, BsYoutube, BsTwitch, BsLink45Deg, BsExclamationTriangle, BsX, BsCheckCircle } from "react-icons/bs";
import { StreamFeed } from "./Component";
import { addNotificationFeed } from "@/components/dashboard/[id]/notification/action";

export const PLATFORM_CONFIG = [
    {
        id: "youtube" as const,
        name: "YouTube",
        color: "bg-red-600 border-red-500 text-white",
        icon: BsYoutube
    },
    {
        id: "twitch" as const,
        name: "Twitch",
        color: "bg-purple-600 border-purple-500 text-white",
        icon: BsTwitch
    },
];

const MAX_FEEDS_PER_PLATFORM = 5;

interface DiscordChannel {
    id: string;
    name: string;
    type: number;
}

interface NotificationFormProps {
    serverId: string;
    channels: DiscordChannel[];
    lang: "en" | "id";
    currentCount: { youtube: number; twitch: number };
    onFeedAdded: (feed: StreamFeed) => void;
    lockedPlatform?: "youtube" | "twitch";
}

const content = {
    en: {
        title: "// ADD_STREAM_VECTOR",
        platformLabel: "SELECT PLATFORM VECTOR",
        streamerLabel: "CHANNEL ID / URL",
        channelLabel: "TARGET DISCORD DISPATCH",
        messageTypeLabel: "DISPATCH FORMAT",
        messageTypePlain: "Plain Text",
        messageTypeEmbed: "Embed Message",
        messageTypeEmbedHint: "Sent as a rich embed instead of plain text. {link} and {channel.url} are auto-wrapped to prevent duplicate link previews.",
        messageLabel: "CUSTOM BROADCAST TELEMETRY",
        messagePlaceholder: "Hey @everyone, {channel.name} is now LIVE! Watch: {link}",
        variablesLabel: "Variables:",
        btnSubmit: "INITIALIZE STREAM LINK",
        loading: "SYNCING CONNECTIONS...",
        alertSuccess: "Stream vector initialized successfully!",
        limitReached: "Limit reached ({max}/{max}) for this platform. Remove a feed to add another.",
        slotsLeft: "{count}/{max} slots used",
        placeholders: {
            youtube: "UC7_YxT-KID8BUm5rKXc555A or /channel/ URL",
            twitch: "streamer_username (e.g. glitchtrap_live)"
        },
        errors: {
            INVALID: "Invalid data - make sure every field is filled in correctly.",
            NOT_FOUND: "Channel not found on that platform. Double-check the ID/username.",
            LIMIT_OR_DUPLICATE: "This channel is already registered, or the slot limit for this platform has been reached.",
            UNKNOWN: "Something went wrong while saving. Please try again."
        }
    },
    id: {
        title: "// TAMBAH_VEKTOR_ALIRAN",
        platformLabel: "PILIH VEKTOR PLATFORM",
        streamerLabel: "ID CHANNEL / URL",
        channelLabel: "TARGET PENGIRIMAN DISCORD",
        messageTypeLabel: "FORMAT PENGIRIMAN",
        messageTypePlain: "Teks Biasa",
        messageTypeEmbed: "Pesan Embed",
        messageTypeEmbedHint: "Dikirim sebagai embed, bukan teks biasa. {link} dan {channel.url} otomatis dibungkus biar nggak numpuk preview link.",
        messageLabel: "TELEMETRI SIARAN KUSTOM",
        messagePlaceholder: "Halo @everyone, {channel.name} sekarang LIVE! Tonton: {link}",
        variablesLabel: "Variabel:",
        btnSubmit: "INISIALISASI TAUTAN ALIRAN",
        loading: "MENYINKRONKAN KONEKSI...",
        alertSuccess: "Vektor aliran berhasil diinisialisasi!",
        limitReached: "Batas tercapai ({max}/{max}) untuk platform ini. Hapus salah satu feed dulu buat nambah lagi.",
        slotsLeft: "{count}/{max} slot terpakai",
        placeholders: {
            youtube: "UC7_YxT-KID8BUm5rKXc555A atau URL /channel/",
            twitch: "username_streamer (cth: glitchtrap_live)"
        },
        errors: {
            INVALID: "Data tidak valid - pastikan semua kolom terisi dengan benar.",
            NOT_FOUND: "Channel tidak ditemukan di platform tersebut. Cek lagi ID/username-nya.",
            LIMIT_OR_DUPLICATE: "Channel ini sudah terdaftar, atau batas slot untuk platform ini sudah tercapai.",
            UNKNOWN: "Terjadi kesalahan saat menyimpan. Coba lagi."
        }
    }
};

export default function NotificationForm({ serverId, channels, lang, currentCount, onFeedAdded, lockedPlatform }: NotificationFormProps) {
    const t = content[lang];

    // States
    const [selectedPlatform, setSelectedPlatform] = useState<typeof PLATFORM_CONFIG[number]["id"]>(lockedPlatform || "youtube");
    const [channelInput, setChannelInput] = useState("");
    const [targetChannel, setTargetChannel] = useState(channels[0]?.id || "");
    const [messageType, setMessageType] = useState<"plain" | "embed">("plain");
    const [customMessage, setCustomMessage] = useState("");
    const [isLoading, setIsLoading] = useState(false);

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

    const activePlatform = PLATFORM_CONFIG.find(p => p.id === selectedPlatform) || PLATFORM_CONFIG[0];
    const isLimitReached = currentCount[selectedPlatform] >= MAX_FEEDS_PER_PLATFORM;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!channelInput || !targetChannel || isLimitReached) return;

        setIsLoading(true);

        const result = await addNotificationFeed(serverId, {
            platform: selectedPlatform,
            channelInput,
            discordChannelId: targetChannel,
            customMessage,
            messageType
        });

        if (result.success) {
            onFeedAdded(result.feed as StreamFeed);
            setChannelInput("");
            setCustomMessage("");
            setToast({
                show: true,
                type: "success",
                message: t.alertSuccess
            });
        } else {
            setToast({
                show: true,
                type: "error",
                message: t.errors[result.errorCode] || t.errors.UNKNOWN
            });
        }

        setIsLoading(false);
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
                                {toast.type === "success" ? "// VECTOR_INITIALIZED" : "// CORE_ERROR"}
                            </strong>
                            <p className="leading-relaxed opacity-90 font-sans">{toast.message}</p>
                        </div>

                        <button 
                            type="button"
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

            <form onSubmit={handleSubmit} className="p-4 md:p-6 bg-neutral-900/30 border border-neutral-900 rounded-xl space-y-5 w-full">
                <h3 className="text-xs font-bold text-purple-400 tracking-wider">
                    {t.title}
                </h3>

                {/* 1. SELEKTOR PLATFORM DINAMIS (terkunci jika halaman khusus 1 platform) */}
                {lockedPlatform ? (
                    <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-neutral-950/70 border border-neutral-800 text-[11px] font-mono">
                        <span className="inline-flex items-center gap-2 text-gray-200 font-bold">
                            <activePlatform.icon className={`w-4 h-4 ${lockedPlatform === "youtube" ? "text-red-400" : "text-purple-400"}`} />
                            {activePlatform.name}
                        </span>
                        <span className="text-[10px] text-gray-400">
                            {currentCount[lockedPlatform]}/{MAX_FEEDS_PER_PLATFORM}
                        </span>
                    </div>
                ) : (
                    <div className="space-y-2">
                        <label className="text-[10px] text-gray-500 font-mono tracking-widest block">{t.platformLabel}</label>
                        <div className="grid grid-cols-2 gap-2">
                            {PLATFORM_CONFIG.map((platform) => {
                                const IconComponent = platform.icon;
                                const isSelected = selectedPlatform === platform.id;
                                const count = currentCount[platform.id];
                                return (
                                    <button
                                        key={platform.id}
                                        type="button"
                                        onClick={() => { setSelectedPlatform(platform.id); }}
                                        className={`flex flex-col items-center justify-center gap-1 py-2.5 rounded-lg border font-mono text-xs font-bold transition-all cursor-pointer ${
                                            isSelected
                                            ? platform.color
                                            : "bg-neutral-950 border-neutral-900 text-gray-400 hover:border-neutral-800 hover:text-gray-200"
                                        }`}
                                    >
                                        <span className="flex items-center gap-2">
                                            <IconComponent className="w-4 h-4" />
                                            {platform.name}
                                        </span>
                                        <span className={`text-[9px] font-normal ${isSelected ? "text-white/80" : "text-gray-600"}`}>
                                            {count}/{MAX_FEEDS_PER_PLATFORM}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* 2. INPUT ID CHANNEL */}
                <div className="space-y-2">
                    <label className="text-[10px] text-gray-500 font-mono tracking-widest block">{t.streamerLabel}</label>
                    <div className="relative">
                        <input
                            type="text"
                            required
                            placeholder={t.placeholders[activePlatform.id]}
                            value={channelInput}
                            onChange={(e) => setChannelInput(e.target.value)}
                            disabled={isLimitReached}
                            className="w-full pl-9 pr-3 py-2 bg-neutral-950 border border-neutral-900 rounded-lg text-xs font-mono focus:outline-none focus:border-purple-500 text-gray-200 transition-colors disabled:opacity-40"
                        />
                        <BsLink45Deg className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-600 w-4 h-4" />
                    </div>
                </div>

                {/* 3. TARGET TEXT CHANNEL DISCORD */}
                <div className="space-y-2">
                    <label className="text-[10px] text-gray-500 font-mono tracking-widest block">{t.channelLabel}</label>
                    <select
                        value={targetChannel}
                        onChange={(e) => setTargetChannel(e.target.value)}
                        disabled={isLimitReached}
                        className="w-full px-3 py-2 bg-neutral-950 border border-neutral-900 rounded-lg text-xs font-mono focus:outline-none focus:border-purple-500 text-gray-200 transition-colors disabled:opacity-40 cursor-pointer"
                    >
                        {channels.filter((ch) => ch.type === 0 || ch.type === 5).map((ch) => (
                            <option key={ch.id} value={ch.id}>
                                #{ch.name.toLowerCase()}
                            </option>
                        ))}
                    </select>
                </div>

                {/* 4. FORMAT PENGIRIMAN: PLAIN TEXT vs EMBED */}
                <div className="space-y-2">
                    <label className="text-[10px] text-gray-500 font-mono tracking-widest block">{t.messageTypeLabel}</label>
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={() => setMessageType("plain")}
                            disabled={isLimitReached}
                            className={`py-2 rounded-lg border font-mono text-[11px] font-bold transition-all cursor-pointer disabled:opacity-40 ${
                                messageType === "plain"
                                ? "bg-neutral-800 border-neutral-700 text-white"
                                : "bg-neutral-950 border-neutral-900 text-gray-500 hover:border-neutral-800 hover:text-gray-300"
                            }`}
                        >
                            {t.messageTypePlain}
                        </button>
                        <button
                            type="button"
                            onClick={() => setMessageType("embed")}
                            disabled={isLimitReached}
                            className={`py-2 rounded-lg border font-mono text-[11px] font-bold transition-all cursor-pointer disabled:opacity-40 ${
                                messageType === "embed"
                                ? "bg-purple-600 border-purple-500 text-white"
                                : "bg-neutral-950 border-neutral-900 text-gray-500 hover:border-neutral-800 hover:text-gray-300"
                            }`}
                        >
                            {t.messageTypeEmbed}
                        </button>
                    </div>
                    {messageType === "embed" && (
                        <p className="text-[9px] text-gray-600 font-sans leading-relaxed">{t.messageTypeEmbedHint}</p>
                    )}
                </div>

                {/* 5. PESAN KUSTOM NOTIFIKASI */}
                <div className="space-y-2">
                    <label className="text-[10px] text-gray-500 font-mono tracking-widest block">{t.messageLabel}</label>
                    <textarea
                        rows={3}
                        placeholder={t.messagePlaceholder}
                        value={customMessage}
                        onChange={(e) => setCustomMessage(e.target.value)}
                        disabled={isLimitReached}
                        className="w-full px-3 py-2 bg-neutral-950 border border-neutral-900 rounded-lg text-xs font-sans focus:outline-none focus:border-purple-500 text-gray-200 transition-colors resize-none disabled:opacity-40"
                    />
                    <div className="text-[9px] text-gray-600 font-mono block leading-relaxed">
                        {t.variablesLabel} <span className="text-purple-400">{`{channel.name}`}</span>, <span className="text-purple-400">{`{channel.url}`}</span>, <span className="text-purple-400">{`{link}`}</span>
                    </div>
                </div>

                {/* PESAN LIMIT / WARNING */}
                {isLimitReached && (
                    <div className="flex items-start gap-2 p-2.5 bg-amber-950/20 border border-amber-800/40 rounded-lg text-[10px] text-amber-300 font-sans leading-relaxed">
                        <BsExclamationTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        {t.limitReached.replaceAll("{max}", String(MAX_FEEDS_PER_PLATFORM))}
                    </div>
                )}

                {/* BUTTON SUBMIT */}
                <button
                    type="submit"
                    disabled={isLoading || isLimitReached}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800/40 disabled:cursor-not-allowed text-white font-bold rounded-lg tracking-wider text-xs transition-colors shadow-[0_0_15px_rgba(147,51,234,0.2)] cursor-pointer"
                >
                    <BsPlusCircle className="w-4 h-4" />
                    {isLoading ? t.loading : t.btnSubmit}
                </button>
            </form>
        </Fragment>
    );
}