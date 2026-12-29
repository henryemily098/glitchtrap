"use client";

import { useState, useTransition, useEffect } from "react";
import { 
    BsX, 
    BsSliders, 
    BsCheck2, 
    BsCheckCircle, 
    BsExclamationTriangle 
} from "react-icons/bs";
import { saveRoleAssignAction } from "./actions";

// Dictionary untuk lokalisasi teks UI
const translations = {
    id: {
        title: "Pemberian Role Otomatis",
        description: "Role yang dipilih di bawah akan otomatis diberikan ke member baru saat mereka bergabung ke server.",
        enableLabel: "Aktifkan Role Assign",
        enableDesc: "Kalau dimatikan, role TIDAK akan diberikan otomatis walau daftar di bawah masih terisi.",
        selectRole: "-- Pilih Role untuk Diberikan --",
        saving: "MENYIMPAN ROLE...",
        saved: "TERSIMPAN!",
        saveButton: "SIMPAN PENGATURAN ROLE",
        toastSuccess: "Pengaturan Role Otomatis berhasil disimpan!",
        toastFailed: "Gagal menyimpan pengaturan role."
    },
    en: {
        title: "Auto Role Assignment",
        description: "Roles selected below will automatically be assigned to new members when they join the server.",
        enableLabel: "Enable Role Assign",
        enableDesc: "When off, roles will NOT be auto-assigned even if the list below still has entries.",
        selectRole: "-- Select Role to Assign --",
        saving: "SAVING ROLES...",
        saved: "SAVED!",
        saveButton: "SAVE ROLE SETTINGS",
        toastSuccess: "Auto role settings updated successfully!",
        toastFailed: "Failed to save role settings."
    },
};

interface RoleAssignProps {
    serverId: string;
    roles: any[];
    initialAutoRoles?: string[];
    initialRoleAssignEnabled?: boolean;
    lang?: "id" | "en";
}

export default function Component({ serverId, roles, initialAutoRoles = [], initialRoleAssignEnabled, lang = "id" }: RoleAssignProps) {
    const t = translations[lang] || translations.id;

    // STATE DIISOLASI KHUSUS ROLE ASSIGN
    const [autoRoles, setAutoRoles] = useState<string[]>(initialAutoRoles);
    // undefined (belum pernah di-set/guild lama) dianggap enabled by default -
    // sama seperti default di sisi bot (welcomeHandler.js: `!== false`).
    const [roleAssignEnabled, setRoleAssignEnabled] = useState<boolean>(initialRoleAssignEnabled !== false);
    
    const [isPending, startTransition] = useTransition();

    // TOAST NOTIFICATION STATE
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

    const handleAddRole = (roleId: string) => {
        if (roleId && !autoRoles.includes(roleId)) {
            setAutoRoles((prev) => [...prev, roleId]);
        }
    };

    const handleRemoveRole = (roleId: string) => {
        setAutoRoles((prev) => prev.filter((id) => id !== roleId));
    };

    // SAVING ACTION LANGSUNG DARI FILE INI
    const handleSave = () => {
        startTransition(async () => {
            const res = await saveRoleAssignAction(serverId, autoRoles, roleAssignEnabled);
            if (res.success) {
                setToast({
                    show: true,
                    type: "success",
                    message: t.toastSuccess
                });
            } else {
                setToast({
                    show: true,
                    type: "error",
                    message: res.message || t.toastFailed
                });
            }
        });
    };

    return (
        <div className="space-y-6">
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
                                {toast.type === "success" ? "// ROLES_SAVED" : "// CORE_ERROR"}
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

            <div className="bg-[#0c0a0f] border border-neutral-800 p-6 rounded-xl space-y-4">
                <div className="flex items-center justify-between p-3.5 bg-neutral-950/50 border border-neutral-900 rounded-xl">
                    <div>
                        <span className="text-xs text-gray-200 tracking-wide font-sans block">{t.enableLabel}</span>
                        <span className="text-[11px] text-gray-500 font-sans">{t.enableDesc}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setRoleAssignEnabled((prev) => !prev)}
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer shrink-0 ml-4 ${
                            roleAssignEnabled ? "bg-purple-600 shadow-[0_0_10px_rgba(147,51,234,0.4)]" : "bg-neutral-800"
                        }`}
                    >
                        <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                            roleAssignEnabled ? "translate-x-5" : "translate-x-1"
                        }`} />
                    </button>
                </div>

                <div>
                    <h3 className="text-lg font-bold text-white">{t.title}</h3>
                    <p className="text-xs text-gray-400">{t.description}</p>
                </div>

                <select
                    value=""
                    onChange={(e) => handleAddRole(e.target.value)}
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-purple-500 transition-all cursor-pointer"
                >
                    <option value="">{t.selectRole}</option>
                    {roles
                        ?.filter((r) => !autoRoles.includes(r.id) && r.name !== "@everyone")
                        .map((role) => (
                            <option key={role.id} value={role.id}>@ {role.name}</option>
                        ))}
                </select>

                <div className="flex flex-wrap gap-2 pt-2">
                    {autoRoles.map((roleId) => {
                        const role = roles?.find((r) => r.id === roleId);
                        return (
                            <div key={roleId} className="inline-flex items-center gap-2 px-3 py-1.5 bg-neutral-900 border border-neutral-700 hover:border-neutral-600 rounded-lg text-xs transition-all">
                                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: role?.color ? `#${role.color.toString(16)}` : "#a3a3a3" }} />
                                <span className="text-white">@{role?.name || roleId}</span>
                                <button 
                                    type="button"
                                    onClick={() => handleRemoveRole(roleId)} 
                                    className="text-gray-500 hover:text-red-400 ml-1 cursor-pointer transition-colors"
                                >
                                    <BsX className="w-4 h-4" />
                                </button>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* ACTION SAVE ROLES */}
            <div className="pt-4 border-t border-neutral-800 flex justify-end">
                <button
                    type="button"
                    onClick={handleSave}
                    disabled={isPending}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-500 disabled:bg-purple-950 text-white rounded-lg font-bold text-xs cursor-pointer shadow-[0_0_15px_rgba(147,51,234,0.3)] transition-all"
                >
                    <BsSliders className="w-4 h-4" />
                    <span>{isPending ? t.saving : t.saveButton}</span>
                </button>
            </div>
        </div>
    );
}