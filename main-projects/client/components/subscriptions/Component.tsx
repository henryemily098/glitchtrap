"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { BsAward, BsCheckCircleFill, BsClockHistory, BsArrowRight } from "react-icons/bs";

interface SubscriptionsPageProps {
    user?: {
        id: string;
        username: string;
        avatar: string;
    } | null;
    initialLang?: "en" | "id";
}

// Struktur array supaya nanti tinggal tambah objek baru ketika paket lain siap.
const SUBSCRIPTION_PLANS = [
    {
        id: "pro",
        badge: { en: "SINGLE AVAILABLE PLAN", id: "PAKET UTAMA" },
        name: "Glitchtrap Pro",
        tagline: {
            en: "The starter supporter plan for Glitchtrap. Exact perks and pricing will be finalized soon.",
            id: "Paket langganan awal untuk Glitchtrap. Detail fitur dan harga final akan segera ditetapkan."
        },
        priceMonthly: { en: "TBA", id: "TBA" },
        priceYearly: { en: "TBA", id: "TBA" },
        perks: {
            en: [
                "Plan benefits are currently being finalized",
                "Managed manually by admins for now",
                "Support future Glitchtrap development",
                "More tiers can be added easily later"
            ],
            id: [
                "Daftar fitur paket sedang dirancang",
                "Saat ini masih dikelola manual oleh admin",
                "Mendukung pengembangan Glitchtrap ke depannya",
                "Tingkatan paket lain akan menyusul kemudian"
            ]
        }
    }
];

const TEXT = {
    en: {
        eyebrow: "SUBSCRIPTIONS // BETA",
        title: "Choose Your Glitchtrap Plan",
        subtitle: "For now, only one plan is available while we finalize perks, limits, and pricing.",
        monthly: "Monthly",
        yearly: "Yearly",
        comingSoon: "Checkout Coming Soon",
        backDashboard: "Go to Dashboard",
        footerNote: "Subscriptions are not enforced on bot features yet. Admins can still grant access manually from the admin panel."
    },
    id: {
        eyebrow: "SUBSCRIPTIONS // BETA",
        title: "Pilih Paket Glitchtrap",
        subtitle: "Untuk saat ini baru tersedia satu paket sembari menyiapkan daftar fitur, limit, dan harga final.",
        monthly: "Bulanan",
        yearly: "Tahunan",
        comingSoon: "Segera Hadir",
        backDashboard: "Buka Dashboard",
        footerNote: "Subscription belum di-apply ke fitur bot mana pun. Saat ini admin masih dapat memberikannya secara manual lewat panel admin."
    }
};

export default function SubscriptionsComponent({ user, initialLang = "id" }: SubscriptionsPageProps) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
    const t = TEXT[lang];

    const onLanguageChange = (selectedLang: "en" | "id") => {
        setLang(selectedLang);
        document.cookie = `NEXT_LOCALE=${selectedLang}; path=/; max-age=31536000; SameSite=Lax`;
    };

    return (
        <div className="min-h-screen bg-[#060409] text-gray-200 flex flex-col">
            <Navbar user={user} currentLang={lang} onLanguageChange={onLanguageChange} />

            <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20 space-y-10">
                {/* Header */}
                <div className="text-center space-y-4">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-950/50 border border-amber-500/30 text-amber-300 font-mono text-[10px] tracking-widest uppercase">
                        <BsAward /> {t.eyebrow}
                    </div>
                    <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                        {t.title}
                    </h1>
                    <p className="text-sm text-gray-400 max-w-xl mx-auto">
                        {t.subtitle}
                    </p>

                    {/* Billing Toggle */}
                    <div className="pt-2 inline-flex items-center p-1 rounded-xl bg-[#0c0a0f] border border-neutral-800 font-mono text-xs">
                        <button
                            type="button"
                            onClick={() => setBilling("monthly")}
                            className={`px-4 py-1.5 rounded-lg transition-all cursor-pointer ${
                                billing === "monthly"
                                    ? "bg-purple-600 text-white font-bold"
                                    : "text-gray-400 hover:text-white"
                            }`}
                        >
                            {t.monthly}
                        </button>
                        <button
                            type="button"
                            onClick={() => setBilling("yearly")}
                            className={`px-4 py-1.5 rounded-lg transition-all cursor-pointer ${
                                billing === "yearly"
                                    ? "bg-purple-600 text-white font-bold"
                                    : "text-gray-400 hover:text-white"
                            }`}
                        >
                            {t.yearly}
                        </button>
                    </div>
                </div>

                {/* Single Plan Card */}
                <div className="flex justify-center">
                    {SUBSCRIPTION_PLANS.map((plan) => (
                        <div
                            key={plan.id}
                            className="w-full max-w-md bg-[#0c0a0f] border border-amber-500/35 rounded-2xl p-7 space-y-6 shadow-[0_0_50px_rgba(245,158,11,0.08)]"
                        >
                            <div className="space-y-2">
                                <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-950/70 border border-amber-500/30 text-amber-300 text-[10px] font-mono uppercase tracking-wider">
                                    {plan.badge[lang]}
                                </span>
                                <h2 className="text-2xl font-extrabold text-white">{plan.name}</h2>
                                <p className="text-xs text-gray-400 leading-relaxed">{plan.tagline[lang]}</p>
                            </div>

                            <div className="flex items-baseline gap-2 border-y border-neutral-800 py-5">
                                <span className="text-4xl font-extrabold font-mono text-white">
                                    {billing === "monthly" ? plan.priceMonthly[lang] : plan.priceYearly[lang]}
                                </span>
                                <span className="text-xs font-mono text-gray-500">
                                    / {billing === "monthly" ? (lang === "id" ? "bulan" : "month") : (lang === "id" ? "tahun" : "year")}
                                </span>
                            </div>

                            <ul className="space-y-3">
                                {plan.perks[lang].map((perk, idx) => (
                                    <li key={idx} className="flex items-start gap-2.5 text-sm text-gray-300">
                                        <BsCheckCircleFill className="text-amber-400 mt-0.5 shrink-0" />
                                        <span>{perk}</span>
                                    </li>
                                ))}
                            </ul>

                            <div className="space-y-2.5 pt-2">
                                <button
                                    type="button"
                                    disabled
                                    className="w-full py-3 rounded-xl bg-amber-600/30 border border-amber-500/30 text-amber-200 font-bold text-sm flex items-center justify-center gap-2 cursor-not-allowed"
                                >
                                    <BsClockHistory /> {t.comingSoon}
                                </button>
                                <Link
                                    href="/dashboard"
                                    className="w-full py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-gray-300 hover:text-white text-xs font-mono flex items-center justify-center gap-1.5 transition-colors"
                                >
                                    {t.backDashboard} <BsArrowRight />
                                </Link>
                            </div>
                        </div>
                    ))}
                </div>

                <p className="text-center text-xs text-gray-500 max-w-lg mx-auto">
                    {t.footerNote}
                </p>
            </main>

            <Footer currentLang={lang} />
        </div>
    );
}
