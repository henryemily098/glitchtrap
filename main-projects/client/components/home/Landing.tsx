"use client"

import { BsTerminal } from "react-icons/bs";
import Link from "next/link";
import Image from "next/image";
import logo from "@/assets/logo.png";

const content = {
    en: {
        badge: "I M  A L W A Y S  H E R E",
        heroTitle: "Control Your Server Alongside",
        heroDesc: "The digital entity from the Help Wanted world has breached Discord. An all-in-one bot featuring advanced protection, music, activity levels, and dark entertainment.",
        btnInvite: "Invite To Discord",
        btnDocs: "Read Documentation",
    },
    id: {
        badge: "S A Y A  S E L A L U  D I  S I N I",
        heroTitle: "Kuasai Server Anda Bersama",
        heroDesc: "Entitas digital dari dunia Help Wanted kini hadir di Discord. Bot serba guna dengan fitur proteksi, musik, tingkat keaktifan, dan hiburan gelap.",
        btnInvite: "Undang Ke Discord",
        btnDocs: "Pelajari Dokumentasi"
    }
};

interface LandingProps {
    initialLang: "en" | "id";
}

export default function Landing({ initialLang }: LandingProps) {
    const t = content[initialLang];
    return (
        <section id="landing" className="relative pt-32 pb-20 md:pt-40 md:pb-32 max-w-screen-xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-12">
            <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] md:w-[500px] md:h-[500px] bg-purple-900/20 rounded-full blur-[120px] pointer-events-none z-0"></div>
            <div className="absolute top-1/3 right-10 w-[200px] h-[200px] bg-green-900/10 rounded-full blur-[100px] pointer-events-none z-0"></div>

            <div className="flex-1 space-y-6 text-center md:text-left z-10">
                <div className="inline-flex items-center gap-2 px-3 py-1 text-xs font-mono tracking-wider text-green-400 bg-green-950/40 border border-green-500/30 rounded-full shadow-[0_0_15px_rgba(34,197,94,0.1)]">
                    <BsTerminal className="w-3 h-3 animate-pulse" /> {t.badge}
                </div>
                <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-white leading-tight">
                    {t.heroTitle} <br />
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-500 via-fuchsia-400 to-green-400 drop-shadow-[0_0_20px_rgba(168,85,247,0.4)] font-mono animate-pulse">
                        GLITCHTRAP
                    </span>
                </h1>
                <p className="text-gray-400 text-lg max-w-xl mx-auto md:mx-0">
                    {t.heroDesc}
                </p>
                <div className="flex flex-col sm:flex-row justify-center md:justify-start gap-4 pt-4">
                    <Link href="/invite" className="px-8 py-4 bg-purple-700 hover:bg-purple-600 font-bold rounded-lg transition-all duration-300 transform hover:-translate-y-1 text-center shadow-[0_0_20px_rgba(147,51,234,0.5)] hover:shadow-[0_0_30px_rgba(147,51,234,0.8)] border border-purple-400/40">
                        {t.btnInvite}
                    </Link>
                    <Link href="/guides" className="px-8 py-4 bg-neutral-900/80 hover:bg-neutral-800 text-gray-300 font-medium rounded-lg transition-all duration-300 text-center border border-gray-800 hover:border-green-500/50 hover:text-green-400">
                        {t.btnDocs}
                    </Link>
                </div>
            </div>

            <div className="flex-1 flex justify-center items-center z-10 relative group">
                <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-green-500 rounded-full blur-[40px] opacity-20 group-hover:opacity-40 transition-opacity duration-500"></div>
                <div className="relative p-2 bg-gradient-to-b from-purple-500 via-transparent to-green-500 rounded-full p-[3px] animate-[spin_10s_linear_infinite_reverse]">
                    <div className="bg-[#0c0a0f] p-4 rounded-full">
                        <Image src={logo} alt="Glitchtrap Avatar" className="w-64 h-64 md:w-80 md:h-80 rounded-full object-cover transform transition-transform duration-500 group-hover:scale-105 filter grayscale-[20%] sepia-[10%] group-hover:grayscale-0 shadow-[0_0_40px_rgba(168,85,247,0.3)]" priority />
                    </div>
                </div>
                <div className="absolute -top-2 -left-2 text-xs font-mono text-green-500/40 select-none">ERR_SYSTEM_0x00F</div>
                <div className="absolute -bottom-2 -right-2 text-xs font-mono text-purple-500/40 select-none">I_SEE_YOU</div>
            </div>
        </section>
    )
}