"use client"

import {
    BsBell,
    BsController,
    BsMusicNote,
    BsShield,
    BsTrophy
} from "react-icons/bs";

const content = {
  en: {
    featuresTitle: "Key Features",
    featuresBadge: "[CONTROLLED]",
    featuresDesc: "Everything you need to manage your digital community within the palm of a plush rabbit's hand.",
    featuresList: [
      { title: "Strict Moderation", desc: "Secure your server like a locked basement. Automatically purge rule-breakers and dynamic threats." },
      { title: "Immersive Music", desc: "Play your favorite tracks or nonstop 8-bit horror circus themes with high-fidelity audio quality." },
      { title: "Leveling System", desc: "Track user engagement. Earn XP and special ranks to escape Glitchtrap's digital snare." },
      { title: "Notification", desc: "Set up notifications on your server from YouTube and Twitch so your fans don't miss your videos/streams." },
      { title: "Mini Games", desc: "Play interactive FNaF-themed mini-games right inside your Discord chat—if you dare." }
    ]
  },
  id: {
    featuresTitle: "Fitur Utama",
    featuresBadge: "[DIKENDALIKAN]",
    featuresDesc: "Segala hal yang Anda butuhkan untuk mengelola komunitas digital Anda dalam satu genggaman boneka kelinci.",
    featuresList: [
      { title: "Moderasi Ketat", desc: "Kendalikan server Anda bagaikan mengunci ruangan bawah tanah. Bersihkan pelanggar secara otomatis." },
      { title: "Musik Imersif", desc: "Putar lagu favorit atau lagu tema sirkus horor 8-bit secara nonstop dengan kualitas audio tinggi." },
      { title: "Sistem Leveling", desc: "Pantau keaktifan member. Raih XP dan rank spesial untuk melarikan diri dari jebakan digital Glitchtrap." },
      { title: "Notifikasi", desc: "Atur notifikasi pada server-mu yang berasal dari youtube dan twitch agar penggemar-mu tidak ketinggalan video/stream-mu." },
      { title: "Mini Games", desc: "Mainkan game interaktif bertema FNaF langsung di dalam chat Discord Anda jika Anda berani." }
    ]
  }
};

interface FeaturesProps {
    lang: "en" | "id";
}

export default function Features({ lang }: FeaturesProps) {
    const t = content[lang];
    const icons = [
        <BsShield key="1" className="w-8 h-8 text-purple-500 group-hover:text-green-400 transition-colors" />,
        <BsMusicNote key="2" className="w-8 h-8 text-purple-500 group-hover:text-green-400 transition-colors" />,
        <BsTrophy key="3" className="w-8 h-8 text-purple-500 group-hover:text-green-400 transition-colors" />,
        <BsBell key={4} className="w-8 h-8 text-purple-500 group-hover:text-green-400 transition-colors" />,
        <BsController key="4" className="w-8 h-8 text-purple-500 group-hover:text-green-400 transition-colors" />
    ];
    const features = t.featuresList.map((item, index) => ({
        ...item,
        icon: icons[index]
    }));

    const doubledFeatures = [...features, ...features, ...features];

    return (
        <section id="features" className="max-w-screen-xl mx-auto px-4 py-24 relative">
            <div className="text-center space-y-4 mb-16">
                <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tight">
                    {t.featuresTitle} <span className="font-mono text-green-400 text-xl font-normal">{t.featuresBadge}</span>
                </h2>
                <p className="text-gray-400 max-w-xl mx-auto">
                    {t.featuresDesc}
                </p>
            </div>

            <div className="relative w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,white_15%,white_85%,transparent)]">
                
                {/* Track yang Berjalan Menggunakan Animasi CSS murni */}
                <div className="flex gap-6 w-max animate-marquee hover:[animation-play-state:paused] py-4">
                    {doubledFeatures.map((feature, idx) => (
                        <div 
                            key={idx} 
                            className="w-[290px] sm:w-[320px] shrink-0 group p-6 bg-neutral-900/40 border border-neutral-800 hover:border-purple-500/40 rounded-xl transition-all duration-300 hover:-translate-y-1.5 backdrop-blur-sm relative overflow-hidden flex flex-col justify-between"
                        >
                            <div className="absolute top-0 left-0 w-0 h-[2px] bg-gradient-to-r from-purple-500 to-green-400 group-hover:w-full transition-all duration-500"></div>
                            
                            <div>
                                <div className="mb-4 bg-neutral-900 p-3 rounded-lg w-fit border border-neutral-800 group-hover:border-purple-900/50">
                                    {feature.icon}
                                </div>
                                <h3 className="text-xl font-bold text-white mb-2 group-hover:text-purple-400 transition-colors">
                                    {feature.title}
                                </h3>
                                <p className="text-gray-400 text-sm leading-relaxed">
                                    {feature.desc}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <style jsx global>{`
                @keyframes marquee {
                    0% {
                        transform: translateX(0);
                    }
                    100% {
                        transform: translateX(-33.3333%);
                    }
                }
                .animate-marquee {
                    /* Atur durasi di bawah (30s) jika ingin lebih lambat (misal 40s) atau lebih cepat (20s) */
                    animation: marquee 30s linear infinite;
                }
            `}</style>
        </section>
    );
}