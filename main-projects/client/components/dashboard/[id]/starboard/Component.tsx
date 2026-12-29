"use client";

import { useState, useRef, useEffect } from "react";
import { BsStar, BsHash, BsSliders, BsCheck2, BsX, BsShieldLock, BsEmojiSmile, BsCheckCircle, BsExclamationTriangle } from "react-icons/bs";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/dashboard/[id]/Sidebar";
import dynamic from "next/dynamic";
import type { Theme } from "emoji-picker-react";
import { saveStarboardConfiguration } from "@/components/dashboard/[id]/starboard/action";

// Pustaka emoji besar: baru diunduh saat picker dibuka, bukan saat halaman dimuat.
const EmojiPicker = dynamic(() => import("emoji-picker-react"), {
    ssr: false,
    loading: () => <div className="h-[350px] w-[300px] animate-pulse rounded-lg bg-neutral-900" />,
});

interface DiscordRole {
    id: string;
    name: string;
    color?: string;
}

interface StarboardConfig {
    channelId: string;
    threshold: number;
    emoji: string;
    allowSelfStar: boolean;
    ignoreBotChannels: boolean;
    blacklistedChannels: string[];
    blacklistedRoles: string[];
}

interface StarboardData {
    guild: {
        info: any;
        channels: { id: string; name: string, type: number }[];
        roles: DiscordRole[];
    };
    config: StarboardConfig;
}

interface StarboardClientProps {
    user: any;
    serverId: string;
    initialLang: "en" | "id";
    initialData: StarboardData;
}

const content = {
    en: {
        nodeTitle: "STARBOARD_CONTROL_NODE",
        mainTitle: "Starboard Settings",
        subTitle: "Highlight popular server messages automatically into a dedicated starboard channel.",
        targetChannel: "Target Channel",
        targetChannelDesc: "Messages reaching the star threshold will be forwarded here.",
        minStar: "Minimum Stars Required",
        minStarDesc: "Amount of star reactions needed before a message is posted.",
        emojiTitle: "Starboard Emoji",
        emojiDesc: "Click the picker below to choose any emoji as your starboard reaction.",
        blacklistedChannels: "Blacklisted Channels",
        blacklistedChannelsDesc: "Messages from these channels will never be sent to starboard.",
        blacklistedRoles: "Blacklisted Roles",
        blacklistedRolesDesc: "Users with these roles cannot have their messages sent to starboard.",
        selectChannel: "Select channel to blacklist...",
        selectRole: "Select role to blacklist...",
        extraRules: "Additional Rules",
        selfStar: "Allow Self-Star",
        selfStarDesc: "Permit message authors to star their own messages.",
        ignoreBots: "Ignore Bot Channels",
        ignoreBotsDesc: "Skip reaction counting in designated bot command channels.",
        saveBtn: "SAVE_CHANGES",
        savingBtn: "SAVING...",
        savedBtn: "SAVED!",
        toastSuccess: "Starboard configuration updated successfully!",
        toastFailed: "Failed to save starboard configuration."
    },
    id: {
        nodeTitle: "SIMPUL_KONTROL_STARBOARD",
        mainTitle: "Pengaturan Starboard",
        subTitle: "Sematkan pesan populer dari server kamu ke channel khusus secara otomatis.",
        targetChannel: "Channel Tujuan",
        targetChannelDesc: "Pesan yang mencapai ambang batas bintang akan dikirim ke sini.",
        minStar: "Minimum Reaksi Bintang",
        minStarDesc: "Jumlah minimum bintang yang diperlukan sebelum diposting.",
        emojiTitle: "Emoji Starboard",
        emojiDesc: "Klik tombol di bawah untuk memilih emoji dari daftar emoji lengkap.",
        blacklistedChannels: "Blacklist Channel",
        blacklistedChannelsDesc: "Pesan dari channel ini tidak akan pernah dikirim ke starboard.",
        blacklistedRoles: "Blacklist Peran",
        blacklistedRolesDesc: "Pengguna dengan peran ini pesannya tidak akan diposting ke starboard.",
        selectChannel: "Pilih channel untuk di-blacklist...",
        selectRole: "Pilih peran untuk di-blacklist...",
        extraRules: "Aturan Tambahan",
        selfStar: "Izinkan Self-Star",
        selfStarDesc: "Pembuat pesan boleh memberi bintang pada pesan sendiri.",
        ignoreBots: "Abaikan Channel Bot",
        ignoreBotsDesc: "Abaikan reaksi bintang pada pesan di dalam channel bot.",
        saveBtn: "SIMPAN_PERUBAHAN",
        savingBtn: "MENYIMPAN...",
        savedBtn: "TERSIMPAN!",
        toastSuccess: "Konfigurasi Starboard berhasil diperbarui!",
        toastFailed: "Gagal menyimpan konfigurasi Starboard."
    }
};

