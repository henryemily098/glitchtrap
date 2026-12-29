"use client"

import { Fragment, useState, useEffect } from "react";
import { BsInfoCircle, BsSave, BsPlusCircle, BsTrash, BsCheckCircle, BsExclamationTriangle, BsX, BsEyeSlash, BsShieldX } from "react-icons/bs";
import { saveConfiguration } from "@/components/dashboard/[id]/moderation/action";

interface PunishmentRule {
    id: string;
    warningCount: number;
    action: "Timeout" | "Kick" | "Ban";
    duration: number; // Detik
}

interface Settings {
    profanity_filter: boolean;
    anti_links: boolean;
    anti_spam: boolean;
    caps_filter?: boolean;
    max_caps_percentage: number;
    log_channel_id: string;
    protected_channels: string[];
    protected_roles: string[];
}

interface Config {
    guildId: string;
    settings: Settings;
}

interface DiscordRole {
    id: string;
    name: string;
    color?: string;
}

interface ModerationConfig {
    guild: {
        info: any;
        channels: any[];
        roles: DiscordRole[];
    };
    config: Config;
    punishments: PunishmentRule[];
    badwords: string[]
}

interface ModerationClientProps {
    serverId: string;
    initialLang: "en" | "id";
    initialData: ModerationConfig;
}

const content = {
    en: {
        generalSection: "// CORE_DEFENSE",
        systemToggleLabel: "Enable Moderation System",
        logChannelLabel: "Moderation Log Channel",
        logChannelPlaceholder: "Select a channel for mod-logs...",
        immunitySection: "// IMMUNITY_MATRIX_PROTOCOLS",
        protectedChannelsLabel: "Protected Text Channels (Immune)",
        protectedRolesLabel: "Protected Roles (Immune)",
        selectChannel: "+ Add Channel to Immunity Matrix",
        selectRole: "+ Add Role to Immunity Matrix",
        autoModSection: "// AUTO_MODERATION_PROTOCOLS",
        featureNames: {
            profanity_filter: "Filter Profanity / Bad Words",
            anti_links: "Block Invite Links & External URLs",
            anti_spam: "Anti-Spam Protocol (Rapid Messages)",
            caps_filter: "Excessive Capital Letters Filter"
        },
        punishSection: "// AUTOMATIC_PUNISHMENTS",
        capsLabel: "Max Capital Letters (Caps Lock %)",
        thWarning: "Warning #",
        thModeration: "Moderation",
        thDuration: "Duration",
        thAction: "Action",
        addRuleBtn: "ADD RULE",
        removeBtn: "Remove",
        noticeText: "Active protocols operate in real-time. Immune bypass states allow specified nodes to act without metric filtering.",
        saveBtn: "SAVE MODULES",
        savingBtn: "SYNCING MATRIX...",
        alertSuccess: "Moderation protocols synced successfully!",
        alertError: "Failed to push defense parameters to core system.",
        permanent: "Permanent",
        notAvailable: "N/A",
        noSelectOption: "-- No Select (Disable Logs) --"
    },
    id: {
        generalSection: "// PERTAHANAN_INTI",
        systemToggleLabel: "Aktifkan Sistem Moderasi",
        logChannelLabel: "Saluran Log Moderasi (Mod-Logs)",
        logChannelPlaceholder: "Pilih saluran untuk catatan moderasi...",
        immunitySection: "// PROTOKOL_MATRIKS_KEKEBALAN",
        protectedChannelsLabel: "Saluran Teks Kebal (Terproteksi)",
        protectedRolesLabel: "Peran / Role Kebal (Terproteksi)",
        selectChannel: "+ Tambah Saluran ke Matriks Kebal",
        selectRole: "+ Tambah Peran ke Matriks Kebal",
        autoModSection: "// PROTOKOL_MODERASI_OTOMATIS",
        featureNames: {
            profanity_filter: "Filter Kata Kasar / Kotor",
            anti_links: "Blokir Tautan Undangan & URL Luar",
            anti_spam: "Protokol Anti-Spam (Pesan Beruntun)",
            caps_filter: "Filter Huruf Kapital Berlebihan"
        },
        punishSection: "// HUKUMAN_OTOMATIS",
        capsLabel: "Batas Maksimal Huruf Kapital (Persen Caps)",
        thWarning: "Peringatan ke-",
        thModeration: "Moderasi",
        thDuration: "Durasi",
        thAction: "Aksi",
        addRuleBtn: "TAMBAH ATURAN",
        removeBtn: "Hapus",
        noticeText: "Protokol yang aktif berjalan secara real-time. Status kekebalan membuat entitas bypass melewati filter metrik otomatis.",
        saveBtn: "SIMPAN MODUL",
        savingBtn: "MENYINKRONKAN MATRIKS...",
        alertSuccess: "Protokol moderasi berhasil disinkronkan!",
        alertError: "Gagal mengirimkan parameter pertahanan ke sistem inti.",
        permanent: "Permanen",
        notAvailable: "N/A",
        noSelectOption: "-- Tidak Ada (Nonaktifkan Log) --"
    }
};

