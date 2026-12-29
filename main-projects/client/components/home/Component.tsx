"use client"

import { useState } from "react";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Landing from "@/components/home/Landing";
import BotNetwork from "@/components/home/BotNetwork";
import Features from "@/components/home/Features";

interface HomeClientProps {
  user: any;
  initialLang: "en" | "id";
}

export default function Component({ user, initialLang }: HomeClientProps) {
  const [lang, setLang] = useState<"en" | "id">(initialLang);

  const onLanguageChange = (selectedLang: "en" | "id") => {
    setLang(selectedLang);
    document.cookie = `NEXT_LOCALE=${selectedLang}; path=/; max-age=31536000; SameSite=Lax`;
  };

  return (
    <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-purple-500 selection:text-black overflow-x-hidden">
      <Navbar user={user} currentLang={lang} changeLang={onLanguageChange} />

      <Landing initialLang={lang} />

      <hr className="border-gray-900 max-w-screen-xl mx-auto" />

      <Features lang={lang} />

      <hr className="border-gray-900 max-w-screen-xl mx-auto" />

      <BotNetwork currentLang={lang} />

      <Footer currentLang={lang} />
    </div>
  );
}