export default function Component({ user, serverId, initialData, initialLang }: StarboardClientProps) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const t = content[lang];

    // Form States
    const [selectedChannel, setSelectedChannel] = useState(initialData?.config?.channelId ?? "");
    const [starThreshold, setStarThreshold] = useState(initialData?.config?.threshold ?? 3);
    const [emoji, setEmoji] = useState(initialData?.config?.emoji ?? "⭐");
    const [allowSelfStar, setAllowSelfStar] = useState(initialData?.config?.allowSelfStar ?? false);
    const [ignoreBotChannels, setIgnoreBotChannels] = useState(initialData?.config?.ignoreBotChannels ?? true);

    // Emoji Picker Popover State & Ref
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const pickerRef = useRef<HTMLDivElement>(null);

    // Blacklist States
    const [blacklistedChannels, setBlacklistedChannels] = useState<string[]>(initialData?.config?.blacklistedChannels ?? []);
    const [blacklistedRoles, setBlacklistedRoles] = useState<string[]>(initialData?.config?.blacklistedRoles ?? []);

    const [isSaving, setIsSaving] = useState(false);
    const [savedSuccess, setSavedSuccess] = useState(false);

    // Toast State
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

    // Close picker when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
                setShowEmojiPicker(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const onLanguageChange = (selectedLang: "en" | "id") => {
        setLang(selectedLang);
        document.cookie = `NEXT_LOCALE=${selectedLang}; path=/; max-age=31536000; SameSite=Lax`;
    };

    const handleAddChannelBlacklist = (channelId: string) => {
        if (channelId && !blacklistedChannels.includes(channelId)) {
            setBlacklistedChannels([...blacklistedChannels, channelId]);
        }
    };

    const handleRemoveChannelBlacklist = (channelId: string) => {
        setBlacklistedChannels(blacklistedChannels.filter((id) => id !== channelId));
    };

    const handleAddRoleBlacklist = (roleId: string) => {
        if (roleId && !blacklistedRoles.includes(roleId)) {
            setBlacklistedRoles([...blacklistedRoles, roleId]);
        }
    };

    const handleRemoveRoleBlacklist = (roleId: string) => {
        setBlacklistedRoles(blacklistedRoles.filter((id) => id !== roleId));
    };

    const handleSave = async () => {
        setIsSaving(true);
        setSavedSuccess(false);

        const payload = {
            channelId: selectedChannel,
            threshold: starThreshold,
            emoji,
            allowSelfStar,
            ignoreBotChannels,
            blacklistedChannels,
            blacklistedRoles,
        };

        const result = await saveStarboardConfiguration(serverId, payload);
        setIsSaving(false);

        if (result.success) {
            setSavedSuccess(true);
            setToast({
                show: true,
                type: "success",
                message: t.toastSuccess
            });
            setTimeout(() => setSavedSuccess(false), 3000);
        } else {
            setToast({
                show: true,
                type: "error",
                message: result.message || t.toastFailed
            });
        }
    };

    return (
        <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-purple-500 selection:text-black">
            <Navbar user={user} currentLang={lang} changeLang={onLanguageChange} />

            {/* TOAST NOTIFICATION */}
            {toast.show && (
                <div className="fixed bottom-5 right-5 z-50 animate-[slideIn_0.2s_ease-out] font-mono text-xs">
                    <div className={`p-4 rounded-xl border flex items-start gap-3 min-w-[320px] max-w-md backdrop-blur-md shadow-[0_0_30px_rgba(0,0,0,0.5)] transition-all ${
                        toast.type === "success" 
                            ? "bg-emerald-950/80 border-emerald-500/50 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.15)]" 
                            : "bg-red-950/80 border-red-500/50 text-red-300 shadow-[0_0_20px_rgba(239,68,68,0.15)]"
                    }`}>
                        {toast.type === "success" ? (
                            <BsCheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                            <BsExclamationTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                        )}
                        
                        <div className="flex-1 space-y-1">
                            <strong className="block text-white uppercase tracking-wider text-[10px]">
                                {toast.type === "success" ? "// CONFIG_SAVED" : "// CORE_ERROR"}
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
                    <div className={`h-1 rounded-b-xl animate-[progress_4s_linear] ${
                        toast.type === "success" ? "bg-emerald-500" : "bg-red-500"
                    }`} />
                </div>
            )}

            <style jsx global>{`
                @keyframes slideIn { from { transform: translateY(1rem); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
                @keyframes progress { from { width: 100%; } to { width: 0%; } }
            `}</style>

            <div className="flex pt-20 h-auto md:h-[calc(100vh)] overflow-y-auto md:overflow-hidden w-full">
                <Sidebar serverId={serverId} serverData={initialData?.guild?.info} lang={lang} />
                
                <main className="w-full md:flex-1 md:overflow-y-auto p-6 md:p-8 bg-[#09070c] scroll-smooth pb-28 md:pb-12">
                    <div className="w-full max-w-5xl space-y-8 font-mono text-xs text-gray-300">
                        
                        {/* HEADLINE SECTION */}
                        <div className="border-b border-neutral-800 pb-5 space-y-2">
                            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 text-[10px] text-purple-400 bg-purple-950/40 border border-purple-500/30 rounded-full">
                                <BsStar className="w-3 h-3 text-purple-400 animate-pulse" /> {t.nodeTitle}
                            </div>
                            <h1 className="text-2xl font-bold tracking-tight text-white">{t.mainTitle}</h1>
                            <p className="text-[11px] text-gray-400 font-sans">{t.subTitle}</p>
                        </div>

                        {/* MAIN SETTINGS GRID */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            
                            {/* Target Channel */}
                            <div className="bg-[#0c0a0f] border border-neutral-800/60 p-5 rounded-xl space-y-3">
                                <label className="font-bold text-white block text-xs">{t.targetChannel}</label>
                                <p className="text-xs text-gray-500 font-sans">{t.targetChannelDesc}</p>
                                <div className="relative">
                                    <select
                                        value={selectedChannel}
                                        onChange={(e) => setSelectedChannel(e.target.value)}
                                        className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-purple-500 transition-all appearance-none cursor-pointer"
                                    >
                                        <option value="">-- Select Channel --</option>
                                        {initialData?.guild?.channels?.filter(ch => ch.type === 0 || ch.type === 5).map((ch) => (
                                            <option key={ch.id} value={ch.id}>
                                                # {ch.name}
                                            </option>
                                        ))}
                                    </select>
                                    <BsHash className="absolute right-3 top-3 text-gray-500 pointer-events-none w-4 h-4" />
                                </div>
                            </div>

                            {/* Star Threshold */}
                            <div className="bg-[#0c0a0f] border border-neutral-800/60 p-5 rounded-xl space-y-3">
                                <label className="font-bold text-white block text-xs">{t.minStar} ({emoji})</label>
                                <p className="text-xs text-gray-500 font-sans">{t.minStarDesc}</p>
                                <input
                                    type="number"
                                    min={1}
                                    max={50}
                                    value={starThreshold}
                                    onChange={(e) => setStarThreshold(parseInt(e.target.value) || 1)}
                                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-purple-500 transition-all"
                                />
                            </div>

                            {/* EMOJI PICKER INTERACTION */}
                            <div className="bg-[#0c0a0f] border border-neutral-800/60 p-5 rounded-xl space-y-3 md:col-span-2">
                                <label className="font-bold text-white block text-xs flex items-center gap-2">
                                    <BsEmojiSmile className="text-purple-400" /> {t.emojiTitle}
                                </label>
                                <p className="text-xs text-gray-500 font-sans">{t.emojiDesc}</p>
                                
                                <div className="relative inline-block" ref={pickerRef}>
                                    <button
                                        type="button"
                                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                                        className="flex items-center gap-3 px-4 py-2.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 hover:border-purple-500/50 rounded-xl transition-all cursor-pointer group"
                                    >
                                        <span className="text-2xl group-hover:scale-110 transition-transform">{emoji}</span>
                                        <div className="text-left font-sans">
                                            <span className="text-xs text-white font-bold block">Current: {emoji}</span>
                                            <span className="text-[10px] text-purple-400 uppercase font-mono">Click to change</span>
                                        </div>
                                    </button>

                                    {/* POPOVER PICKER */}
                                    {showEmojiPicker && (
                                        <div className="absolute top-14 left-0 z-50 shadow-2xl rounded-2xl overflow-hidden border border-neutral-800">
                                            <EmojiPicker
                                                theme={"dark" as Theme}
                                                onEmojiClick={(emojiData) => {
                                                    setEmoji(emojiData.emoji);
                                                    setShowEmojiPicker(false);
                                                }}
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Additional Toggles */}
                            <div className="bg-[#0c0a0f] border border-neutral-800/60 p-5 rounded-xl space-y-4 md:col-span-2">
                                <label className="font-bold text-white block text-xs">{t.extraRules}</label>

                                <div className="flex items-center justify-between border-t border-neutral-900 pt-3">
                                    <div>
                                        <span className="text-xs text-gray-300 block">{t.selfStar}</span>
                                        <span className="text-[10px] text-gray-500 font-sans">{t.selfStarDesc}</span>
                                    </div>
                                    <input
                                        type="checkbox"
                                        checked={allowSelfStar}
                                        onChange={(e) => setAllowSelfStar(e.target.checked)}
                                        className="accent-purple-600 w-4 h-4 cursor-pointer"
                                    />
                                </div>

                                <div className="flex items-center justify-between border-t border-neutral-900 pt-3">
                                    <div>
                                        <span className="text-xs text-gray-300 block">{t.ignoreBots}</span>
                                        <span className="text-[10px] text-gray-500 font-sans">{t.ignoreBotsDesc}</span>
                                    </div>
                                    <input
                                        type="checkbox"
                                        checked={ignoreBotChannels}
                                        onChange={(e) => setIgnoreBotChannels(e.target.checked)}
                                        className="accent-purple-600 w-4 h-4 cursor-pointer"
                                    />
                                </div>
                            </div>

                            {/* BLACKLIST CHANNELS */}
                            <div className="bg-[#0c0a0f] border border-neutral-800/60 p-5 rounded-xl space-y-3 md:col-span-2">
                                <label className="font-bold text-white block text-xs flex items-center gap-2">
                                    <BsShieldLock className="text-red-400" /> {t.blacklistedChannels}
                                </label>
                                <p className="text-xs text-gray-500 font-sans">{t.blacklistedChannelsDesc}</p>
                                
                                <select
                                    value=""
                                    onChange={(e) => handleAddChannelBlacklist(e.target.value)}
                                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-purple-500 transition-all appearance-none cursor-pointer"
                                >
                                    <option value="">{t.selectChannel}</option>
                                    {initialData?.guild?.channels
                                        ?.filter((ch) => !blacklistedChannels.includes(ch.id))
                                        .map((ch) => (
                                            <option key={ch.id} value={ch.id}>
                                                # {ch.name}
                                            </option>
                                        ))}
                                </select>

                                <div className="flex flex-wrap gap-2 pt-2">
                                    {blacklistedChannels.map((channelId) => {
                                        const channel = initialData?.guild?.channels?.find((ch) => ch.id === channelId);
                                        return (
                                            <div
                                                key={channelId}
                                                className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-950/30 border border-red-500/30 text-red-400 rounded-md text-[11px]"
                                            >
                                                <BsHash className="w-3.5 h-3.5" />
                                                <span>{channel?.name || channelId}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveChannelBlacklist(channelId)}
                                                    className="hover:text-white transition-colors cursor-pointer ml-1"
                                                >
                                                    <BsX className="w-4 h-4" />
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* BLACKLIST ROLES */}
                            <div className="bg-[#0c0a0f] border border-neutral-800/60 p-5 rounded-xl space-y-3 md:col-span-2">
                                <label className="font-bold text-white block text-xs flex items-center gap-2">
                                    <BsShieldLock className="text-red-400" /> {t.blacklistedRoles}
                                </label>
                                <p className="text-xs text-gray-500 font-sans">{t.blacklistedRolesDesc}</p>

                                <select
                                    value=""
                                    onChange={(e) => handleAddRoleBlacklist(e.target.value)}
                                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-purple-500 transition-all appearance-none cursor-pointer"
                                >
                                    <option value="">{t.selectRole}</option>
                                    {initialData?.guild?.roles
                                        ?.filter((role) => !blacklistedRoles.includes(role.id))
                                        .map((role) => (
                                            <option key={role.id} value={role.id}>
                                                @ {role.name}
                                            </option>
                                        ))}
                                </select>

                                <div className="flex flex-wrap gap-2 pt-2">
                                    {blacklistedRoles.map((roleId) => {
                                        const role = initialData?.guild?.roles?.find((r) => r.id === roleId);
                                        return (
                                            <div
                                                key={roleId}
                                                className="inline-flex items-center gap-1.5 px-3 py-1 bg-neutral-900 border border-neutral-700 text-gray-200 rounded-md text-[11px]"
                                            >
                                                <span
                                                    className="w-2 h-2 rounded-full shrink-0"
                                                    style={{ backgroundColor: role?.color || "#a3a3a3" }}
                                                />
                                                <span>@{role?.name || roleId}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveRoleBlacklist(roleId)}
                                                    className="hover:text-red-400 transition-colors cursor-pointer ml-1"
                                                >
                                                    <BsX className="w-4 h-4" />
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                        </div>

                        {/* BOTTOM ACTION BAR */}
                        <div className="pt-6 border-t border-neutral-800 flex items-center justify-end">
                            <button
                                onClick={handleSave}
                                disabled={isSaving}
                                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-500 disabled:bg-purple-950 text-white rounded-lg font-bold shadow-[0_0_15px_rgba(147,51,234,0.3)] transition-all cursor-pointer border border-purple-400/30 text-xs w-full md:w-auto"
                            >
                                {savedSuccess ? <BsCheck2 className="w-4 h-4 text-green-400" /> : <BsSliders className="w-4 h-4" />}
                                <span>{isSaving ? t.savingBtn : savedSuccess ? t.savedBtn : t.saveBtn}</span>
                            </button>
                        </div>

                    </div>
                </main>
            </div>
        </div>
    );
}