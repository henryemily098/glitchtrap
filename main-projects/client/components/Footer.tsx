"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRouter } from "nextjs-toploader/app";
import { BsTerminal, BsDiscord, BsTwitter, BsCpu } from "react-icons/bs";

const content = {
    en: {
        tagline: "Advanced Discord entity ecosystem engineered for supreme server automation, database encryption, and seamless moderation matrix.",
        titleModules: "SUB_SYSTEMS",
        titleCompany: "NETWORK_NODES",
        titleSupport: "RESOURCES",
        copyright: "ALL RIGHTS RESERVED. OPERATING UNDER FAZBEAR ENTERTAINMENT."
    },
    id: {
        tagline: "Ekosistem entitas Discord tingkat lanjut yang dirancang untuk otomatisasi server tingkat tinggi, enkripsi database, dan matriks moderasi yang lancar.",
        titleModules: "SUB_SISTEM",
        titleCompany: "NODE_JARINGAN",
        titleSupport: "SUMBER_DAYA",
        copyright: "HAK CIPTA DILINDUNGI UNDANG-UNDANG. BEROPERASI DI BAWAH FAZBEAR ENTERTAINMENT."
    }
};

interface FooterProps {
    currentLang: "en" | "id";
}

export default function Footer({ currentLang }: FooterProps) {
    const t = content[currentLang];
    const router = useRouter();
    const pathname = usePathname();
    const isAtHome = pathname === "/";

    const handleSectionClick = (sectionId: string) => {
        if (isAtHome) {
            const element = document.getElementById(sectionId);
            if (element) element.scrollIntoView({ behavior: "smooth" });
        } else {
            router.push("/");
        }
    };

    const linksModules: { name: string; href?: string; sectionId?: string }[] = [
        { name: "Core Config", href: "/dashboard" },
        { name: "Strict Moderation", sectionId: "features" },
        { name: "Immersive Music", sectionId: "features" },
        { name: "Leveling Core", sectionId: "features" },
    ];

    const linksResources = [
        { name: "Documentation", href: "/guides" },
        { name: "Support Server", href: "https://discord.gg/xZ2uXY66aq" },
        { name: "Terms of Service", href: "/terms" },
        { name: "Privacy Protocol", href: "/privacy" },
    ];

    return (
        <footer className="w-full relative overflow-hidden font-mono text-xs pt-16 pb-12 mt-12">
            <div className="absolute bottom-0 right-1/4 w-[300px] h-[150px] bg-purple-900/5 rounded-full blur-[100px] pointer-events-none z-0"></div>
            <div className="max-w-screen-xl mx-auto px-4 relative z-10">
                <div className="grid grid-cols-1 md:grid-cols-5 gap-12 mb-16">
                    <div className="md:col-span-2 space-y-5">
                        <div className="flex items-center space-x-3 select-none">
                            <div className="relative p-[1px] bg-gradient-to-b from-purple-500 to-green-500 rounded-lg w-fit">
                                <div className="bg-[#0c0a0f] p-1.5 rounded-lg border border-neutral-900/40">
                                    <BsCpu className="w-4 h-4 text-purple-400 animate-pulse" />
                                </div>
                            </div>
                            <span className="self-center text-lg font-bold tracking-wider text-white">
                                GLITCHTRAP
                            </span>
                        </div>
                        <p className="text-gray-400 text-sm font-sans leading-relaxed max-w-sm">
                            {t.tagline}
                        </p>
                        <div className="flex items-center gap-3 pt-1">
                            <Link href="https://discord.gg/xZ2uXY66aq" target="_blank" className="p-2 bg-neutral-900/60 hover:bg-purple-950/40 border border-neutral-800 hover:border-purple-500/40 text-gray-400 hover:text-purple-400 rounded-lg transition-all duration-300">
                                <BsDiscord className="w-4 h-4" />
                            </Link>
                            <Link href="https://x.com/GlitchtrapBot" target="_blank" className="p-2 bg-neutral-900/60 border border-neutral-800 hover:border-gray-400 text-gray-400 hover:text-white rounded-lg transition-all duration-300">
                                <BsTwitter className="w-4 h-4" />
                            </Link>
                        </div>
                    </div>
                    <div className="space-y-4">
                        <h4 className="text-[11px] font-bold text-purple-400 tracking-widest select-none">// {t.titleModules}</h4>
                        <ul className="space-y-2.5">
                            {linksModules.map((link, idx) => (
                                <li key={idx}>
                                    {link.sectionId ? (
                                        <button
                                            type="button"
                                            onClick={() => handleSectionClick(link.sectionId!)}
                                            className="text-gray-400 hover:text-purple-400 transition-colors duration-200 cursor-pointer"
                                        >
                                            {link.name}
                                        </button>
                                    ) : (
                                        <Link href={link.href!} className="text-gray-400 hover:text-purple-400 transition-colors duration-200">
                                            {link.name}
                                        </Link>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div className="space-y-4">
                        <h4 className="text-[11px] font-bold text-neutral-400 tracking-widest select-none">// {t.titleSupport}</h4>
                        <ul className="space-y-2.5">
                        {linksResources.map((link, idx) => (
                            <li key={idx}>
                                <Link href={link.href} className="text-gray-400 hover:text-white transition-colors duration-200">
                                    {link.name}
                                </Link>
                            </li>
                        ))}
                        </ul>
                    </div>
                </div>
                <div className="border-t border-neutral-900 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[10px] text-gray-500">
                    <div className="flex items-center gap-2 select-none">
                        <BsTerminal className="w-3.5 h-3.5 text-green-500 animate-pulse" />
                        <span>SYS_STATUS: <span className="text-green-400 font-bold">ALL_SYSTEMS_OPERATIONAL</span></span>
                    </div>
                    <div className="text-center sm:text-right font-sans text-neutral-600">
                        &copy; {new Date().getFullYear()} GLITCHTRAP. {t.copyright}
                    </div>
                </div>
            </div>
        </footer>
    );
}
