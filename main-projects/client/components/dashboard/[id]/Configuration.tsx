"use client";

import { Fragment, useEffect, useState } from "react";
import { BsSave, BsInfoCircle, BsX, BsCheckCircle, BsExclamationTriangle } from "react-icons/bs";
import { saveConfiguration } from "@/components/dashboard/[id]/action";

interface ConfigData {
    guild: any,
    prefix: string;
    nickname: string,
    moderator_roles: string[];
    language: string;
    moderation_enabled: boolean;
    music_enabled: boolean;
    leveling_enabled: boolean;
    minigames_enabled: boolean;
    notifications_enabled: boolean; // Tambahan field Notifikasi
    starboard_enabled: boolean;
    welcome_enabled: boolean;
}

interface ConfigClientProps {
    initialData: ConfigData;
    lang: "en" | "id";
}

const content = {
    en: {
        title: "// BOT SETTINGS",
        nicknameLabel: "Nickname",
        prefixLabel: "Command Prefix",
        langLabel: "System Language (Bot Responses)",
        managerRolesLabel: "Moderator Roles",
        managerRolesPlaceholder: "Select a role to add...",
        toggleTitle: "// SUBSYSTEM_TOGGLES",
        featureNames: {
            moderation_enabled: "Moderation",
            music_enabled: "Music Entity",
            leveling_enabled: "Leveling System",
            minigames_enabled: "Mini Games",
            notifications_enabled: "Notification",
            starboard_enabled: "Starboard",
            welcome_enabled: "Welcome & Goodbye"
        },
        noticeText: "Changes to parameters require a brief reboot cycle of the Discord gateway sub-routine. The system will sync immediately.",
        saveBtn: "SAVE CONFIG",
        savingBtn: "SYNCING...",
        alertSuccess: "Matrix configuration synced successfully!",
        alertError: "Failed to push configurations to core system."
    },
    id: {
        title: "// PENGATURAN BOT",
        nicknameLabel: "Panggilan",
        prefixLabel: "Awalan Perintah (Prefix)",
        langLabel: "Bahasa Sistem (Respon Bot)",
        managerRolesLabel: "Peran Moderator",
        managerRolesPlaceholder: "Pilih peran untuk ditambahkan...",
        toggleTitle: "// SAKLAR_SUBSISTEM",
        featureNames: {
            moderation_enabled: "Moderasi",
            music_enabled: "Entitas Musik",
            leveling_enabled: "Sistem Level",
            minigames_enabled: "Permainan Mini",
            notifications_enabled: "Notifikasi",
            starboard_enabled: "Starboard",
            welcome_enabled: "Selamat Datang & Perpisahan"
        },
        noticeText: "Perubahan pada parameter memerlukan siklus reboot singkat sub-rutin Discord gateway. Sistem akan segera tersinkronisasi.",
        saveBtn: "SIMPAN KONFIGURASI",
        savingBtn: "MENYINKRONKAN...",
        alertSuccess: "Konfigurasi matriks berhasil disinkronkan!",
        alertError: "Gagal mengirimkan konfigurasi ke sistem inti."
    }
};

