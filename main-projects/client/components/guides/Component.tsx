"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
    BsBook,
    BsSearch,
    BsMusicNoteBeamed,
    BsShieldShaded,
    BsBarChartLine,
    BsController,
    BsSliders,
    BsGlobe,
    BsDiscord,
    BsTerminal
} from "react-icons/bs";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

interface GuidesProps {
    user: any;
    initialLang: "en" | "id";
}

type CategoryKey = "all" | "music" | "moderation" | "leveling" | "minigames";

interface CommandItem {
    name: string;
    aliases?: string;
    category: Exclude<CategoryKey, "all">;
    desc: { en: string; id: string };
}

const COMMANDS: CommandItem[] = [
    // Music
    { name: "play", category: "music", desc: { en: "Play a song or add it to the queue from search query or URL.", id: "Putar lagu atau tambahkan ke antrean dari kata kunci atau URL." } },
    { name: "pause", category: "music", desc: { en: "Pause the currently playing track.", id: "Menjeda lagu yang sedang diputar." } },
    { name: "resume", category: "music", desc: { en: "Resume playback of the paused track.", id: "Melanjutkan kembali lagu yang dijeda." } },
    { name: "skip", category: "music", desc: { en: "Skip the current track and play the next one.", id: "Melewati lagu saat ini dan memutar lagu berikutnya." } },
    { name: "skip-to", category: "music", desc: { en: "Jump directly to a specific position in the queue.", id: "Melompat langsung ke posisi lagu tertentu di antrean." } },
    { name: "stop", category: "music", desc: { en: "Stop playback and clear the queue.", id: "Menghentikan musik dan mengosongkan antrean." } },
    { name: "nowplaying", aliases: "np", category: "music", desc: { en: "Show a card image of the current track, next song, queue count, and a link to the public player.", id: "Menampilkan kartu gambar lagu saat ini, lagu berikutnya, jumlah antrean, dan tombol ke halaman player publik." } },
    { name: "queue", category: "music", desc: { en: "Display the list of upcoming tracks in the queue.", id: "Menampilkan daftar lagu berikutnya di dalam antrean." } },
    { name: "loop", category: "music", desc: { en: "Set loop mode to off, track, or queue (synced with dashboard).", id: "Atur mode loop ke off, track, atau queue (sinkron dengan dashboard)." } },
    { name: "volume", category: "music", desc: { en: "Adjust playback volume.", id: "Mengatur volume pemutaran musik." } },
    { name: "shuffle", category: "music", desc: { en: "Shuffle all upcoming tracks in the queue.", id: "Mengacak urutan lagu yang ada di antrean." } },
    { name: "remove", category: "music", desc: { en: "Remove a specific track from the queue.", id: "Menghapus lagu tertentu dari antrean." } },

    // Moderation
    { name: "warn", category: "moderation", desc: { en: "Issue a warning to a member and record it in the server database.", id: "Memberikan warning kepada member dan menyimpannya di database server." } },
    { name: "unwarn", category: "moderation", desc: { en: "Remove an existing warning from a member.", id: "Menghapus warning yang dimiliki oleh member." } },
    { name: "listwarnings", category: "moderation", desc: { en: "View all active warnings for a member.", id: "Melihat daftar warning aktif milik seorang member." } },
    { name: "timeout", category: "moderation", desc: { en: "Temporarily mute/timeout a member in the server.", id: "Memberikan timeout sementara kepada member." } },
    { name: "untimeout", category: "moderation", desc: { en: "Remove an active timeout from a member.", id: "Mencabut timeout dari seorang member." } },
    { name: "kick", category: "moderation", desc: { en: "Kick a member from the server.", id: "Mengeluarkan (kick) member dari server." } },
    { name: "ban", category: "moderation", desc: { en: "Ban a member from the server.", id: "Memblokir (ban) member dari server." } },
    { name: "unban", category: "moderation", desc: { en: "Lift an existing ban by user ID.", id: "Mencabut ban berdasarkan user ID." } },
    { name: "purge", category: "moderation", desc: { en: "Bulk delete recent messages in a channel.", id: "Menghapus banyak pesan terbaru sekaligus di dalam channel." } },

    // Leveling
    { name: "rank", category: "leveling", desc: { en: "Display a member's current level, XP progress, and server rank.", id: "Menampilkan level, progres XP, dan peringkat seorang member." } },
    { name: "leaderboard", category: "leveling", desc: { en: "Show the top 10 members and link to the public leaderboard page.", id: "Menampilkan 10 peringkat teratas beserta tautan ke halaman leaderboard publik." } },
    { name: "level-add", category: "leveling", desc: { en: "Add XP or levels to a member (admin).", id: "Menambahkan XP atau level ke member (admin)." } },
    { name: "level-set", category: "leveling", desc: { en: "Set a member's XP or level directly (admin).", id: "Mengatur XP atau level member secara langsung (admin)." } },
    { name: "level-reset", category: "leveling", desc: { en: "Reset leveling progress for a member (admin).", id: "Mereset progres leveling milik member (admin)." } },
    { name: "level-rewards-add", category: "leveling", desc: { en: "Assign a role reward to be granted at a target level (admin).", id: "Menambahkan hadiah role untuk level tertentu (admin)." } },
    { name: "level-rewards-remove", category: "leveling", desc: { en: "Remove a configured level role reward (admin).", id: "Menghapus hadiah role dari level tertentu (admin)." } },
    { name: "level-rewards-list", category: "leveling", desc: { en: "List all configured level role rewards in the server.", id: "Melihat semua daftar hadiah role berdasarkan level di server." } },

    // Minigames
    { name: "minigames", category: "minigames", desc: { en: "Browse available minigames in this server.", id: "Melihat daftar minigame yang tersedia di server ini." } },
    { name: "minigame-play", category: "minigames", desc: { en: "Launch or play a specific minigame.", id: "Membuka atau memainkan minigame tertentu." } },
    { name: "minigame-info", category: "minigames", desc: { en: "View details and rules for a minigame.", id: "Melihat informasi dan aturan sebuah minigame." } },
    { name: "minigame-random", category: "minigames", desc: { en: "Pick a random minigame to play.", id: "Memilih minigame secara acak untuk dimainkan." } },
    { name: "minigame-announce", category: "minigames", desc: { en: "Post a minigame announcement message to a channel.", id: "Mengirim pengumuman minigame ke sebuah channel." } }
];

