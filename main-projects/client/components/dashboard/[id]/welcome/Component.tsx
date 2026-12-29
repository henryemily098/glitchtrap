"use client";

import { useState } from "react";
import { BsPersonPlus, BsPersonX, BsShieldCheck } from "react-icons/bs";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/dashboard/[id]/Sidebar";
import WelcomeTab from "./welcome/Component";
import GoodbyeTab from "./goodbye/Component";
import RoleAssignTab from "./role-assign/Component";

interface InitialData {
    guild: {
        info: any; // Digunakan oleh Sidebar (misal: name, icon, id)
        channels: Array<{
            id: string;
            name: string;
        }>;
        roles: Array<{
            id: string;
            name: string;
            color?: string;
        }>;
    };
    settings: {
        // --- WELCOME SETTINGS ---
        welcomeChannelId?: string;
        welcomeMessageType?: "card" | "embed";
        welcomeContent?: string;
        welcomeCardBg?: string;
        welcomeText?: string;
        welcomeSubtext?: string;
        enableDM?: boolean;
        welcomeEmbedTitle?: string;
        welcomeEmbedDesc?: string;
        welcomeEmbedColor?: string;
        welcomeEnabled?: boolean; // Saklar LOKAL tab Welcome - independen dari saklar umum welcome_enabled di Configuration

        // --- GOODBYE SETTINGS ---
        goodbyeChannelId?: string;
        goodbyeMessageType?: "card" | "embed";
        goodbyeContent?: string;
        goodbyeCardBg?: string;
        goodbyeText?: string;
        goodbyeSubtext?: string;
        goodbyeEmbedTitle?: string;
        goodbyeEmbedDesc?: string;
        goodbyeEmbedColor?: string;
        goodbyeEnabled?: boolean; // Saklar LOKAL tab Goodbye

        // --- ROLE ASSIGN SETTINGS ---
        autoRoles?: string[]; // Array of Role IDs
        roleAssignEnabled?: boolean; // Saklar LOKAL tab Role Assign
    };
}

interface ComponentProps {
    user: any;
    serverId: string;
    initialData: InitialData;
    initialLang: "en" | "id";
}

export default function Component({ user, serverId, initialData, initialLang }: ComponentProps) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const [activeTab, setActiveTab] = useState<"welcome" | "goodbye" | "autorole">("welcome");

    return (
        <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans">
            <Navbar user={user} currentLang={lang} changeLang={(l) => setLang(l)} />

            <div className="flex pt-20 h-auto md:h-[calc(100vh)] overflow-y-auto md:overflow-hidden w-full">
                <Sidebar serverId={serverId} serverData={initialData?.guild?.info} lang={lang} />

                <main className="w-full md:flex-1 md:overflow-y-auto p-6 md:p-8 bg-[#09070c] pb-28 md:pb-12 font-mono text-xs">
                    <div className="w-full max-w-5xl space-y-6">

                        {/* HEADER DASHBOARD */}
                        <div className="border-b border-neutral-800 pb-5 space-y-2">
                            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 text-[10px] text-purple-400 bg-purple-950/40 border border-purple-500/30 rounded-full">
                                <BsPersonPlus className="w-3 h-3" /> WELCOME_CONTROL_CENTER
                            </div>
                            <h1 className="text-2xl font-bold text-white">Welcome & Goodbye Settings</h1>
                        </div>

                        {/* TAB NAVIGATION */}
                        <div className="flex gap-2 border-b border-neutral-800 pb-3">
                            <button
                                onClick={() => setActiveTab("welcome")}
                                className={`flex items-center gap-2 px-4 py-2 rounded-lg cursor-pointer ${
                                    activeTab === "welcome" ? "bg-purple-600 text-white font-bold" : "bg-neutral-900 text-gray-400"
                                }`}
                            >
                                <BsPersonPlus className="w-4 h-4" /> Welcome
                            </button>
                            <button
                                onClick={() => setActiveTab("goodbye")}
                                className={`flex items-center gap-2 px-4 py-2 rounded-lg cursor-pointer ${
                                    activeTab === "goodbye" ? "bg-purple-600 text-white font-bold" : "bg-neutral-900 text-gray-400"
                                }`}
                            >
                                <BsPersonX className="w-4 h-4" /> Goodbye
                            </button>
                            <button
                                onClick={() => setActiveTab("autorole")}
                                className={`flex items-center gap-2 px-4 py-2 rounded-lg cursor-pointer ${
                                    activeTab === "autorole" ? "bg-purple-600 text-white font-bold" : "bg-neutral-900 text-gray-400"
                                }`}
                            >
                                <BsShieldCheck className="w-4 h-4" /> Role Assign
                            </button>
                        </div>

                        {/* TAB CONTENT (SETIAP KOMPONEN BERDIRI SENDIRI) */}
                        {activeTab === "welcome" && (
                            <WelcomeTab
                                serverId={serverId}
                                user={user}
                                channels={initialData?.guild?.channels || []}
                                initialSettings={initialData?.settings}
                                lang={lang}
                            />
                        )}

                        {activeTab === "goodbye" && (
                            <GoodbyeTab
                                serverId={serverId}
                                user={user}
                                channels={initialData?.guild?.channels || []}
                                initialSettings={initialData?.settings}
                                lang={lang}
                            />
                        )}

                        {activeTab === "autorole" && (
                            <RoleAssignTab
                                serverId={serverId}
                                roles={initialData?.guild?.roles || []}
                                initialAutoRoles={initialData?.settings?.autoRoles || []}
                                initialRoleAssignEnabled={initialData?.settings?.roleAssignEnabled}
                                lang={lang}
                            />
                        )}

                    </div>
                </main>
            </div>
        </div>
    );
}