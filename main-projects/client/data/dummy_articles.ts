export interface LocalizedText {
    en: string;
    id?: string;
}

export interface CommentItem {
    id: string;
    userName: string;
    userAvatar: string;
    content: string;
    createdAt: string;
}

// Struktur Blok Artikel Modular
export type BlockType = "heading" | "paragraph" | "image";

export interface ArticleBlock {
    id: string;
    type: BlockType;
    valueEn: string;
    valueId?: string;
    imageSourceType?: "url" | "upload"; // Pembeda apakah gambar dari link atau upload file
}

export interface Article {
    id: string; // Menggunakan format UUID[cite: 4]
    title: LocalizedText;
    summary: LocalizedText;
    contentBlocks: ArticleBlock[]; // Menggantikan string HTML mentah dengan array blok modular
    category: "announcement" | "update" | "event" | "guide";
    author: {
        name: string;
        avatar: string;
        role: string;
    };
    publishedAt: string;
    readTime: LocalizedText;
    bannerImage: string;
    versionBadge?: string;
    featured?: boolean;
    tags: string[];
    comments: CommentItem[]; // Komentar spesifik per artikel[cite: 5]
}

export const DUMMY_ARTICLES: Article[] = [
    {
        id: "a3b8e712-4c90-48f1-9d23-88220f121a01",
        title: {
            en: "Hotfix v2.1.0: Discord Gateway Latency & Sharding Fixes"
        },
        summary: {
            en: "Emergency hotfix to address connection drops during high server load and voice state synchronization delays."
        },
        contentBlocks: [
            {
                id: "b-101",
                type: "heading",
                valueEn: "Emergency Hotfix Deployed"
            },
            {
                id: "b-102",
                type: "paragraph",
                valueEn: "We've deployed a patch across all shards to resolve latency issues related to recent Discord API changes."
            }
        ],
        category: "update",
        author: {
            name: "GlitchTrap Dev",
            avatar: "https://api.dicebear.com/7.x/bottts/svg?seed=GlitchTrap",
            role: "Core Developer"
        },
        publishedAt: "12 Aug 2026",
        readTime: { en: "1 min read" },
        bannerImage: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=800&q=80",
        versionBadge: "v2.1.0",
        featured: true,
        tags: ["Hotfix", "Patch", "Gateway"],
        comments: [
            {
                id: "com-101",
                userName: "ShardWatcher",
                userAvatar: "https://api.dicebear.com/7.x/bottts/svg?seed=Shard",
                content: "Finally! The gateway latency drop is extremely noticeable on our heavy traffic shard.",
                createdAt: "12 Aug 2026"
            }
        ]
    },
    {
        id: "c9d1f8e2-04a5-4217-b892-3310023e8f44",
        title: {
            en: "GlitchTrap V2.0 Patch Notes: Cyber-Dashboard & Auto Mod Engine",
            id: "GlitchTrap V2.0 Patch Notes: Cyber-Dashboard & Auto Mod Engine"
        },
        summary: {
            en: "Major update featuring a complete redesign of the dashboard UI, custom welcome/goodbye systems, and an AI-driven auto-moderation engine.",
            id: "Pembaruan besar-besaran meliputi perombakan total UI dashboard, sistem welcome/goodbye yang lebih kustom, dan mesin otomasi moderasi berbasis AI."
        },
        contentBlocks: [
            {
                id: "b-201",
                type: "heading",
                valueEn: "Main Feature: Dashboard UI Overhaul V2.0",
                valueId: "Utama: Perombakan UI Dashboard V2.0"
            },
            {
                id: "b-202",
                type: "paragraph",
                valueEn: "We are thrilled to announce the launch of GlitchTrap V2.0! The entire web interface has been redesigned using a cyberpunk neon dark theme.",
                valueId: "Kami sangat senang mengumumkan peluncuran GlitchTrap V2.0! Seluruh antarmuka web telah dirancang ulang menggunakan tema cyberpunk neon dark mode."
            }
        ],
        category: "update",
        author: {
            name: "GlitchTrap Team",
            avatar: "https://api.dicebear.com/7.x/bottts/svg?seed=GlitchTrap",
            role: "Core Developer"
        },
        publishedAt: "10 Aug 2026",
        readTime: { en: "3 min read", id: "3 mnt baca" },
        bannerImage: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80",
        versionBadge: "v2.0.0",
        tags: ["Patch Notes", "Dashboard", "v2.0"],
        comments: [
            {
                id: "com-201",
                userName: "CyberDeveloper",
                userAvatar: "https://api.dicebear.com/7.x/bottts/svg?seed=CyberDev",
                content: "This v2.0 update is absolute insanity! The auto-mod AI feature alone has saved so much hassle in my server.",
                createdAt: "10 Aug 2026"
            }
        ]
    },
    {
        id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
        title: {
            en: "Routine Server Maintenance & Database Optimization Schedule",
            id: "Jadwal Pemeliharaan Server Rutin & Optimalisasi Database"
        },
        summary: {
            en: "Notice regarding brief routine maintenance to increase Discord Bot server infrastructure capacity.",
            id: "Pemberitahuan mengenai jadwal maintenance singkat untuk peningkatan kapasitas infrastruktur server Discord Bot."
        },
        contentBlocks: [
            {
                id: "b-301",
                type: "heading",
                valueEn: "Routine Maintenance Notice",
                valueId: "Informasi Pemeliharaan Rutin"
            },
            {
                id: "b-302",
                type: "paragraph",
                valueEn: "Hello Community! We will be performing scheduled system maintenance this Friday to improve network stability.",
                valueId: "Halo Komunitas! Kami akan melakukan maintenance sistem terjadwal pada hari Jumat minggu ini untuk meningkatkan stabilitas jaringan."
            }
        ],
        category: "announcement",
        author: {
            name: "System Admin",
            avatar: "https://api.dicebear.com/7.x/bottts/svg?seed=Admin",
            role: "DevOps"
        },
        publishedAt: "08 Aug 2026",
        readTime: { en: "1 min read", id: "1 mnt baca" },
        bannerImage: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=800&q=80",
        tags: ["Maintenance", "System", "Info"],
        comments: []
    }
];