const content = {
    en: {
        eyebrow: "SYSTEM_DOCUMENTATION",
        title: "Glitchtrap Documentation",
        subtitle: "Everything you need to set up, configure, and operate Glitchtrap across Discord and the web dashboard.",
        quickStartTitle: "Quick Start",
        steps: [
            { num: "01", title: "Invite Glitchtrap", desc: "Add the bot to your Discord server with the recommended permissions so moderation, music, and announcements work smoothly." },
            { num: "02", title: "Open the Dashboard", desc: "Sign in with Discord, pick your server, and toggle modules such as Moderation, Leveling, Music, Starboard, or Notifications." },
            { num: "03", title: "Use Commands & Public Pages", desc: "Run slash or prefix commands in Discord and share public links like your server leaderboard or live music player." }
        ],
        modulesTitle: "Dashboard Modules",
        modules: [
            { name: "Core Configuration", desc: "Set command prefix, bot nickname, language (EN/ID), moderator roles, and module toggles." },
            { name: "Moderation & Records", desc: "Configure auto-moderation, badword filters, punishment rules, and inspect or remove warnings & Discord bans with pagination and search." },
            { name: "Welcome & Goodbye", desc: "Customize greeting/farewell messages, cards, and automatic member roles." },
            { name: "Leveling System", desc: "Manage XP rates, ignored channels, and automatic role rewards by level." },
            { name: "Starboard", desc: "Highlight popular messages once they reach a reaction threshold." },
            { name: "Notification Feeds", desc: "Connect YouTube or Twitch channels to send automated live alerts to Discord." },
            { name: "Announcements", desc: "Send plain-text announcements with optional mentions and up to 2 images, plus auto-synced message history." },
            { name: "Music Entity", desc: "Control playback, volume, queue, and loop mode (off / queue / track) synced two-way with Discord commands." }
        ],
        publicTitle: "Public Pages",
        publicItems: [
            { path: "/leaderboard/<serverId>", desc: "Public server XP leaderboard accessible to anyone, even non-members." },
            { path: "/player/<serverId>", desc: "Read-only live music player & queue view synced directly from the active bot player." }
        ],
        commandsTitle: "Command Reference",
        searchPlaceholder: "Search command or description...",
        noResults: "No commands match your search.",
        categories: {
            all: "All",
            music: "Music",
            moderation: "Moderation",
            leveling: "Leveling",
            minigames: "Minigames"
        },
        needHelp: "Still need help? Join our official Discord support server.",
        joinSupport: "Join Support Server",
        inviteBot: "Invite Bot"
    },
    id: {
        eyebrow: "DOKUMENTASI_SISTEM",
        title: "Dokumentasi Glitchtrap",
        subtitle: "Panduan lengkap untuk menyiapkan, mengatur, dan menggunakan bot Glitchtrap baik di Discord maupun melalui dashboard web.",
        quickStartTitle: "Mulai Cepat",
        steps: [
            { num: "01", title: "Undang Glitchtrap", desc: "Tambahkan bot ke server Discord kamu dengan izin yang direkomendasikan agar moderasi, musik, dan pengumuman berjalan lancar." },
            { num: "02", title: "Buka Dashboard", desc: "Login dengan Discord, pilih server kamu, lalu aktifkan/atur modul seperti Moderasi, Leveling, Musik, Starboard, atau Notifikasi." },
            { num: "03", title: "Gunakan Command & Halaman Publik", desc: "Jalankan slash/prefix command di Discord dan bagikan tautan publik seperti leaderboard server atau live player musik." }
        ],
        modulesTitle: "Modul Dashboard",
        modules: [
            { name: "Konfigurasi Inti", desc: "Atur prefix command, nickname bot, bahasa (EN/ID), moderator roles, dan toggle aktif/nonaktif tiap modul." },
            { name: "Moderasi & Riwayat", desc: "Atur auto-moderasi, filter kata kasar, aturan hukuman, serta kelola daftar warning & ban Discord lengkap dengan pencarian dan pagination." },
            { name: "Welcome & Goodbye", desc: "Atur pesan sambutan/perpisahan, kartu visual, dan auto-role otomatis untuk member baru." },
            { name: "Sistem Level", desc: "Atur perolehan XP, channel yang dikecualikan, dan hadiah role otomatis per level." },
            { name: "Starboard", desc: "Sorot pesan populer secara otomatis saat mencapai jumlah reaksi tertentu." },
            { name: "Notifikasi Feed", desc: "Hubungkan channel YouTube atau Twitch untuk mengirim pengumuman live otomatis ke Discord." },
            { name: "Pengumuman", desc: "Kirim pengumuman plain text dengan opsi mention dan maks 2 gambar, lengkap dengan riwayat yang tersinkron dengan Discord." },
            { name: "Entitas Musik", desc: "Kontrol playback, volume, antrean, dan mode loop (off / queue / track) secara real-time dan sinkron dengan command Discord." }
        ],
        publicTitle: "Halaman Publik",
        publicItems: [
            { path: "/leaderboard/<serverId>", desc: "Papan peringkat XP server publik yang dapat dilihat siapa saja, termasuk non-member." },
            { path: "/player/<serverId>", desc: "Tampilan live music player & antrean bersifat read-only yang sinkron langsung dengan player bot." }
        ],
        commandsTitle: "Daftar Command",
        searchPlaceholder: "Cari nama command atau fungsi...",
        noResults: "Tidak ada command yang cocok dengan pencarian.",
        categories: {
            all: "Semua",
            music: "Musik",
            moderation: "Moderasi",
            leveling: "Leveling",
            minigames: "Minigames"
        },
        needHelp: "Masih butuh bantuan? Gabung ke server support Discord resmi kami.",
        joinSupport: "Gabung Support Server",
        inviteBot: "Undang Bot"
    }
};

