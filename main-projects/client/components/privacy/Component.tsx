"use client";

import { useState } from "react";
import { BsShieldLock, BsDiscord } from "react-icons/bs";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

interface PrivacyProps {
    user: any;
    initialLang: "en" | "id";
}

const content = {
    en: {
        eyebrow: "PRIVACY_PROTOCOL",
        title: "Privacy Protocol",
        updated: "Last updated: December 29, 2026",
        intro: "Privacy Protocol is Glitchtrap's privacy policy. It explains what information we collect when you use the Discord bot and web dashboard, why we use it, how it is protected, and how you can request deletion.",
        sections: [
            {
                heading: "1. Data We Collect",
                body: "To provide core features, Glitchtrap may process and store: (a) Discord identifiers such as User ID, Guild (server) ID, Channel ID, Role ID, username, and avatar URL via Discord OAuth2 and bot interactions; (b) Server configuration settings (prefix, language, moderator roles, welcome/goodbye settings, starboard, notification feeds, and auto-moderation rules); (c) Feature records such as leveling XP, member warnings (reason, timestamp, moderator), and minimal announcement pointers (guild, channel, message ID, sender, and timestamp); (d) Temporary playback state (current track, queue, loop mode, and volume) cached briefly for the music dashboard and public player."
            },
            {
                heading: "2. Data We Do NOT Store",
                body: "Glitchtrap does not store full chat logs of your server messages. For Discord server bans, the moderation dashboard fetches live data directly from Discord rather than maintaining a copy in our database. For announcements, full message text and images are fetched live from Discord only when viewed."
            },
            {
                heading: "3. How We Use Information",
                body: "Collected data is used strictly to operate, display, and secure the features you enable—such as authenticating dashboard access, calculating leveling progress, enforcing moderation rules, sending configured alerts or announcements, and syncing music playback status."
            },
            {
                heading: "4. Cookies & Sessions",
                body: "The web dashboard uses essential cookies solely for authentication sessions and interface preferences (such as your selected EN/ID language via the NEXT_LOCALE cookie). We do not use third-party advertising cookies."
            },
            {
                heading: "5. Data Sharing & Third-Party Services",
                body: "We do not sell, rent, or trade your personal data. Data is exchanged only with necessary infrastructure and third-party APIs required for the Service to function (such as the Discord API, and external channel metadata from YouTube or Twitch when notification feeds are enabled)."
            },
            {
                heading: "6. Data Retention & Security",
                body: "We apply reasonable technical safeguards—including access controls, session token handling, and environment isolation—to protect stored data. Temporary cache data (such as live music state) expires automatically. Stale announcement pointers whose messages are deleted on Discord are automatically cleaned up when history is checked."
            },
            {
                heading: "7. Your Rights (Access & Deletion)",
                body: "In line with general international privacy principles (such as GDPR and CCPA), you may request access to, correction of, or deletion of data associated with your Discord account or server. Server administrators can also directly remove warnings, notification feeds, and announcement records from the dashboard."
            },
            {
                heading: "8. Children's Privacy",
                body: "Glitchtrap is not intended for users below the minimum age required by Discord's Terms of Service. If you believe personal data from an underage user has been collected improperly, please contact us so we can remove it."
            },
            {
                heading: "9. Policy Updates & Contact",
                body: "We may update this Privacy Protocol from time to time as features evolve. For privacy inquiries or data deletion requests, please contact the Glitchtrap team via our official Discord support server."
            }
        ],
        supportLabel: "Request Support / Data Deletion"
    },
    id: {
        eyebrow: "PROTOKOL_PRIVASI",
        title: "Privacy Protocol (Kebijakan Privasi)",
        updated: "Terakhir diperbarui: 29 Desember 2026",
        intro: "Privacy Protocol adalah kebijakan privasi Glitchtrap. Halaman ini menjelaskan data apa saja yang dikumpulkan saat Anda menggunakan bot Discord dan dashboard web, tujuan penggunaannya, bagaimana data dilindungi, serta cara meminta penghapusan data.",
        sections: [
            {
                heading: "1. Data yang Kami Kumpulkan",
                body: "Untuk menjalankan fitur bot dan dashboard, Glitchtrap dapat memproses dan menyimpan: (a) Identitas Discord seperti User ID, Guild (server) ID, Channel ID, Role ID, username, dan URL avatar melalui Discord OAuth2 serta interaksi bot; (b) Pengaturan server (prefix, bahasa, moderator roles, welcome/goodbye, starboard, notification feed, dan aturan auto-moderasi); (c) Data fitur seperti XP leveling, catatan warning member (alasan, waktu, moderator), serta pointer minimal riwayat pengumuman (guild, channel, message ID, pengirim, dan waktu kirim); (d) Status pemutaran musik sementara (lagu aktif, antrean, mode loop, dan volume) yang di-cache singkat untuk dashboard dan halaman player publik."
            },
            {
                heading: "2. Data yang TIDAK Kami Simpan",
                body: "Glitchtrap tidak menyimpan riwayat lengkap seluruh pesan chat di server Anda. Untuk daftar ban server, dashboard moderasi mengambil data langsung secara real-time dari Discord tanpa menyalinnya ke database kami. Untuk pengumuman, isi teks dan gambar juga diambil langsung dari Discord hanya saat dilihat."
            },
            {
                heading: "3. Tujuan Penggunaan Data",
                body: "Data yang dikumpulkan hanya digunakan untuk menjalankan, menampilkan, dan mengamankan fitur yang Anda aktifkan—seperti autentikasi login dashboard, perhitungan progres leveling, penerapan aturan moderasi, pengiriman notifikasi/pengumuman, dan sinkronisasi status musik."
            },
            {
                heading: "4. Cookie & Sesi Login",
                body: "Dashboard web hanya menggunakan cookie esensial untuk sesi autentikasi login dan preferensi tampilan (seperti pilihan bahasa EN/ID melalui cookie NEXT_LOCALE). Kami tidak menggunakan cookie iklan pihak ketiga."
            },
            {
                heading: "5. Berbagi Data & Layanan Pihak Ketiga",
                body: "Kami tidak menjual, menyewakan, atau memperdagangkan data pribadi pengguna. Pertukaran data hanya dilakukan dengan infrastruktur dan API pihak ketiga yang diperlukan agar Layanan berjalan (seperti Discord API, serta metadata channel publik YouTube atau Twitch saat fitur notifikasi diaktifkan)."
            },
            {
                heading: "6. Penyimpanan & Keamanan Data",
                body: "Kami menerapkan langkah pengamanan teknis yang wajar—termasuk kontrol akses dashboard, pengelolaan sesi, dan pemisahan konfigurasi sensitif. Data cache sementara (seperti state musik) kedaluwarsa secara otomatis, dan pointer pengumuman yang pesannya sudah dihapus manual di Discord dibersihkan otomatis saat riwayat diperiksa."
            },
            {
                heading: "7. Hak Anda (Akses & Penghapusan Data)",
                body: "Sejalan dengan prinsip privasi internasional (seperti GDPR dan CCPA), Anda berhak meminta akses, perbaikan, atau penghapusan data yang terkait dengan akun Discord atau server Anda. Admin server juga dapat menghapus warning, notification feed, maupun riwayat pengumuman secara langsung melalui dashboard."
            },
            {
                heading: "8. Privasi Anak",
                body: "Glitchtrap tidak ditujukan untuk pengguna di bawah batas usia minimum yang ditetapkan oleh Terms of Service Discord. Jika Anda menemukan data pengguna di bawah umur yang tersimpan tanpa izin, silakan hubungi kami agar dapat segera dihapus."
            },
            {
                heading: "9. Pembaruan Kebijakan & Kontak",
                body: "Privacy Protocol ini dapat diperbarui sewaktu-waktu seiring perkembangan fitur. Untuk pertanyaan privasi atau permintaan penghapusan data, silakan hubungi tim Glitchtrap melalui server support Discord resmi kami."
            }
        ],
        supportLabel: "Hubungi / Minta Hapus Data"
    }
};