export default function Configuration({ serverId, initialData, initialLang }: ModerationClientProps) {
    const t = content[initialLang];
    const [logChannel, setLogChannel] = useState(initialData.config.settings.log_channel_id);
    const [maxCaps, setMaxCaps] = useState(initialData.config.settings.max_caps_percentage);
    const [punishments, setPunishments] = useState<PunishmentRule[]>(
        // Backend mengirim "TIMEOUT"/"KICK"/"BAN"; UI memakai "Timeout"/"Kick"/"Ban".
        (initialData.punishments || []).map((rule) => ({
            ...rule,
            action: (rule.action.charAt(0).toUpperCase() + rule.action.slice(1).toLowerCase()) as PunishmentRule["action"],
            duration: rule.duration ?? 0,
        }))
    );

    // Proteksi Immunity Matrix States
    const [protectedChannels, setProtectedChannels] = useState<string[]>(initialData.config.settings.protected_channels || []);
    const [protectedRoles, setProtectedRoles] = useState<string[]>(initialData.config.settings.protected_roles || []);

    const [newWarnCount, setNewWarnCount] = useState<number>(1);
    const [newAction, setNewAction] = useState<"Timeout" | "Kick" | "Ban">("Timeout");
    const [newDuration, setNewDuration] = useState<number>(300);

    const [autoMod, setAutoMod] = useState({
        profanity_filter: initialData.config.settings.profanity_filter,
        anti_links: initialData.config.settings.anti_links,
        anti_spam: initialData.config.settings.anti_spam,
        caps_filter: initialData.config.settings.caps_filter ?? false,
    });

    const [isSaving, setIsSaving] = useState(false);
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

    const formatDurationText = (action: "Timeout" | "Kick" | "Ban", seconds: number) => {
        if (action === "Kick") return t.notAvailable;
        if (action === "Ban") return seconds === 0 ? t.permanent : `${seconds / 86400} day(s)`;
        if (seconds === 0) return `0s`;
        if (seconds < 60) return `${seconds}s`;
        if (seconds < 3600) return `${seconds / 60}m`;
        return `${seconds / 3600}h`;
    };

    const handleToggleAutoMod = (key: keyof typeof autoMod) => {
        setAutoMod({ ...autoMod, [key]: !autoMod[key] });
    };

    const handleAddRule = () => {
        let finalDuration = newDuration;
        if (newAction === "Kick") finalDuration = 0;

        const newRule: PunishmentRule = {
            id: Math.random().toString(36).substring(2, 9),
            warningCount: newWarnCount,
            action: newAction,
            duration: finalDuration
        };

        // Satu jumlah warning = satu hukuman, jadi aturan lama diganti.
        const updatedRules = [...punishments.filter((rule) => rule.warningCount !== newWarnCount), newRule].sort((a, b) => a.warningCount - b.warningCount);
        setPunishments(updatedRules);
    };

    const handleRemoveRule = (id: string) => {
        setPunishments(punishments.filter(rule => rule.id !== id));
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            let config = {
                settings: {
                    profanity_filter: autoMod.profanity_filter,
                    anti_links: autoMod.anti_links,
                    anti_spam: autoMod.anti_spam,
                    caps_filter: autoMod.caps_filter,
                    max_caps_percentage: maxCaps,
                    log_channel_id: logChannel,
                    protected_channels: protectedChannels,
                    protected_roles: protectedRoles
                },
                punishments
            }
            await saveConfiguration(serverId, config);
            setToast({ show: true, type: "success", message: t.alertSuccess });
        } catch (err) {
            console.error(err);
            setToast({ show: true, type: "error", message: t.alertError });
        } finally {
            setIsSaving(false);
        }
    };

    const guildChannels = initialData.guild?.channels || [];
    const textChannels = guildChannels.filter((channel: any) => channel.type === 0 || channel.type === 5) || [];
    const roles = initialData.guild?.info.roles.filter((role:any) => role.name !== "@everyone") || [];

    return (
        <Fragment>
            {toast.show && (
                <div className="fixed bottom-5 right-5 z-50 animate-[slideIn_0.2s_ease-out] font-mono text-xs">
                    <div className={`p-4 rounded-xl border flex items-start gap-3 min-w-[320px] max-w-md backdrop-blur-md shadow-[0_0_30px_rgba(0,0,0,0.5)] transition-all ${
                        toast.type === "success" ? "bg-emerald-955/80 border-emerald-500/50 text-emerald-300" : "bg-red-955/80 border-red-500/50 text-red-300"
                    }`}>
                        {toast.type === "success" ? <BsCheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" /> : <BsExclamationTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />}
                        <div className="flex-1 space-y-1">
                            <strong className="block text-white uppercase tracking-wider text-[10px]">{toast.type === "success" ? "// PROTOCOL_SYNCED" : "// DEFENSE_ERROR"}</strong>
                            <p className="leading-relaxed opacity-90 font-sans">{toast.message}</p>
                        </div>
                        <button onClick={() => setToast((prev) => ({ ...prev, show: false }))} className="text-gray-400 hover:text-white transition-colors cursor-pointer"><BsX className="w-4 h-4" /></button>
                    </div>
                    <div className={`h-1 rounded-b-xl animate-[progress_4s_linear] ${toast.type === "success" ? "bg-emerald-500" : "bg-red-500"}`} />
                </div>
            )}

            <div className="p-6 bg-neutral-900/30 border border-neutral-900 rounded-xl space-y-8">
                {/* CORE DEFENSE */}
                <div className="space-y-6">
                    <h3 className="text-sm font-bold tracking-wider text-white uppercase text-red-400">{t.generalSection}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label htmlFor="log-channel" className="text-[11px] text-gray-400 block font-sans">{t.logChannelLabel}</label>
                            <select
                                id="log-channel"
                                value={logChannel} 
                                onChange={(e) => setLogChannel(e.target.value)} 
                                className="w-full px-3 py-2.5 bg-neutral-950 border border-neutral-800 rounded-lg text-sm text-gray-300 focus:outline-none focus:border-red-500 cursor-pointer"
                            >
                                <option value="" disabled hidden>{t.logChannelPlaceholder}</option>
                                <option value="" className="bg-neutral-950 text-red-400 font-bold">
                                    {t.noSelectOption}
                                </option>
                                {textChannels.map((channel: any) => (
                                    <option key={channel.id} value={channel.id} className="bg-neutral-950 text-gray-300">
                                        #{channel.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                {/* MODUL BARU: IMMUNITY MATRIX SYSTEM */}
                <div className="space-y-6 pt-6 border-t border-neutral-900/60">
                    <h4 className="text-[11px] font-bold text-gray-400 tracking-widest uppercase">{t.immunitySection}</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
                        
                        {/* IMMUNE CHANNELS SELECTOR */}
                        <div className="space-y-3">
                            <label className="text-[11px] text-gray-400 block font-sans flex items-center gap-1.5">
                                <BsEyeSlash className="text-red-400" /> {t.protectedChannelsLabel}
                            </label>
                            <select
                                value=""
                                onChange={(e) => {
                                    if (e.target.value && !protectedChannels.includes(e.target.value)) {
                                        setProtectedChannels([...protectedChannels, e.target.value]);
                                    }
                                }}
                                className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-lg text-xs text-gray-400 focus:outline-none focus:border-red-500 cursor-pointer"
                            >
                                <option value="" disabled>{t.selectChannel}</option>
                                {textChannels.filter(ch => !protectedChannels.includes(ch.id)).map(ch => (
                                    <option key={ch.id} value={ch.id}># {ch.name}</option>
                                ))}
                            </select>
                            <div className="flex flex-wrap gap-1 pt-1">
                                {protectedChannels.map(id => {
                                    const matchingCh = textChannels.find(c => c.id === id);
                                    return (
                                        <span key={id} className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] bg-neutral-950 border border-neutral-800 rounded-md text-gray-300">
                                            #{matchingCh ? matchingCh.name.toLowerCase() : "unknown"}
                                            <button type="button" onClick={() => setProtectedChannels(protectedChannels.filter(c => c !== id))} className="text-red-400 ml-1 font-bold font-sans hover:text-red-500">&times;</button>
                                        </span>
                                    );
                                })}
                            </div>
                        </div>

                        {/* IMMUNE ROLES SELECTOR */}
                        <div className="space-y-3">
                            <label className="text-[11px] text-gray-400 block font-sans flex items-center gap-1.5">
                                <BsShieldX className="text-red-400" /> {t.protectedRolesLabel}
                            </label>
                            <select
                                value=""
                                onChange={(e) => {
                                    if (e.target.value && !protectedRoles.includes(e.target.value)) {
                                        setProtectedRoles([...protectedRoles, e.target.value]);
                                    }
                                }}
                                className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-lg text-xs text-gray-400 focus:outline-none focus:border-red-500 cursor-pointer"
                            >
                                <option value="" disabled>{t.selectRole}</option>
                                {roles.filter((r:any) => !protectedRoles.includes(r.id)).map((role:any) => (
                                    <option key={role.id} value={role.id}>@ {role.name}</option>
                                ))}
                            </select>
                            <div className="flex flex-wrap gap-1 pt-1">
                                {protectedRoles.map(id => {
                                    const matchingRole = roles.find((r:any) => r.id === id);
                                    return (
                                        <span 
                                            key={id} 
                                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] bg-neutral-950 border border-neutral-800 rounded-md text-gray-300"
                                            style={{ borderLeft: matchingRole?.color ? `3px solid ${matchingRole.color}` : undefined }}
                                        >
                                            @{matchingRole ? matchingRole.name : "unknown"}
                                            <button type="button" onClick={() => setProtectedRoles(protectedRoles.filter(r => r !== id))} className="text-red-400 ml-1 font-bold font-sans hover:text-red-500">&times;</button>
                                        </span>
                                    );
                                })}
                            </div>
                        </div>

                    </div>
                </div>

                {/* AUTO MOD PROTOCOLS */}
                <div className="space-y-4 pt-6 border-t border-neutral-900/60">
                    <h4 className="text-[11px] font-bold text-gray-400 tracking-widest uppercase">{t.autoModSection}</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2 md:col-span-1 pr-2">
                            <div className="flex justify-between text-[11px] text-gray-400 font-sans mb-1">
                                <span>{t.capsLabel}</span>
                                <span className="text-red-400 font-bold">{maxCaps}%</span>
                            </div>
                            <input type="range" min="10" max="100" step="5" value={maxCaps} onChange={(e) => setMaxCaps(Number(e.target.value))} className="w-full accent-red-600 cursor-pointer bg-neutral-950 border border-neutral-800 rounded-lg h-2" />
                        </div>
                        <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {(Object.keys(autoMod) as Array<keyof typeof autoMod>).map((key) => (
                                <div key={key} className="flex items-center justify-between p-3.5 bg-neutral-950/50 border border-neutral-900 rounded-xl">
                                    <span className="text-xs text-gray-200 tracking-wide font-sans">{t.featureNames[key]}</span>
                                    <button type="button" onClick={() => handleToggleAutoMod(key)} className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${autoMod[key] ? "bg-red-600 shadow-[0_0_10px_rgba(239,68,68,0.4)]" : "bg-neutral-800"}`}>
                                        <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${autoMod[key] ? "translate-x-5" : "translate-x-1"}`} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* AUTOMATIC PUNISHMENTS TABEL */}
                <div className="space-y-4 pt-6 border-t border-neutral-900/60">
                    <h4 className="text-[11px] font-bold text-gray-400 tracking-widest uppercase">{t.punishSection}</h4>

                    <div className="p-4 bg-neutral-950/40 border border-neutral-900 rounded-xl flex flex-wrap gap-4 items-end">
                        <div className="space-y-1">
                            <span className="text-[10px] text-gray-400 block font-sans">Warning Count</span>
                            <input type="number" min="1" max="50" value={newWarnCount} onChange={(e) => setNewWarnCount(Math.max(1, parseInt(e.target.value) || 1))} className="w-20 px-2 py-1.5 bg-neutral-950 border border-neutral-800 rounded text-center text-white font-bold focus:border-red-500" />
                        </div>
                        <div className="space-y-1">
                            <span className="text-[10px] text-gray-400 block font-sans">Action</span>
                            <select 
                                value={newAction} 
                                onChange={(e) => {
                                    const action = e.target.value as any;
                                    setNewAction(action);
                                    if (action === "Timeout") setNewDuration(300);
                                    else setNewDuration(0);
                                }}
                                className="w-28 px-2 py-1.5 bg-neutral-950 border border-neutral-800 rounded text-gray-200 cursor-pointer focus:border-red-500"
                            >
                                <option value="Timeout">Timeout</option>
                                <option value="Kick">Kick</option>
                                <option value="Ban">Ban</option>
                            </select>
                        </div>
                        
                        {newAction === "Timeout" && (
                            <div className="space-y-1">
                                <span className="text-[10px] text-gray-400 block font-sans">Duration</span>
                                <select value={newDuration} onChange={(e) => setNewDuration(Number(e.target.value))} className="w-32 px-2 py-1.5 bg-neutral-950 border border-neutral-800 rounded text-gray-200 cursor-pointer focus:border-red-500">
                                    <option value={300}>5 minutes (300s)</option>
                                    <option value={600}>10 minutes (600s)</option>
                                    <option value={3600}>1 hour (3600s)</option>
                                    <option value={86400}>1 day (86400s)</option>
                                </select>
                            </div>
                        )}

                        {newAction === "Ban" && (
                            <div className="space-y-1">
                                <span className="text-[10px] text-gray-400 block font-sans">Duration</span>
                                <select value={newDuration} onChange={(e) => setNewDuration(Number(e.target.value))} className="w-32 px-2 py-1.5 bg-neutral-950 border border-neutral-800 rounded text-gray-200 cursor-pointer focus:border-red-500">
                                    <option value={0}>Permanent (0s)</option>
                                    <option value={86400}>1 day (86400s)</option>
                                    <option value={604800}>7 days (604800s)</option>
                                </select>
                            </div>
                        )}

                        <button type="button" onClick={handleAddRule} className="px-3 py-1.5 bg-neutral-900 border border-neutral-800 hover:border-red-500 hover:text-red-400 rounded text-xs text-gray-300 font-bold transition-all flex items-center gap-1.5 cursor-pointer ml-auto">
                            <BsPlusCircle className="w-3.5 h-3.5" /> {t.addRuleBtn}
                        </button>
                    </div>

                    <div className="overflow-x-auto border border-neutral-900 rounded-xl bg-neutral-950/20">
                        <table className="w-full text-left border-collapse font-sans text-xs">
                            <thead>
                                <tr className="border-b border-neutral-900 text-gray-400 bg-neutral-950/40 text-[10px] uppercase tracking-wider font-mono">
                                    <th className="py-3 px-6 font-bold">{t.thWarning}</th>
                                    <th className="py-3 px-6 font-bold">{t.thModeration}</th>
                                    <th className="py-3 px-6 font-bold">{t.thDuration}</th>
                                    <th className="py-3 px-6 text-right font-bold">{t.thAction}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-900/60 text-gray-300 font-mono">
                                {punishments.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} className="py-8 text-center text-gray-600 italic font-sans text-[11px]">No auto-punishment matrix sequences loaded.</td>
                                    </tr>
                                ) : (
                                    punishments.map((rule) => (
                                        <tr key={rule.id} className="hover:bg-neutral-900/20 transition-colors">
                                            <td className="py-3.5 px-6 font-bold text-white text-sm">{rule.warningCount}</td>
                                            <td className="py-3.5 px-6">
                                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                                    rule.action === "Ban" ? "bg-red-950/50 text-red-400 border border-red-900/40" :
                                                    rule.action === "Kick" ? "bg-amber-950/50 text-amber-400 border border-amber-900/40" : "bg-purple-950/50 text-purple-400 border border-purple-900/40"
                                                }`}>{rule.action}</span>
                                            </td>
                                            <td className="py-3.5 px-6 text-gray-400 text-[11px]">{formatDurationText(rule.action, rule.duration)}</td>
                                            <td className="py-3.5 px-6 text-right">
                                                <button type="button" onClick={() => handleRemoveRule(rule.id)} className="px-3 py-1 text-[11px] border border-red-900/30 bg-red-950/10 hover:bg-red-950/60 text-red-400/90 rounded transition-all cursor-pointer font-sans inline-flex items-center gap-1">
                                                    <BsTrash className="w-3 h-3" /> {t.removeBtn}
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* INTERFACE SUBMIT ACTION */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center pt-2">
                <div className="md:col-span-2 flex items-center gap-3 p-4 bg-red-950/10 border border-red-955/40 text-red-300/90 rounded-xl text-[11px] font-sans leading-relaxed">
                    <BsInfoCircle className="w-5 h-5 text-red-400 shrink-0" />
                    <p>{t.noticeText}</p>
                </div>
                <div className="flex justify-end">
                    <button onClick={handleSave} disabled={isSaving} className="w-full md:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-red-700 to-rose-700 hover:from-red-600 hover:to-rose-600 text-white font-bold text-xs rounded-xl transition-all cursor-pointer shadow-[0_0_20px_rgba(239,68,68,0.25)] disabled:opacity-50">
                        <BsSave className="w-3.5 h-3.5" /> 
                        {isSaving ? t.savingBtn : t.saveBtn}
                    </button>
                </div>
            </div>
        </Fragment>
    );
}