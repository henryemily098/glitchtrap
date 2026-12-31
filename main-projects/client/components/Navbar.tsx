"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useRouter } from "nextjs-toploader/app";
import { BsGlobe, BsDoorOpen, BsChevronDown, BsShieldCheck, BsGrid, BsList, BsX } from "react-icons/bs";
import Image from "next/image";
import Logo from "@/assets/logo.png";

interface UniversalNavbarProps {
  user: any;
  currentLang: "en" | "id";
  changeLang: (lang: "en" | "id") => void;
}

export default function Navbar({ user, currentLang, changeLang }: UniversalNavbarProps) {
  const navRef = useRef<HTMLElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const router = useRouter();
  const pathname = usePathname();
  const isAtHome = pathname === "/";

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (langRef.current && !langRef.current.contains(event.target as Node)) setLangDropdownOpen(false);
            if (profileRef.current && !profileRef.current.contains(event.target as Node)) setProfileDropdownOpen(false);
            if (navRef.current && !navRef.current.contains(event.target as Node)) setMobileMenuOpen(false);
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        setMobileMenuOpen(false);
    }, [pathname]);

    const scrollToFeatures = (id: string) => {
        setMobileMenuOpen(false);
        if (isAtHome) {
            const element = document.getElementById(id === "/" ? "landing" : id);
            if (element) element.scrollIntoView({ behavior: "smooth" });
        } else router.push("/");
    };

    const navigateTo = (path: string) => {
        setMobileMenuOpen(false);
        router.push(path);
    };

    const navItems = [
        {
            label: currentLang === "en" ? "Features" : "Fitur Utama",
            prefixColor: "text-purple-500/60",
            hoverColor: "hover:text-purple-400",
            onClick: () => scrollToFeatures("features"),
        },
        {
            label: currentLang === "en" ? "Network" : "Jaringan",
            prefixColor: "text-blue-500/60",
            hoverColor: "hover:text-purple-400",
            onClick: () => scrollToFeatures("network"),
        },
        {
            label: currentLang === "en" ? "Articles" : "Artikel",
            prefixColor: "text-green-500/60",
            hoverColor: "hover:text-green-400",
            onClick: () => navigateTo("/articles"),
        },
        {
            label: currentLang === "en" ? "Subscriptions" : "Langganan",
            prefixColor: "text-amber-500/60",
            hoverColor: "hover:text-amber-400",
            onClick: () => navigateTo("/subscriptions"),
        },
        {
            label: currentLang === "en" ? "Dashboard" : "Dasbor",
            prefixColor: "text-neutral-600",
            hoverColor: "hover:text-white",
            onClick: () => navigateTo("/dashboard"),
        },
    ];

    return (
        <nav ref={navRef} className="bg-[#0c0a0f]/80 backdrop-blur-md fixed w-full z-50 top-0 start-0 border-b border-neutral-900">
            <div className="max-w-screen-xl flex items-center justify-between mx-auto p-4">
                <div onClick={() => scrollToFeatures("/")} className="flex items-center space-x-3 group cursor-pointer select-none">
                    <div className="relative p-[1px] bg-gradient-to-b from-purple-500 to-green-500 rounded-full">
                        <Image src={Logo} loading="eager" className="h-10 w-10 rounded-full object-cover" alt="Glitchtrap Logo" />
                    </div>
                    <span className="self-center text-lg font-mono font-bold tracking-wider text-white group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-purple-400 group-hover:to-green-400 transition-all duration-300">
                        GLITCHTRAP
                    </span>
                </div>

                {/* Desktop Controls */}
                <div className="hidden md:flex items-center gap-4">
                    <div className="flex items-center gap-5 mr-2">
                        {navItems.map((item) => (
                            <button
                                key={item.label}
                                onClick={item.onClick}
                                className={`text-xs font-mono text-gray-400 ${item.hoverColor} transition-colors cursor-pointer`}
                            >
                                <span className={`${item.prefixColor} mr-1`}>//</span>
                                {item.label}
                            </button>
                        ))}
                    </div>

                    <div className="relative" ref={langRef}>
                        <button
                            onClick={() => setLangDropdownOpen(!langDropdownOpen)}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-900/60 hover:bg-neutral-800 text-gray-300 font-mono text-xs font-semibold rounded-lg border border-neutral-800 transition-all cursor-pointer"
                        >
                            <BsGlobe className="w-3 h-3 text-purple-400 animate-[spin_20s_linear_infinite]" />
                            <span className="uppercase">{currentLang}</span>
                        </button>

                        {langDropdownOpen && (
                            <div className="absolute right-0 mt-2 w-28 bg-[#0c0a0f] border border-neutral-800 rounded-lg shadow-xl overflow-hidden z-50 font-mono text-xs">
                                <button
                                    onClick={() => { changeLang("en"); setLangDropdownOpen(false); }}
                                    className={`w-full text-left px-4 py-2 cursor-pointer ${currentLang === "en" ? "bg-purple-950/40 text-purple-400 font-bold" : "text-gray-400 hover:bg-neutral-900"}`}
                                >
                                    🇺🇸 English
                                </button>
                                <button
                                    onClick={() => { changeLang("id"); setLangDropdownOpen(false); }}
                                    className={`w-full text-left px-4 py-2 cursor-pointer ${currentLang === "id" ? "bg-purple-950/40 text-purple-400 font-bold" : "text-gray-400 hover:bg-neutral-900"}`}
                                >
                                    🇮🇩 Indonesia
                                </button>
                            </div>
                        )}
                    </div>

                    {user ? (
                        <div className="relative pl-2 border-l border-neutral-800" ref={profileRef}>
                            <button
                                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                                className="flex items-center gap-2 cursor-pointer group focus:outline-none select-none"
                            >
                                <Image
                                    src={user.avatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png` : Logo.src}
                                    width={32}
                                    height={32}
                                    className="w-8 h-8 rounded-full border border-purple-500/50 group-hover:border-green-400/80 transition-colors"
                                    alt="User Avatar"
                                />
                                <span className="text-xs font-mono hidden lg:inline text-gray-300 group-hover:text-white transition-colors">{user.username}</span>
                                <BsChevronDown className={`w-3 h-3 text-gray-500 group-hover:text-gray-300 transition-transform duration-300 ${profileDropdownOpen ? "rotate-180" : ""}`} />
                            </button>

                            {profileDropdownOpen && (
                                <div className="absolute right-0 mt-3 w-56 bg-[#0c0a0f] border border-neutral-800 rounded-xl shadow-[0_10px_30px_rgba(0,0,0,0.7)] overflow-hidden z-50 font-mono text-xs animate-[fadeIn_0.2s_ease-out]">
                                    <div className="p-4 bg-neutral-950/60 border-b border-neutral-900 flex flex-col gap-1">
                                        <div className="flex items-center gap-1.5 text-[10px] text-green-400">
                                            <BsShieldCheck className="w-3 h-3" /> AUTHORIZED_USER
                                        </div>
                                        <div className="text-white font-bold truncate text-sm">{user.username}</div>
                                        <div className="text-gray-500 text-[10px] truncate">ID: {user.id}</div>
                                    </div>
                                    <div className="p-1.5 space-y-1">
                                        <button
                                            onClick={() => {
                                                router.push("/dashboard");
                                                setProfileDropdownOpen(false);
                                            }}
                                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-gray-300 hover:text-purple-400 bg-neutral-900/20 hover:bg-purple-950/20 border border-neutral-900 hover:border-purple-500/30 transition-all duration-200 cursor-pointer"
                                        >
                                            <BsGrid className="w-4 h-4 text-purple-400" />
                                            <span className="font-semibold">{currentLang === "en" ? "Server Selection" : "Pilihan Server"}</span>
                                        </button>

                                        <button
                                            onClick={() => window.location.href = "/auth/logout"}
                                            className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-red-400 hover:text-white bg-red-950/10 hover:bg-red-700/80 border border-red-900/30 hover:border-red-500 transition-all duration-200 cursor-pointer group"
                                        >
                                            <span className="font-bold tracking-wider group-hover:animate-pulse">[ DISCONNECT ]</span>
                                            <BsDoorOpen className="w-4 h-4 text-red-400 group-hover:text-white transition-transform group-hover:translate-x-0.5" />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <button
                            onClick={() => window.location.href = "/auth"}
                            className="cursor-pointer px-4 py-1.5 bg-purple-700 hover:bg-purple-600 text-white font-bold text-xs rounded-lg transition-all duration-300 shadow-[0_0_15px_rgba(147,51,234,0.3)] border border-purple-400/30"
                        >
                            Log In
                        </button>
                    )}
                </div>

                {/* Mobile Menu Toggle */}
                <button
                    type="button"
                    aria-label={mobileMenuOpen ? (currentLang === "en" ? "Close menu" : "Tutup menu") : (currentLang === "en" ? "Open menu" : "Buka menu")}
                    aria-expanded={mobileMenuOpen}
                    onClick={() => setMobileMenuOpen((prev) => !prev)}
                    className="md:hidden relative w-9 h-9 flex items-center justify-center rounded-lg bg-neutral-900/60 hover:bg-neutral-800 border border-neutral-800 text-gray-200 transition-colors cursor-pointer"
                >
                    <BsList className={`w-5 h-5 absolute transition-all duration-200 ease-in-out ${mobileMenuOpen ? "opacity-0 rotate-90 scale-75" : "opacity-100 rotate-0 scale-100"}`} />
                    <BsX className={`w-5 h-5 absolute transition-all duration-200 ease-in-out ${mobileMenuOpen ? "opacity-100 rotate-0 scale-100" : "opacity-0 -rotate-90 scale-75"}`} />
                </button>
            </div>

            {/* Mobile Collapsible Menu */}
            <div
                aria-hidden={!mobileMenuOpen}
                className={`md:hidden grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
                    mobileMenuOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0 pointer-events-none"
                }`}
            >
                <div className="overflow-hidden">
                    <div
                        className={`bg-[#0c0a0f]/95 backdrop-blur-md border-t border-neutral-900 px-4 pt-3 pb-4 space-y-4 font-mono transition-transform duration-300 ease-in-out ${
                            mobileMenuOpen ? "translate-y-0" : "-translate-y-2"
                        }`}
                    >
                        <div className="flex flex-col space-y-1">
                            {navItems.map((item) => (
                                <button
                                    key={item.label}
                                    onClick={item.onClick}
                                    tabIndex={mobileMenuOpen ? 0 : -1}
                                    className={`w-full text-left px-3 py-2.5 rounded-lg text-sm text-gray-300 ${item.hoverColor} hover:bg-neutral-900/70 transition-colors cursor-pointer`}
                                >
                                    <span className={`${item.prefixColor} mr-2`}>//</span>
                                    {item.label}
                                </button>
                            ))}
                        </div>

                        {/* Language Switcher */}
                        <div className="pt-3 border-t border-neutral-900 space-y-2">
                            <div className="flex items-center gap-1.5 text-[10px] text-gray-500 uppercase tracking-wider px-1">
                                <BsGlobe className="w-3 h-3 text-purple-400" />
                                <span>{currentLang === "en" ? "Language" : "Bahasa"}</span>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    onClick={() => { changeLang("en"); setMobileMenuOpen(false); }}
                                    tabIndex={mobileMenuOpen ? 0 : -1}
                                    className={`px-3 py-2 rounded-lg text-xs border transition-all cursor-pointer ${currentLang === "en" ? "bg-purple-950/40 text-purple-300 border-purple-500/40 font-bold" : "bg-neutral-900/40 text-gray-400 border-neutral-800 hover:bg-neutral-900"}`}
                                >
                                    🇺🇸 English
                                </button>
                                <button
                                    onClick={() => { changeLang("id"); setMobileMenuOpen(false); }}
                                    tabIndex={mobileMenuOpen ? 0 : -1}
                                    className={`px-3 py-2 rounded-lg text-xs border transition-all cursor-pointer ${currentLang === "id" ? "bg-purple-950/40 text-purple-300 border-purple-500/40 font-bold" : "bg-neutral-900/40 text-gray-400 border-neutral-800 hover:bg-neutral-900"}`}
                                >
                                    🇮🇩 Indonesia
                                </button>
                            </div>
                        </div>

                        {/* Auth / Profile Section */}
                        <div className="pt-3 border-t border-neutral-900">
                            {user ? (
                                <div className="bg-neutral-950/60 border border-neutral-800 rounded-xl overflow-hidden">
                                    <div className="p-3 border-b border-neutral-900 flex items-center gap-3">
                                        <Image
                                            src={user.avatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png` : Logo.src}
                                            width={36}
                                            height={36}
                                            className="w-9 h-9 rounded-full border border-purple-500/50 shrink-0"
                                            alt="User Avatar"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-1 text-[10px] text-green-400">
                                                <BsShieldCheck className="w-3 h-3" /> AUTHORIZED_USER
                                            </div>
                                            <div className="text-white font-bold truncate text-sm">{user.username}</div>
                                            <div className="text-gray-500 text-[10px] truncate">ID: {user.id}</div>
                                        </div>
                                    </div>
                                    <div className="p-2 space-y-1.5">
                                        <button
                                            onClick={() => navigateTo("/dashboard")}
                                            tabIndex={mobileMenuOpen ? 0 : -1}
                                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-gray-300 hover:text-purple-400 bg-neutral-900/40 hover:bg-purple-950/20 border border-neutral-800 hover:border-purple-500/30 transition-all cursor-pointer"
                                        >
                                            <BsGrid className="w-4 h-4 text-purple-400" />
                                            <span className="font-semibold">{currentLang === "en" ? "Server Selection" : "Pilihan Server"}</span>
                                        </button>
                                        <button
                                            onClick={() => window.location.href = "/auth/logout"}
                                            tabIndex={mobileMenuOpen ? 0 : -1}
                                            className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs text-red-400 hover:text-white bg-red-950/10 hover:bg-red-700/80 border border-red-900/30 hover:border-red-500 transition-all cursor-pointer group"
                                        >
                                            <span className="font-bold tracking-wider">[ DISCONNECT ]</span>
                                            <BsDoorOpen className="w-4 h-4 text-red-400 group-hover:text-white transition-transform group-hover:translate-x-0.5" />
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <button
                                    onClick={() => window.location.href = "/auth"}
                                    tabIndex={mobileMenuOpen ? 0 : -1}
                                    className="w-full cursor-pointer px-4 py-2.5 bg-purple-700 hover:bg-purple-600 text-white font-bold text-xs rounded-lg transition-all duration-300 shadow-[0_0_15px_rgba(147,51,234,0.3)] border border-purple-400/30"
                                >
                                    Log In
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </nav>
    );
}