export default function PrivacyComponent({ user, initialLang }: PrivacyProps) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const t = content[lang];

    const onLanguageChange = (selectedLang: "en" | "id") => {
        setLang(selectedLang);
        document.cookie = `NEXT_LOCALE=${selectedLang}; path=/; max-age=31536000; SameSite=Lax`;
    };

    return (
        <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-purple-500 selection:text-black">
            <Navbar user={user} currentLang={lang} changeLang={onLanguageChange} />

            <main className="pt-28 pb-16 px-4 max-w-3xl mx-auto space-y-8 font-mono">
                <header className="space-y-3 border-b border-neutral-900 pb-6">
                    <div className="inline-flex items-center gap-2 px-3 py-1 text-[10px] text-green-400 bg-green-950/30 border border-green-500/30 rounded-full">
                        <BsShieldLock className="w-3 h-3" /> {t.eyebrow}
                    </div>
                    <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">{t.title}</h1>
                    <p className="text-[11px] text-gray-500">{t.updated}</p>
                    <p className="text-sm text-gray-300 font-sans leading-relaxed pt-2">{t.intro}</p>
                </header>

                <div className="space-y-6 font-sans">
                    {t.sections.map((section) => (
                        <section key={section.heading} className="space-y-2 p-5 bg-neutral-900/25 border border-neutral-900 rounded-xl">
                            <h2 className="text-sm font-bold text-white font-mono">{section.heading}</h2>
                            <p className="text-xs md:text-sm text-gray-400 leading-relaxed">{section.body}</p>
                        </section>
                    ))}
                </div>

                <div className="pt-2 flex justify-center">
                    <a
                        href="https://discord.gg/xZ2uXY66aq"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-neutral-900 border border-neutral-800 hover:border-green-500/50 text-xs text-gray-200 transition-colors"
                    >
                        <BsDiscord className="w-4 h-4 text-green-400" /> {t.supportLabel}
                    </a>
                </div>
            </main>

            <Footer currentLang={lang} />
        </div>
    );
}