export default function Configuration({ initialData, lang }: ConfigClientProps) {
    const t = content[lang];
    const [prefix, setPrefix] = useState(initialData.prefix);
    const [botLang, setBotLang] = useState(initialData.language);
    const [selectedRoles, setSelectedRoles] = useState<string[]>(initialData.moderator_roles);
    const [nickname, setNickname] = useState(initialData.nickname);
    
    const [features, setFeatures] = useState({
        moderation_enabled: initialData.moderation_enabled,
        music_enabled: initialData.music_enabled,
        leveling_enabled: initialData.leveling_enabled,
        minigames_enabled: initialData.minigames_enabled,
        notifications_enabled: initialData.notifications_enabled ?? true,
        starboard_enabled: initialData.starboard_enabled ?? false,
        welcome_enabled: initialData.welcome_enabled ?? false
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

    const handleToggle = (key: keyof typeof features) => {
        setFeatures({ ...features, [key]: !features[key] });
    };

    const handleAddRole = (roleId: string) => {
        if (roleId && !selectedRoles.includes(roleId)) {
            setSelectedRoles([...selectedRoles, roleId]);
        }
    };

    const handleRemoveRole = (roleIdToRemove: string) => {
        setSelectedRoles(selectedRoles.filter(id => id !== roleIdToRemove));
    };

    const handleClearAllRoles = () => {
        setSelectedRoles([]);
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            let body = {
                config: {
                    prefix,
                    moderator_roles: selectedRoles,
                    language: botLang,
                    ...features
                },
                nickname
            }
            const result = await saveConfiguration(initialData.guild.info.id, body);
            if (result.success) {
                setToast({
                    show: true,
                    type: "success",
                    message: t.alertSuccess
                });
            } else {
                setToast({
                    show: true,
                    type: "error",
                    message: result.message
                });
            }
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

            <div className="p-6 bg-neutral-900/30 border border-neutral-900 rounded-xl space-y-8">
                <h3 className="text-sm font-bold tracking-wider text-white uppercase text-green-400">
                    {t.title}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label htmlFor="nickname" className="text-[11px] text-gray-400 block font-sans">
                            {t.nicknameLabel}
                        </label>
                        <input
                            id="nickname"
                            type="text" 
                            maxLength={5}
                            value={nickname}
                            onChange={(e) => setNickname(e.target.value)}
                            placeholder="Glitchtrap"
                            className="w-full px-3 py-2.5 bg-neutral-950 border border-neutral-800 rounded-lg text-sm text-white-400 focus:outline-none focus:border-purple-500 font-bold transition-all"
                        />
                    </div>
                    <div className="space-y-2">
                        <label htmlFor="prefix" className="text-[11px] text-gray-400 block font-sans">
                            {t.prefixLabel}
                        </label>
                        <input
                            id="prefix"
                            type="text" 
                            maxLength={5}
                            value={prefix}
                            onChange={(e) => setPrefix(e.target.value)}
                            className="w-full px-3 py-2.5 bg-neutral-950 border border-neutral-800 rounded-lg text-sm text-purple-400 focus:outline-none focus:border-purple-500 font-bold transition-all"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-[11px] text-gray-400 block font-sans">
                            {t.managerRolesLabel}
                        </label>
                        
                        <div className="w-full p-2 bg-neutral-950 border border-neutral-800 rounded-lg flex flex-wrap gap-2 items-center min-h-[42px] transition-all focus-within:border-purple-500">
                            {selectedRoles.map((roleId) => {
                                const index = initialData.guild.info.roles.map((i:any) => i.id).indexOf(roleId);
                                const roleObj = initialData.guild.info.roles[index];
                                return (
                                    <div 
                                        key={roleId} 
                                        className="flex items-center bg-neutral-900 border border-neutral-800 rounded text-xs overflow-hidden"
                                    >
                                        <button 
                                            type="button"
                                            onClick={() => handleRemoveRole(roleId)}
                                            className="px-1.5 py-1 text-red-500 hover:bg-neutral-800 border-r border-neutral-800 transition-colors cursor-pointer"
                                        >
                                            <BsX className="w-3.5 h-3.5" />
                                        </button>
                                        <span className="px-2 py-1 text-gray-200 font-sans font-medium">
                                            {roleObj ? roleObj.name : "Unknown Role"}
                                        </span>
                                    </div>
                                );
                            })}

                            <select
                                onChange={(e) => {
                                    handleAddRole(e.target.value);
                                    e.target.value = ""; // Reset value pemicu select awal
                                }}
                                defaultValue=""
                                className="flex-1 min-w-[150px] bg-transparent text-xs text-gray-400 focus:outline-none cursor-pointer py-1"
                            >
                                <option value="" disabled hidden>{t.managerRolesPlaceholder}</option>
                                {initialData.guild.info.roles
                                    .filter((role: any) => !selectedRoles.includes(role.id) && role.name !== "@everyone")
                                    .map((role: any) => (
                                        <option key={role.id} value={role.id} className="bg-neutral-950 text-gray-300">
                                            {role.name}
                                        </option>
                                    ))
                                }
                            </select>

                            {selectedRoles.length > 0 && (
                                <button 
                                    type="button" 
                                    onClick={handleClearAllRoles}
                                    className="text-[10px] text-gray-500 hover:text-red-400 px-1 ml-auto transition-colors cursor-pointer"
                                >
                                    <BsX className="w-4 h-4 inline" />
                                </button>
                            )}
                        </div>
                    </div>
                    <div className="space-y-2">
                        <label htmlFor="lang-select" className="text-[11px] text-gray-400 block font-sans">
                            {t.langLabel}
                        </label>
                        <select
                            id="lang-select"
                            value={botLang}
                            onChange={(e) => setBotLang(e.target.value)}
                            className="w-full px-3 py-2.5 bg-neutral-950 border border-neutral-800 rounded-lg text-sm text-gray-300 focus:outline-none focus:border-purple-500 transition-all cursor-pointer"
                        >
                            <option value="en">🇺🇸 English (Default)</option>
                            <option value="id">🇮🇩 Indonesian</option>
                        </select>
                    </div>
                </div>
                <div className="space-y-4 pt-4 border-t border-neutral-900/60">
                    <h4 className="text-[11px] font-bold text-gray-400 tracking-widest uppercase">
                        {t.toggleTitle}
                    </h4>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        {(Object.keys(features) as Array<keyof typeof features>).map((key) => {
                            return (
                                <div key={key} className="flex items-center justify-between p-3.5 bg-neutral-950/50 border border-neutral-900 rounded-xl">
                                    <span className="text-xs text-gray-200 tracking-wide font-sans">
                                        {t.featureNames[key]}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => handleToggle(key)}
                                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${
                                            features[key] ? "bg-purple-600 shadow-[0_0_10px_rgba(147,51,234,0.4)]" : "bg-neutral-800"
                                        }`}
                                    >
                                        <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                                            features[key] ? "translate-x-5" : "translate-x-1"
                                        }`} />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                <div className="md:col-span-2 flex items-center gap-3 p-4 bg-purple-950/10 border border-purple-950/40 text-purple-300/90 rounded-xl text-[11px] font-sans leading-relaxed">
                    <BsInfoCircle className="w-5 h-5 text-purple-400 shrink-0" />
                    <p>{t.noticeText}</p>
                </div>

                <div className="flex justify-end">
                    <button 
                        onClick={handleSave}
                        disabled={isSaving}
                        className="w-full md:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-700 to-fuchsia-700 hover:from-purple-600 hover:to-fuchsia-600 text-white font-bold text-xs rounded-xl transition-all cursor-pointer shadow-[0_0_20px_rgba(168,85,247,0.25)] disabled:opacity-50"
                    >
                        <BsSave className="w-3.5 h-3.5" /> 
                        {isSaving ? t.savingBtn : t.saveBtn}
                    </button>
                </div>
            </div>
        </Fragment>
    );
}