export default function GuidesComponent({ user, initialLang }: GuidesProps) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const [category, setCategory] = useState<CategoryKey>("all");
    const [search, setSearch] = useState("");
    const t = content[lang];

    const onLanguageChange = (selectedLang: "en" | "id") => {
        setLang(selectedLang);
        document.cookie = `NEXT_LOCALE=${selectedLang}; path=/; max-age=31536000; SameSite=Lax`;
    };

    const filteredCommands = useMemo(() => {
        const q = search.trim().toLowerCase();
        return COMMANDS.filter((cmd) => {
            if (category !== "all" && cmd.category !== category) return false;
            if (!q) return true;
            return (
                cmd.name.toLowerCase().includes(q) ||
                (cmd.aliases && cmd.aliases.toLowerCase().includes(q)) ||
                cmd.desc[lang].toLowerCase().includes(q)
            );
        });
    }, [category, search, lang]);

    const categoryBadge = (cat: CommandItem["category"]) => {
        switch (cat) {
            case "music":
                return "bg-red-950/30 border-red-900/40 text-red-400";
            case "moderation":
                return "bg-amber-950/30 border-amber-900/40 text-amber-400";
            case "leveling":
                return "bg-purple-950/30 border-purple-900/40 text-purple-300";
            case "minigames":
                return "bg-emerald-950/30 border-emerald-900/40 text-emerald-400";
        }
    };

    return (
        <div className="bg-[#0c0a0f] text-gray-100 min-h-screen font-sans selection:bg-purple-500 selection:text-black">
            <Navbar user={user} currentLang={lang} changeLang={onLanguageChange} />

            <main className="pt-28 pb-16 px-4 max-w-5xl mx-auto space-y-12 font-mono">
                {/* HERO */}
                <section className="text-center space-y-4 max-w-2xl mx-auto">
                    <div className="inline-flex items-center gap-2 px-3 py-1 text-[10px] text-purple-400 bg-purple-950/40 border border-purple-500/30 rounded-full">
                        <BsBook className="w-3 h-3" /> {t.eyebrow}
                    </div>
                    <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white">
                        {t.title}
                    </h1>
                    <p className="text-sm text-gray-400 font-sans leading-relaxed">
                        {t.subtitle}
                    </p>
                </section>

                {/* QUICK START */}
                <section className="space-y-4">
                    <h2 className="text-sm font-bold text-white tracking-wider flex items-center gap-2">
                        <BsTerminal className="w-4 h-4 text-green-400" /> {t.quickStartTitle}
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {t.steps.map((s) => (
                            <div key={s.num} className="p-5 bg-neutral-900/30 border border-neutral-900 rounded-xl space-y-2">
                                <span className="text-xs font-bold text-purple-400">{s.num}</span>
                                <h3 className="text-sm font-bold text-white font-sans">{s.title}</h3>
                                <p className="text-xs text-gray-400 font-sans leading-relaxed">{s.desc}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* DASHBOARD MODULES */}
                <section className="space-y-4">
                    <h2 className="text-sm font-bold text-white tracking-wider flex items-center gap-2">
                        <BsSliders className="w-4 h-4 text-purple-400" /> {t.modulesTitle}
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {t.modules.map((m) => (
                            <div key={m.name} className="p-4 bg-neutral-900/25 border border-neutral-900 rounded-xl space-y-1.5">
                                <h3 className="text-xs font-bold text-white">{m.name}</h3>
                                <p className="text-xs text-gray-400 font-sans leading-relaxed">{m.desc}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* PUBLIC PAGES */}
                <section className="space-y-4">
                    <h2 className="text-sm font-bold text-white tracking-wider flex items-center gap-2">
                        <BsGlobe className="w-4 h-4 text-emerald-400" /> {t.publicTitle}
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {t.publicItems.map((p) => (
                            <div key={p.path} className="p-4 bg-neutral-900/25 border border-neutral-900 rounded-xl space-y-1.5">
                                <code className="text-xs text-emerald-400 bg-emerald-950/30 border border-emerald-900/40 px-2 py-0.5 rounded">
                                    {p.path}
                                </code>
                                <p className="text-xs text-gray-400 font-sans leading-relaxed pt-1">{p.desc}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* COMMAND REFERENCE */}
                <section className="space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <h2 className="text-sm font-bold text-white tracking-wider flex items-center gap-2">
                            <BsMusicNoteBeamed className="w-4 h-4 text-red-400" /> {t.commandsTitle}
                        </h2>
                        <div className="relative w-full md:w-72">
                            <BsSearch className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={t.searchPlaceholder}
                                className="w-full pl-9 pr-3 py-2 bg-neutral-950 border border-neutral-800 rounded-lg text-xs font-sans text-gray-200 focus:outline-none focus:border-purple-500/60"
                            />
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {(
                            [
                                { key: "all", icon: BsTerminal },
                                { key: "music", icon: BsMusicNoteBeamed },
                                { key: "moderation", icon: BsShieldShaded },
                                { key: "leveling", icon: BsBarChartLine },
                                { key: "minigames", icon: BsController }
                            ] as { key: CategoryKey; icon: any }[]
                        ).map(({ key, icon: Icon }) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setCategory(key)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] transition-colors cursor-pointer ${
                                    category === key
                                        ? "bg-purple-600/15 border-purple-500/40 text-purple-300 font-bold"
                                        : "bg-neutral-900 border-neutral-800 text-gray-400 hover:text-white"
                                }`}
                            >
                                <Icon className="w-3 h-3" /> {t.categories[key]}
                            </button>
                        ))}
                    </div>

                    <div className="p-4 bg-neutral-900/30 border border-neutral-900 rounded-xl">
                        {filteredCommands.length === 0 ? (
                            <div className="py-10 text-center text-xs text-gray-500 font-sans">{t.noResults}</div>
                        ) : (
                            <div className="divide-y divide-neutral-900/70">
                                {filteredCommands.map((cmd) => (
                                    <div key={cmd.name} className="py-3 flex flex-col sm:flex-row sm:items-center gap-2 justify-between">
                                        <div className="space-y-1 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <code className="text-xs font-bold text-white">/{cmd.name}</code>
                                                {cmd.aliases && (
                                                    <span className="text-[10px] text-gray-500 font-sans">
                                                        (alias: {cmd.aliases})
                                                    </span>
                                                )}
                                                <span className={`text-[9px] px-2 py-0.5 rounded-full border uppercase ${categoryBadge(cmd.category)}`}>
                                                    {t.categories[cmd.category]}
                                                </span>
                                            </div>
                                            <p className="text-xs text-gray-400 font-sans leading-relaxed">{cmd.desc[lang]}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                {/* SUPPORT CTA */}
                <section className="p-6 bg-neutral-900/30 border border-neutral-900 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
                    <p className="text-xs text-gray-300 font-sans">{t.needHelp}</p>
                    <div className="flex items-center gap-2.5 shrink-0">
                        <Link
                            href="/invite"
                            className="px-4 py-2 rounded-lg border border-neutral-700 bg-neutral-950 hover:border-purple-500/50 text-xs text-gray-200 transition-colors"
                        >
                            {t.inviteBot}
                        </Link>
                        <a
                            href="https://discord.gg/xZ2uXY66aq"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white transition-colors"
                        >
                            <BsDiscord className="w-3.5 h-3.5" /> {t.joinSupport}
                        </a>
                    </div>
                </section>
            </main>

            <Footer currentLang={lang} />
        </div>
    );
}
