"use client";

import { BsCopy } from "react-icons/bs";

interface ConfigData {
    guild: any,
    prefix: string;
    moderator_roles: string[];
    language: string;
    moderation_enabled: boolean;
    music_enabled: boolean;
    leveling_enabled: boolean;
    minigames_enabled: boolean;
    notifications_enabled: boolean; // Tambahan field Notifikasi
}

interface ConfigClientProps {
    serverId: string;
    initialData: ConfigData;
    lang: "en" | "id";
}

const content = {
    en: {
        title: "// SERVER INFO",
        members: "Members",
        categories: "Categories",
        textChannels: "Text Channels",
        voiceChannels: "Voice Channels",
        roles: "Roles",
        copyBtn: "Copy Server ID",
        alertSuccess: "Server ID copied to clipboard!"
    },
    id: {
        title: "// INFORMASI SERVER",
        members: "Anggota",
        categories: "Kategori",
        textChannels: "Saluran Teks",
        voiceChannels: "Saluran Suara",
        roles: "Peran / Role",
        copyBtn: "Salin ID Server",
        alertSuccess: "ID Server berhasil disalin ke papan klip!"
    }
};

export default function ServerInfo({ serverId, initialData, lang }: ConfigClientProps) {
    const t = content[lang];
    const copyServerId = () => {
        navigator.clipboard.writeText(serverId);
        alert("Server ID copied to clipboard!");
    };

    const membersCount = initialData.guild.info.approximate_member_count;
    const voiceChannelsCount = initialData.guild.channels.filter((channel:any) => channel.type === 2 || channel.type === 13).length;
    const textChannelsCount = initialData.guild.channels.filter((channel:any) => channel.type === 0 || channel.type === 5 || (channel.type >= 14 && channel.type <= 16)).length;
    const categoriesCount = initialData.guild.channels.filter((channel:any) => channel.type === 4).length;
    const rolesCount = initialData.guild.info.roles.length;

    return (
        <div className="p-6 bg-neutral-900/30 border border-neutral-900 rounded-xl space-y-6">
            <h3 className="text-sm font-bold tracking-wider text-white uppercase text-purple-400">
                {t.title}
            </h3>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-y-4 gap-x-8 text-neutral-400">
                <div>
                    <span className="block text-[11px] text-gray-500 mb-0.5">{t.members}:</span>
                    <strong className="text-sm text-white font-sans">{membersCount}</strong>
                </div>
                <div>
                    <span className="block text-[11px] text-gray-500 mb-0.5">{t.categories}:</span>
                    <strong className="text-sm text-white font-sans">{categoriesCount}</strong>
                </div>
                <div>
                    <span className="block text-[11px] text-gray-500 mb-0.5">{t.textChannels}:</span>
                    <strong className="text-sm text-white font-sans">{textChannelsCount}</strong>
                </div>
                <div>
                    <span className="block text-[11px] text-gray-500 mb-0.5">{t.voiceChannels}:</span>
                    <strong className="text-sm text-white font-sans">{voiceChannelsCount}</strong>
                </div>
                <div>
                    <span className="block text-[11px] text-gray-500 mb-0.5">{t.roles}:</span>
                    <strong className="text-sm text-white font-sans">{rolesCount}</strong>
                </div>
            </div>

            <div className="flex gap-6 pt-2 border-t border-neutral-900/60 text-[11px]">
                <button onClick={copyServerId} className="flex items-center gap-1.5 text-red-400 hover:text-red-300 transition-colors cursor-pointer">
                    <BsCopy className="w-3.5 h-3.5" /> {t.copyBtn}
                </button>
            </div>
        </div>
    );
}