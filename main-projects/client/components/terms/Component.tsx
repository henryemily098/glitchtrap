"use client";

import { useState } from "react";
import { BsFileEarmarkText, BsDiscord } from "react-icons/bs";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

interface TermsProps {
    user: any;
    initialLang: "en" | "id";
}

const content = {
    en: {
        eyebrow: "LEGAL_PROTOCOL",
        title: "Terms of Service",
        updated: "Last updated: December 29, 2026",
        intro: "By inviting, accessing, or using the Glitchtrap Discord bot, web dashboard, or related public pages (collectively, the \"Service\"), you agree to be bound by these Terms of Service. If you do not agree, please discontinue use and remove the bot from your server.",
        sections: [
            {
                heading: "1. Eligibility & Discord Compliance",
                body: "You must meet the minimum age required by Discord's Terms of Service in your jurisdiction (generally 13 years or older, or higher where required by local law) and comply with Discord's Terms of Service and Community Guidelines at all times while using Glitchtrap."
            },
            {
                heading: "2. Acceptable Use",
                body: "You agree not to misuse the Service. Prohibited actions include: attempting to exploit, reverse engineer, disrupt, or overload Glitchtrap's infrastructure; using automation to abuse commands or API rate limits; transmitting illegal, harassing, fraudulent, or malicious content; or circumventing server permissions and access controls."
            },
            {
                heading: "3. Server Administrator Responsibility",
                body: "Server owners and administrators granted dashboard access are solely responsible for how they configure and operate Glitchtrap within their servers—including moderation actions, automated rules, role assignments, announcements, and @everyone/@here/role mentions. Glitchtrap is not responsible for disputes or damages caused by misconfigured permissions or actions taken by a server's own staff."
            },
            {
                heading: "4. Third-Party Services & Media",
                body: "Certain features (such as music playback and YouTube/Twitch notification feeds) rely on third-party platforms. Glitchtrap does not host or claim ownership of third-party audio, video, or external content. Availability of those integrations may change or stop without prior notice depending on third-party policies and technical limits."
            },
            {
                heading: "5. Intellectual Property",
                body: "All original software, dashboard interfaces, designs, and documentation provided as part of the Service remain the property of their respective creators. Users retain responsibility and rights over the content they submit through commands or the dashboard (such as custom welcome messages or announcements)."
            },
            {
                heading: "6. Service Availability & Changes",
                body: "The Service is provided on an \"as is\" and \"as available\" basis without warranties of uninterrupted uptime or error-free operation. We may update, modify, suspend, or discontinue features at any time for maintenance, security, or operational reasons."
            },
            {
                heading: "7. Subscriptions & Paid Features",
                body: "If optional paid plans or premium features are offered in the future, applicable pricing, billing cycles, renewal terms, and refund policies will be clearly presented prior to purchase in accordance with applicable digital consumer protection standards."
            },
            {
                heading: "8. Limitation of Liability",
                body: "To the maximum extent permitted by applicable law, Glitchtrap and its maintainers shall not be liable for any indirect, incidental, special, consequential, or punitive damages, including loss of data, server disruption, or loss of access resulting from your use of or inability to use the Service."
            },
            {
                heading: "9. Suspension & Termination",
                body: "We reserve the right to restrict or terminate access to the Service for any user or server that violates these Terms, abuses platform resources, or poses a security risk. You may stop using the Service at any time by kicking the bot from your server and signing out of the dashboard."
            },
            {
                heading: "10. Updates to These Terms & Contact",
                body: "We may revise these Terms periodically. Continued use of Glitchtrap after updates take effect constitutes acceptance of the revised Terms. For questions, reports, or requests regarding these Terms, please reach out through our official support server."
            }
        ],
        supportLabel: "Contact via Support Server"
    },
    id: {
        eyebrow: "PROTOKOL_HUKUM",
        title: "Syarat & Ketentuan (Terms of Service)",
        updated: "Terakhir diperbarui: 29 Desember 2026",
        intro: "Dengan mengundang, mengakses, atau menggunakan bot Discord Glitchtrap, dashboard web, atau halaman publik terkait (secara bersama disebut \"Layanan\"), Anda menyetujui Syarat & Ketentuan ini. Jika Anda tidak setuju, mohon hentikan penggunaan dan keluarkan bot dari server Anda.",
        sections: [
            {
                heading: "1. Kelayakan & Kepatuhan terhadap Discord",
                body: "Anda wajib memenuhi batas usia minimum sesuai Terms of Service Discord di wilayah hukum Anda (umumnya minimal 13 tahun, atau lebih tinggi sesuai hukum setempat) serta mematuhi Terms of Service dan Community Guidelines Discord selama menggunakan Glitchtrap."
            },
            {
                heading: "2. Penggunaan yang Diperbolehkan",
                body: "Anda dilarang menyalahgunakan Layanan, termasuk: mengeksploitasi celah keamanan, melakukan reverse engineering, mengganggu atau membebani infrastruktur Glitchtrap; menggunakan automasi untuk menyalahgunakan command atau rate limit; menyebarkan konten ilegal, pelecehan, penipuan, atau berbahaya; serta mengakali kontrol akses server."
            },
            {
                heading: "3. Tanggung Jawab Administrator Server",
                body: "Pemilik dan admin server yang memiliki akses dashboard bertanggung jawab penuh atas konfigurasi dan tindakan yang dilakukan melalui Glitchtrap di server mereka—termasuk tindakan moderasi, aturan otomatis, pemberian role, pengumuman, serta mention @everyone/@here/role. Glitchtrap tidak bertanggung jawab atas kerugian akibat kesalahan pengaturan izin atau tindakan staf server itu sendiri."
            },
            {
                heading: "4. Layanan & Konten Pihak Ketiga",
                body: "Beberapa fitur (seperti pemutaran musik dan feed notifikasi YouTube/Twitch) bergantung pada platform pihak ketiga. Glitchtrap tidak menghosting atau mengklaim kepemilikan atas audio, video, atau konten eksternal tersebut. Ketersediaan integrasi dapat berubah sewaktu-waktu mengikuti kebijakan dan batasan teknis pihak ketiga."
            },
            {
                heading: "5. Hak Kekayaan Intelektual",
                body: "Seluruh perangkat lunak asli, antarmuka dashboard, desain, dan dokumentasi Layanan tetap menjadi milik pembuatnya. Pengguna tetap bertanggung jawab penuh atas konten yang mereka kirimkan melalui command atau dashboard (seperti pesan sambutan atau pengumuman)."
            },
            {
                heading: "6. Ketersediaan & Perubahan Layanan",
                body: "Layanan disediakan \"sebagaimana adanya\" (as is) dan \"sebagaimana tersedia\" (as available) tanpa jaminan bebas gangguan atau bebas kesalahan. Kami dapat memperbarui, mengubah, menunda, atau menghentikan fitur sewaktu-waktu untuk pemeliharaan, keamanan, atau kebutuhan operasional."
            },
            {
                heading: "7. Langganan & Fitur Berbayar",
                body: "Apabila di kemudian hari tersedia paket berbayar atau fitur premium opsional, harga, siklus penagihan, ketentuan perpanjangan, dan kebijakan pengembalian dana akan dijelaskan secara transparan sebelum pembelian sesuai standar perlindungan konsumen digital yang berlaku."
            },
            {
                heading: "8. Batasan Tanggung Jawab",
                body: "Sejauh diizinkan oleh hukum yang berlaku, Glitchtrap dan pengelolanya tidak bertanggung jawab atas kerugian tidak langsung, insidental, khusus, atau konsekuensial, termasuk kehilangan data, gangguan server, atau hilangnya akses akibat penggunaan maupun ketidakmampuan menggunakan Layanan."
            },
            {
                heading: "9. Penangguhan & Penghentian Akses",
                body: "Kami berhak membatasi atau menghentikan akses Layanan bagi pengguna atau server yang melanggar Ketentuan ini, menyalahgunakan sumber daya sistem, atau menimbulkan risiko keamanan. Anda dapat berhenti menggunakan Layanan kapan saja dengan mengeluarkan bot dari server dan logout dari dashboard."
            },
            {
                heading: "10. Perubahan Ketentuan & Kontak",
                body: "Kami dapat memperbarui Ketentuan ini secara berkala. Penggunaan Glitchtrap secara berkelanjutan setelah perubahan berlaku dianggap sebagai persetujuan Anda terhadap versi terbaru. Untuk pertanyaan, laporan, atau permintaan terkait Ketentuan ini, silakan hubungi kami melalui server support resmi."
            }
        ],
        supportLabel: "Hubungi via Support Server"
    }
};

export default function TermsComponent({ user, initialLang }: TermsProps) {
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
                    <div className="inline-flex items-center gap-2 px-3 py-1 text-[10px] text-purple-400 bg-purple-950/40 border border-purple-500/30 rounded-full">
                        <BsFileEarmarkText className="w-3 h-3" /> {t.eyebrow}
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
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-neutral-900 border border-neutral-800 hover:border-purple-500/50 text-xs text-gray-200 transition-colors"
                    >
                        <BsDiscord className="w-4 h-4 text-purple-400" /> {t.supportLabel}
                    </a>
                </div>
            </main>

            <Footer currentLang={lang} />
        </div>
    );
}
