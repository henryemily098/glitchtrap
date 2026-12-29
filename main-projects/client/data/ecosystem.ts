import LolbitLogo from "@/assets/ecosystems/d63ea1eef44cd1a339dfe99ad0c7b1dc.png";

export interface BotNetworkItem {
  id: string;
  name: string;
  tagline: { en: string; id: string }; // Mendukung 2 bahasa
  description: { en: string; id: string }; // Mendukung 2 bahasa
  avatarUrl: string;
  inviteUrl: string;
  dashboardUrl?: string;
  status: "ONLINE" | "MAINTENANCE" | "DEVELOPMENT";
  capabilities: string[];
}

export const botNetworkData: BotNetworkItem[] = [
    {
        id: "761452917893890049",
        name: "Lolbit",
        tagline: {
            en: "Mascot of The Party",
            id: "Maskot Pesta"
        },
        description: {
            en: "A music bot that can accompany your time in voice channels, whether alone or with a group.",
            id: "Bot musik yang dapat menemani waktu-mu di dalam voice channel baik ketika sendirian maupun beramai-ramai.",
        },
        avatarUrl: LolbitLogo.src,
        inviteUrl: "https://discord.com/oauth2/authorize?client_id=761452917893890049&permissions=1799490402381248&integration_type=0&scope=bot+applications.commands",
        status: "ONLINE",
        capabilities: ["Music"]
    }
];