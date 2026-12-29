"use client";

import { useState } from "react";
import Image from "next/image";
import { BsGear, BsPlusLg, BsTerminal, BsServer } from "react-icons/bs";
import { useRouter } from "nextjs-toploader/app";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const content = {
  en: {
    navDocs: "Documentation",
    navHome: "Home",
    title: "Select a Server",
    subtitle: "Choose a digital chamber to configure Glitchtrap's entity settings.",
    searchPlaceholder: "Search your server...",
    btnManage: "Manage Server",
    btnInvite: "Invite Bot",
    noServers: "No servers found. Make sure you are a Server Administrator.",
    badgeText: "SYSTEM_ACCESS_GRANTED"
  },
  id: {
    navDocs: "Dokumentasi",
    navHome: "Beranda",
    title: "Pilih Server",
    subtitle: "Pilih ruang digital untuk mengonfigurasi pengaturan entitas Glitchtrap.",
    searchPlaceholder: "Cari server Anda...",
    btnManage: "Kelola Server",
    btnInvite: "Undang Bot",
    noServers: "Server tidak ditemukan. Pastikan Anda adalah Administrator Server.",
    badgeText: "AKSES_SISTEM_DIIZINKAN"
  }
};

interface ServerData {
  id: string;
  name: string;
  icon: string | null;
  owner: boolean;
  permissions: string;
  features: string[];
  botJoined: boolean;
}

interface DashboardClientProps {
  user: any;
  initialServers: ServerData[];
  initialLang: "en" | "id";
}

export default function Component({ user, initialServers, initialLang }: DashboardClientProps) {
  const [lang, setLang] = useState<"en" | "id">(initialLang);
  const [search, setSearch] = useState("");
  const router = useRouter();
  
  const t = content[lang];

  const handleLanguageChange = (selectedLang: "en" | "id") => {
    setLang(selectedLang);
    document.cookie = `NEXT_LOCALE=${selectedLang}; path=/; max-age=31536000; SameSite=Lax`;
  };

  const filteredServers = initialServers.filter(server =>
    server.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-purple-500 selection:text-black overflow-x-hidden">
      
      {/* Panggil Navbar yang sudah dipisah */}
      <Navbar 
        user={user} 
        currentLang={lang} 
        changeLang={handleLanguageChange}
      />

      {/* Konten Utama */}
      <main className="max-w-screen-xl mx-auto px-4 pt-32 pb-20 relative z-10">
        <div className="absolute top-10 left-1/4 w-[400px] h-[400px] bg-purple-900/10 rounded-full blur-[150px] pointer-events-none -z-10"></div>
        <div className="absolute bottom-10 right-10 w-[300px] h-[300px] bg-green-900/5 rounded-full blur-[120px] pointer-events-none -z-10"></div>

        <div className="text-center md:text-left space-y-4 mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 text-xs font-mono text-purple-400 bg-purple-950/30 border border-purple-500/20 rounded-full">
            <BsTerminal className="w-3 h-3 animate-pulse text-green-400" /> {t.badgeText}
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white">
            {t.title}
          </h1>
          <p className="text-gray-400 max-w-xl text-sm">
            {t.subtitle}
          </p>

          <div className="pt-2 max-w-md">
            <input 
              type="text"
              placeholder={t.searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full px-4 py-2.5 bg-neutral-900/50 border border-neutral-800 rounded-lg text-sm text-gray-200 focus:outline-none focus:border-purple-500/60 placeholder-gray-600 transition-all font-mono"
            />
          </div>
        </div>

        {filteredServers.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-neutral-800 rounded-xl bg-neutral-900/10 font-mono text-sm text-gray-500">
            {t.noServers}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredServers.map((server) => (
              <div 
                key={server.id}
                className="group p-5 bg-neutral-900/30 border border-neutral-800 hover:border-neutral-700 rounded-xl transition-all duration-300 backdrop-blur-sm flex flex-col justify-between relative overflow-hidden"
              >
                <div className={`absolute top-0 left-0 w-0 h-[2px] bg-gradient-to-r ${server.botJoined ? 'from-purple-500 to-fuchsia-400' : 'from-green-500 to-emerald-400'} group-hover:w-full transition-all duration-500`}></div>

                <div className="flex items-center gap-4 mb-6">
                  {server.icon ? (
                    <Image
                      src={`https://cdn.discordapp.com/icons/${server.id}/${server.icon}.png`}
                      alt={server.name}
                      width={56}
                      height={56}
                      className="w-14 h-14 rounded-xl object-cover border border-neutral-800 group-hover:border-neutral-700 transition-colors"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-neutral-900 border border-neutral-800 flex items-center justify-center text-purple-400 group-hover:text-green-400 transition-colors">
                      <BsServer className="w-6 h-6" />
                    </div>
                  )}

                  <div className="overflow-hidden">
                    <h3 className="font-bold text-white text-base truncate group-hover:text-purple-400 transition-colors duration-200">
                      {server.name}
                    </h3>
                    <span className="text-[10px] font-mono text-gray-500 block truncate">ID: {server.id}</span>
                  </div>
                </div>

                {server.botJoined ? (
                  <button 
                    onClick={() => router.push(`/dashboard/${server.id}`)}
                    className="w-full py-2.5 bg-neutral-950/80 hover:bg-purple-900/30 text-purple-400 hover:text-white font-mono text-xs font-bold rounded-lg border border-purple-900/40 hover:border-purple-500/80 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_15px_rgba(147,51,234,0.05)] hover:shadow-[0_0_15px_rgba(147,51,234,0.2)]"
                  >
                    <BsGear className="w-3.5 h-3.5 animate-[spin_4s_linear_infinite]" />
                    {t.btnManage}
                  </button>
                ) : (
                  <button 
                    onClick={() => router.push(`/invite/${server.id}`)}
                    className="w-full py-2.5 bg-green-950/20 hover:bg-green-700 text-green-400 hover:text-white font-mono text-xs font-bold rounded-lg border border-green-900/50 hover:border-green-400 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_15px_rgba(34,197,94,0.05)] hover:shadow-[0_0_20px_rgba(34,197,94,0.3)]"
                  >
                    <BsPlusLg className="w-3.5 h-3.5" />
                    {t.btnInvite}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer currentLang={lang} />
    </div>
  );
}