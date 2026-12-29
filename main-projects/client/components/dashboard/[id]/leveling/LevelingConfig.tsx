"use client";

import { Fragment, useEffect, useState } from "react";
import { BsSave, BsInfoCircle, BsEyeSlash, BsShieldX, BsGift, BsTrash, BsX, BsCheckCircle, BsExclamationTriangle } from "react-icons/bs";
import { saveLevelingConfiguration } from "@/components/dashboard/[id]/leveling/action";

interface LevelingSettings {
    xp_rate: number;
    cooldown: number;
    announcement_channel: string;
    level_up_message: string;
    stack_roles: boolean;
    blacklisted_channels: string[];
    blacklisted_roles: string[];
}

interface LevelRoleReward {
    level: number;
    roleId: string;
}

interface DiscordRole {
    id: string;
    name: string;
    color?: string; // Heksadesimal bawaan Discord API
}

interface LevelingConfigProps {
    serverId: string;
    initialSettings: LevelingSettings;
    initialRoleRewards: LevelRoleReward[];
    channels: any[];
    roles: DiscordRole[];
    lang: "en" | "id";
}

const content = {
    en: {
        title: "// CONFIG_PARAMETERS",
        xpRateLabel: "XP Multiplier Rate",
        cooldownLabel: "Message Cooldown (Seconds)",
        channelLabel: "Level-Up Announcement Channel",
        channelDefaultOption: "↳ Default (channel where the message was sent)",
        levelUpMessageLabel: "Custom Level-Up Message",
        levelUpMessagePlaceholder: "GG {user}, you just reached level {level}!",
        levelUpMessageVariables: "Variables:",
        stackRolesLabel: "Stack Role Rewards",
        stackRolesDesc: "Keep previous role rewards when unlocking a higher tier. When off, only the highest unlocked tier role is kept.",
        blacklistChannels: "Blacklisted Text Channels",
        blacklistRoles: "Blacklisted Roles",
        selectChannel: "+ Add Channel to Blacklist",
        selectRole: "+ Add Role to Blacklist",
        rewardsSection: "// LEVEL_ROLE_REWARDS",
        rewardsDesc: "Give members a role automatically when they reach a certain level.",
        rewardLevelPlaceholder: "Level",
        rewardRolePlaceholder: "-- Select role --",
        addRewardBtn: "+ Add Reward",
        rewardsEmpty: "No level role rewards configured yet.",
        noticeText: "Adjusting core metrics will recalculate neural database weights on the next active message event.",
        saveBtn: "COMMIT CHANGES",
        savingBtn: "SYNCING...",
        alertSuccess: "Leveling configuration synced successfully!",
        alertError: "Failed to push leveling parameters to core system.",
        duplicateLevel: "A reward for that level already exists.",
    },
    id: {
        title: "// PARAMETER_KONFIGURASI",
        xpRateLabel: "Pengali Nilai XP (Multiplier)",
        cooldownLabel: "Jeda Waktu Pesan (Detik)",
        channelLabel: "Saluran Pengumuman Naik Level",
        channelDefaultOption: "↳ Default (saluran tempat pesan dikirim)",
        levelUpMessageLabel: "Pesan Kustom Naik Level",
        levelUpMessagePlaceholder: "Selamat {user}, kamu baru saja mencapai level {level}!",
        levelUpMessageVariables: "Variabel:",
        stackRolesLabel: "Tumpuk Hadiah Peran (Role)",
        stackRolesDesc: "Pertahankan role reward sebelumnya saat berhasil membuka tier yang lebih tinggi. Kalau dimatikan, cuma role tier tertinggi yang dipertahankan.",
        blacklistChannels: "Saluran Teks yang Diblacklist",
        blacklistRoles: "Peran (Role) yang Diblacklist",
        selectChannel: "+ Tambah Saluran ke Blacklist",
        selectRole: "+ Tambah Peran ke Blacklist",
        rewardsSection: "// HADIAH_ROLE_PER_LEVEL",
        rewardsDesc: "Berikan role otomatis ke anggota saat mencapai level tertentu.",
        rewardLevelPlaceholder: "Level",
        rewardRolePlaceholder: "-- Pilih role --",
        addRewardBtn: "+ Tambah Reward",
        rewardsEmpty: "Belum ada role reward level yang dikonfigurasi.",
        noticeText: "Penyesuaian metrik inti akan menghitung ulang bobot database neural pada pelatuk pesan aktif berikutnya.",
        saveBtn: "TERAPKAN PERUBAHAN",
        savingBtn: "MENYINKRONKAN...",
        alertSuccess: "Konfigurasi leveling berhasil disinkronkan!",
        alertError: "Gagal mengirim parameter leveling ke sistem inti.",
        duplicateLevel: "Reward untuk level itu sudah ada.",
    }
};

