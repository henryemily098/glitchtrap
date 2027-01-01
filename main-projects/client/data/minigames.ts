import iconCircusBaby from "@/assets/minigames/question-is-babys-eye-color-in-her-minigame-plot-relevant-v0-zw2rfmg7l0gy.png";
import bannerCircusBaby from "@/assets/minigames/3053959839_preview_20231019114033_1.jpg";

import iconRockScissorsPaper from "@/assets/minigames/fnaf-rps-icon.jpg";
import bannerRockScissorsPaper from "@/assets/minigames/fnaf-rps-banner.jpg";

import iconFnafTrivia from "@/assets/minigames/fnaf-trivia-icon.jpg";
import bannerFnafTrivia from "@/assets/minigames/fnaf-trivia-banner.jpg";

export interface DiscordGameGuide {
    commands: string[];
    en: string[];
    id: string[];
}

export interface MinigameCatalogItem {
    id: string;
    name: string;
    type: "web" | "discord";
    platforms?: ("web" | "discord")[];
    description: string;
    icon: string;
    banner: string;
    enabled: boolean;
    discordGuide?: DiscordGameGuide;
}

export const minigameList: MinigameCatalogItem[] = [
    {
        id: "circus-baby-arcade",
        name: "FNaF SL: Circus Baby Minigame",
        type: "web" as const,
        description: "Guide Circus Baby to distribute cupcakes to the children and collect the ice cream before the shift matrix collapse.",
        icon: iconCircusBaby.src,
        banner: bannerCircusBaby.src,
        enabled: true
    },
    {
        id: "rock-paper-scissors",
        name: "Rock-Scissors-Paper",
        type: "discord" as const,
        description: "Play rock-paper-scissors with your friends on Discord.",
        icon: iconRockScissorsPaper.src,
        banner: bannerRockScissorsPaper.src,
        enabled: true,
        discordGuide: {
            commands: ["/minigame-play rock-paper-scissors", "/minigame-random"],
            en: [
                "Run /minigame-play rock-paper-scissors in any allowed server text channel.",
                "The bot will send an interactive embed with Rock, Paper, and Scissors buttons.",
                "Click your choice button to lock in your move and see who wins!"
            ],
            id: [
                "Jalankan perintah /minigame-play rock-paper-scissors di channel teks server yang diizinkan.",
                "Bot akan mengirim embed interaktif berisi tombol Batu, Gunting, dan Kertas.",
                "Klik tombol pilihanmu untuk mengunci langkah dan lihat hasilnya!"
            ]
        }
    },
    {
        id: "fnaf-trivia",
        name: "FNaF Trivia",
        type: "discord" as const,
        platforms: ["web", "discord"],
        description: "Multi-platform Five Nights at Freddy's trivia on Discord & Web with configurable timers, multiplayer rooms (max 10), and community submissions.",
        icon: iconFnafTrivia.src,
        banner: bannerFnafTrivia.src,
        enabled: true,
        discordGuide: {
            commands: ["/trivia", "/trivia-room create", "/trivia-room join", "/trivia-room random", "/trivia-submit"],
            en: [
                "Use /trivia to play solo directly inside Discord — optionally pick category, difficulty, amount, and time_per_question (10–60s or Unlimited).",
                "Answer by clicking buttons A, B, C, or D before the timer runs out. You have 3 battery lives per solo session.",
                "Use /trivia-room create (Private / Public Local / Public Global, max 10 players) or /trivia-room random to play multiplayer. Each user can only host 1 active room globally.",
                "Use /trivia-submit to contribute new FNaF questions to the admin review queue."
            ],
            id: [
                "Gunakan /trivia untuk main solo langsung di Discord — bisa pilih category, difficulty, amount, dan time_per_question (10–60 detik atau Tanpa Batas).",
                "Jawab dengan menekan tombol A, B, C, atau D sebelum waktu habis. Kamu memiliki 3 baterai nyawa per sesi solo.",
                "Gunakan /trivia-room create (Private / Publik Lokal / Publik Global, maks 10 pemain) atau /trivia-room random untuk multiplayer. 1 user maksimal hanya bisa host 1 room aktif secara global.",
                "Gunakan /trivia-submit untuk mengajukan soal FNaF baru ke antrian review admin."
            ]
        }
    }
];