export default function LevelingConfig({ serverId, initialSettings, initialRoleRewards = [], channels, roles = [], lang }: LevelingConfigProps) {
    const t = content[lang];

    // Form Internal States
    const [xpRate, setXpRate] = useState(initialSettings.xp_rate);
    const [cooldown, setCooldown] = useState(initialSettings.cooldown);
    const [announcementChannel, setAnnouncementChannel] = useState(initialSettings.announcement_channel || "");
    const [levelUpMessage, setLevelUpMessage] = useState(initialSettings.level_up_message || "");
    const [stackRoles, setStackRoles] = useState(initialSettings.stack_roles);

    // Blacklist States (Array string ID)
    const [blacklistedChannels, setBlacklistedChannels] = useState<string[]>(initialSettings.blacklisted_channels || []);
    const [blacklistedRoles, setBlacklistedRoles] = useState<string[]>(initialSettings.blacklisted_roles || []);

    // Level Role Rewards
    const [roleRewards, setRoleRewards] = useState<LevelRoleReward[]>(initialRoleRewards);
    const [newRewardLevel, setNewRewardLevel] = useState<string>("");
    const [newRewardRole, setNewRewardRole] = useState<string>("");
    const [rewardError, setRewardError] = useState<string>("");

    const [isSaving, setIsSaving] = useState(false);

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

    const handleAddReward = () => {
        const level = Number(newRewardLevel);
        if (!level || level < 1 || !newRewardRole) return;
        if (roleRewards.some(r => r.level === level)) {
            setRewardError(t.duplicateLevel);
            return;
        }
        setRewardError("");
        setRoleRewards([...roleRewards, { level, roleId: newRewardRole }].sort((a, b) => a.level - b.level));
        setNewRewardLevel("");
        setNewRewardRole("");
    };

    const handleRemoveReward = (level: number) => {
        setRoleRewards(roleRewards.filter(r => r.level !== level));
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            await saveLevelingConfiguration(serverId, {
                settings: {
                    xp_rate: xpRate,
                    cooldown,
                    announcement_channel: announcementChannel,
                    level_up_message: levelUpMessage,
                    stack_roles: stackRoles,
                    blacklisted_channels: blacklistedChannels,
                    blacklisted_roles: blacklistedRoles
                },
                roleRewards: roleRewards.map(r => ({ level: r.level, roleId: r.roleId }))
            });
            setToast({
                show: true,
                type: "success",
                message: t.alertSuccess
            });
        } catch (error) {
            console.error("Failed to sync leveling configurations:", error);
            setToast({
                show: true,
                type: "error",
                message: t.alertError
            });
        } finally {
            setIsSaving(false);
        }
    };

    // Filter text channels (Type 0 / 5)
    const textChannels = channels?.filter(ch => ch.type === 0 || ch.type === 5) || [];
    const availableRewardRoles = roles.filter(r => r.name !== "@everyone");

    return (
        <Fragment>
            {/* Toast Component & Animations */}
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
                                {toast.type === "success" ? "// SYSTEM_SYNCED" : "// CORE_ERROR"}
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

            <div className="p-4 md:p-6 bg-neutral-900/30 border border-neutral-900 rounded-xl space-y-6 flex flex-col h-full justify-between w-full">
                <div className="space-y-5">
                    <h3 className="text-xs font-bold tracking-wider text-purple-400 uppercase">
                        {t.title}
                    </h3>

                    {/* XP MULTIPLIER */}
                    <div className="space-y-2">
                        <label htmlFor="xp-rate" className="text-[11px] text-gray-400 block font-sans">{t.xpRateLabel}</label>
                        <select
                            id="xp-rate"
                            value={xpRate}
                            onChange={(e) => setXpRate(Number(e.target.value))}
                            className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-lg text-xs text-gray-300 focus:outline-none focus:border-purple-500 transition-all cursor-pointer"
                        >
                            <option value={0.5}>0.5x (Reduced Matrix)</option>
                            <option value={1.0}>1.0x (Standard Allocation)</option>
                            <option value={1.5}>1.5x (Overclocked Rate)</option>
                            <option value={2.0}>2.0x (Double Frequency)</option>
                        </select>
                    </div>

                    {/* COOLDOWN */}
                    <div className="space-y-2">
                        <label htmlFor="cooldown" className="text-[11px] text-gray-400 block font-sans">{t.cooldownLabel}</label>
                        <input
                            id="cooldown"
                            type="number"
                            min={0}
                            max={300}
                            value={cooldown}
                            onChange={(e) => setCooldown(Number(e.target.value))}
                            className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-lg text-xs text-gray-300 focus:outline-none focus:border-purple-500 transition-all"
                        />
                    </div>

                    {/* ANNOUNCEMENT CHANNEL */}
                    <div className="space-y-2">
                        <label htmlFor="channel-select" className="text-[11px] text-gray-400 block font-sans">{t.channelLabel}</label>
                        <select
                            id="channel-select"
                            value={announcementChannel}
                            onChange={(e) => setAnnouncementChannel(e.target.value)}
                            className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-lg text-xs text-gray-300 focus:outline-none focus:border-purple-500 transition-all cursor-pointer"
                        >
                            <option value="">{t.channelDefaultOption}</option>
                            {textChannels.map((channel) => (
                                <option key={channel.id} value={channel.id}># {channel.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* CUSTOM LEVEL-UP MESSAGE */}
                    <div className="space-y-2">
                        <label htmlFor="level-up-message" className="text-[11px] text-gray-400 block font-sans">{t.levelUpMessageLabel}</label>
                        <textarea
                            id="level-up-message"
                            rows={3}
                            placeholder={t.levelUpMessagePlaceholder}
                            value={levelUpMessage}
                            onChange={(e) => setLevelUpMessage(e.target.value)}
                            className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-lg text-xs font-sans text-gray-300 focus:outline-none focus:border-purple-500 transition-all resize-none"
                        />
                        <div className="text-[9px] text-gray-600 font-mono block leading-relaxed">
                            {t.levelUpMessageVariables} <span className="text-purple-400">{`{user.username}`}</span>, <span className="text-purple-400">{`{user.mention}`}</span>, <span className="text-purple-400">{`{level}`}</span>
                        </div>
                    </div>

                    {/* DYNAMIC: BLACKLIST CHANNELS */}
                    <div className="space-y-2">
                        <label className="text-[11px] text-gray-400 font-sans flex items-center gap-1.5">
                            <BsEyeSlash className="text-purple-400" /> {t.blacklistChannels}
                        </label>
                        <select
                            value=""
                            onChange={(e) => {
                                if (e.target.value && !blacklistedChannels.includes(e.target.value)) {
                                    setBlacklistedChannels([...blacklistedChannels, e.target.value]);
                                }
                            }}
                            className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-lg text-xs text-gray-400 focus:outline-none focus:border-purple-500 transition-all cursor-pointer"
                        >
                            <option value="" disabled>{t.selectChannel}</option>
                            {channels.filter(ch => ch.type !== 4 && !blacklistedChannels.includes(ch.id)).map(ch => (
                                <option key={ch.id} value={ch.id}># {ch.name}</option>
                            ))}
                        </select>
                        <div className="flex flex-wrap gap-1 pt-1">
                            {blacklistedChannels.map(id => {
                                const matchingCh = channels.find(c => c.id === id);
                                return (
                                    <span key={id} className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] bg-neutral-950 border border-neutral-800 rounded-md text-gray-300">
                                        #{matchingCh ? matchingCh.name.toLowerCase() : "unknown"}
                                        <button type="button" onClick={() => setBlacklistedChannels(blacklistedChannels.filter(c => c !== id))} className="text-red-400 ml-1 font-bold font-sans">&times;</button>
                                    </span>
                                );
                            })}
                        </div>
                    </div>

                    {/* DYNAMIC: BLACKLIST ROLES */}
                    <div className="space-y-2">
                        <label className="text-[11px] text-gray-400 font-sans flex items-center gap-1.5">
                            <BsShieldX className="text-purple-400" /> {t.blacklistRoles}
                        </label>
                        <select
                            value=""
                            onChange={(e) => {
                                if (e.target.value && !blacklistedRoles.includes(e.target.value)) {
                                    setBlacklistedRoles([...blacklistedRoles, e.target.value]);
                                }
                            }}
                            className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-lg text-xs text-gray-400 focus:outline-none focus:border-purple-500 transition-all cursor-pointer"
                        >
                            <option value="" disabled>{t.selectRole}</option>
                            {roles.filter(r => r.name !== "@everyone" && !blacklistedRoles.includes(r.id)).map(role => (
                                <option key={role.id} value={role.id}>@ {role.name}</option>
                            ))}
                        </select>
                        <div className="flex flex-wrap gap-1 pt-1">
                            {blacklistedRoles.map(id => {
                                const matchingRole = roles.find(r => r.id === id);
                                return (
                                    <span
                                        key={id}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] bg-neutral-950 border border-neutral-800 rounded-md text-gray-300"
                                        style={{ borderLeft: matchingRole?.color ? `3px solid ${matchingRole.color}` : undefined }}
                                    >
                                        @{matchingRole ? matchingRole.name : "unknown"}
                                        <button type="button" onClick={() => setBlacklistedRoles(blacklistedRoles.filter(r => r !== id))} className="text-red-400 ml-1 font-bold font-sans">&times;</button>
                                    </span>
                                );
                            })}
                        </div>
                    </div>

                    {/* STACK ROLES */}
                    <div className="p-3.5 bg-neutral-950/50 border border-neutral-900 rounded-xl flex items-center justify-between gap-4">
                        <div className="space-y-0.5 pr-2 min-w-0 flex-1">
                            <span className="text-xs text-gray-200 block font-sans">{t.stackRolesLabel}</span>
                            <span className="text-[10px] text-gray-500 block font-sans leading-tight">{t.stackRolesDesc}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setStackRoles(!stackRoles)}
                            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors shrink-0 cursor-pointer ${
                                stackRoles ? "bg-purple-600 shadow-[0_0_10px_rgba(147,51,234,0.4)]" : "bg-neutral-800"
                            }`}
                        >
                            <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                                stackRoles ? "translate-x-5" : "translate-x-1"
                            }`} />
                        </button>
                    </div>

                    {/* LEVEL ROLE REWARDS */}
                    <div className="space-y-2 pt-2 border-t border-neutral-900/60">
                        <label className="text-[11px] text-purple-400 font-bold uppercase tracking-wider font-sans flex items-center gap-1.5 pt-4">
                            <BsGift className="text-purple-400" /> {t.rewardsSection}
                        </label>
                        <p className="text-[10px] text-gray-500 font-sans">{t.rewardsDesc}</p>

                        <div className="flex gap-2">
                            <input
                                type="number"
                                min={1}
                                placeholder={t.rewardLevelPlaceholder}
                                value={newRewardLevel}
                                onChange={(e) => setNewRewardLevel(e.target.value)}
                                className="w-20 px-2 py-2 bg-neutral-950 border border-neutral-800 rounded-lg text-xs text-gray-300 focus:outline-none focus:border-purple-500 transition-all"
                            />
                            <select
                                value={newRewardRole}
                                onChange={(e) => setNewRewardRole(e.target.value)}
                                className="flex-1 px-2 py-2 bg-neutral-950 border border-neutral-800 rounded-lg text-xs text-gray-300 focus:outline-none focus:border-purple-500 transition-all cursor-pointer min-w-0"
                            >
                                <option value="">{t.rewardRolePlaceholder}</option>
                                {availableRewardRoles.map(role => (
                                    <option key={role.id} value={role.id}>@ {role.name}</option>
                                ))}
                            </select>
                            <button
                                type="button"
                                onClick={handleAddReward}
                                disabled={!newRewardLevel || !newRewardRole}
                                className="px-3 py-2 bg-purple-700/30 hover:bg-purple-700/50 border border-purple-700/50 text-purple-300 rounded-lg text-[10px] font-bold shrink-0 disabled:opacity-40 transition-all"
                            >
                                {t.addRewardBtn}
                            </button>
                        </div>
                        {rewardError && <p className="text-[10px] text-red-400 font-sans">{rewardError}</p>}

                        <div className="space-y-1.5 pt-1">
                            {roleRewards.length === 0 ? (
                                <p className="text-[10px] text-gray-600 italic font-sans">{t.rewardsEmpty}</p>
                            ) : (
                                roleRewards.map((reward) => {
                                    const matchingRole = roles.find(r => r.id === reward.roleId);
                                    return (
                                        <div key={reward.level} className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-neutral-950 border border-neutral-800 rounded-lg text-[11px]">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <span className="px-1.5 py-0.5 bg-purple-950/40 border border-purple-800/40 text-purple-300 rounded font-mono font-bold shrink-0">
                                                    Lvl {reward.level}
                                                </span>
                                                <span className="text-gray-300 truncate">@ {matchingRole ? matchingRole.name : reward.roleId}</span>
                                            </div>
                                            <button type="button" onClick={() => handleRemoveReward(reward.level)} className="text-red-400 hover:text-red-300 shrink-0">
                                                <BsTrash className="w-3 h-3" />
                                            </button>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </div>

                {/* LOWER ACTIONS */}
                <div className="space-y-4 pt-6 border-t border-neutral-900/60 mt-6">
                    <div className="flex items-start gap-2.5 p-3 bg-purple-950/10 border border-purple-950/30 text-purple-300/90 rounded-xl text-[10px] font-sans leading-relaxed">
                        <BsInfoCircle className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                        <p>{t.noticeText}</p>
                    </div>

                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={isSaving}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-purple-700 to-fuchsia-700 hover:from-purple-600 hover:to-fuchsia-600 text-white font-bold text-xs rounded-xl transition-all cursor-pointer shadow-[0_0_15px_rgba(168,85,247,0.2)] disabled:opacity-50"
                    >
                        <BsSave className="w-3.5 h-3.5" />
                        {isSaving ? t.savingBtn : t.saveBtn}
                    </button>
                </div>
            </div>
        </Fragment>
    );
}