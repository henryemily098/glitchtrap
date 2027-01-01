import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { api, getSessionToken } from "@/lib/api";
import { minigameList } from "@/data/minigames";
import ServerMinigamesHub from "@/components/minigames/[id]/ServerMinigamesHub";

export const metadata: Metadata = {
    title: "Server Minigames - Glitchtrap",
    description: "Browse available minigames and Discord gameplay guides for this server."
};

export default async function ServerMinigamesMenuPage({
    params
}: {
    params: Promise<{ id: string }>;
}) {
    const { id: guildId } = await params;
    const cookieStore = await cookies();
    const initialLang = (cookieStore.get("NEXT_LOCALE")?.value as "en" | "id") || "id";
    const isId = initialLang === "id";
    const token = await getSessionToken();

    // Step 1: Must be logged in with Discord
    let user = null;
    if (token) {
        try {
            user = await api.getUser(token);
        } catch {
            user = null;
        }
    }

    if (!user || !token) {
        return (
            <div className="min-h-screen bg-[#0c0a0f] text-gray-200 flex items-center justify-center p-6">
                <div className="max-w-md w-full bg-[#0f0c14] border border-amber-500/40 rounded-2xl p-8 text-center space-y-4">
                    <span className="inline-block px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-mono font-bold">
                        AUTH REQUIRED
                    </span>
                    <h1 className="text-xl font-bold text-white font-mono">
                        {isId ? "Login Discord Diperlukan" : "Discord Login Required"}
                    </h1>
                    <p className="text-sm text-gray-400">
                        {isId
                            ? "Halaman minigames ini khusus untuk anggota server. Silakan login Discord untuk verifikasi keanggotaan."
                            : "This minigames hub is restricted to server members. Please sign in with Discord to verify your membership."}
                    </p>
                    <Link href="/auth" className="inline-block px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-mono font-bold">
                        {isId ? "Login dengan Discord" : "Sign in with Discord"}
                    </Link>
                </div>
            </div>
        );
    }

    // Verification 1: Is the logged-in user a member of this Discord server?
    let matchedGuild: { id: string; name?: string } | undefined;
    try {
        const userGuilds = await api.getUserGuilds(token);
        matchedGuild = Array.isArray(userGuilds)
            ? userGuilds.find((g) => String(g.id) === String(guildId))
            : undefined;
    } catch {
        matchedGuild = undefined;
    }

    if (!matchedGuild) {
        return (
            <div className="min-h-screen bg-[#0c0a0f] text-gray-200 flex items-center justify-center p-6">
                <div className="max-w-md w-full bg-[#0f0c14] border border-red-500/40 rounded-2xl p-8 text-center space-y-4">
                    <span className="inline-block px-3 py-1 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-mono font-bold">
                        403 // NOT A MEMBER
                    </span>
                    <h1 className="text-xl font-bold text-white font-mono">
                        {isId ? "Akses Ditolak" : "Access Denied"}
                    </h1>
                    <p className="text-sm text-gray-400">
                        {isId
                            ? "Akun Discord kamu bukan anggota dari server ini, jadi kamu tidak bisa mengakses menu minigames server tersebut."
                            : "Your Discord account is not a member of this server, so you cannot access its minigames hub."}
                    </p>
                    <Link href="/" className="inline-block px-5 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-mono font-bold">
                        {isId ? "Kembali ke Beranda" : "Return Home"}
                    </Link>
                </div>
            </div>
        );
    }

    // Verification 2: Is the minigames module enabled for this server?
    let minigamesEnabled = true;
    let disabledGames: string[] = [];
    try {
        const status = await api.getPublicMinigames(guildId);
        if (typeof status?.minigamesEnabled === "boolean") {
            minigamesEnabled = status.minigamesEnabled;
        }
        disabledGames = Array.isArray(status?.disabledGames) ? status.disabledGames : [];
    } catch {
        // fail-open only if status endpoint is unreachable
    }

    if (!minigamesEnabled) {
        return (
            <div className="min-h-screen bg-[#0c0a0f] text-gray-200 flex items-center justify-center p-6">
                <div className="max-w-md w-full bg-[#0f0c14] border border-red-500/40 rounded-2xl p-8 text-center space-y-4">
                    <span className="inline-block px-3 py-1 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-mono font-bold">
                        MODULE DISABLED
                    </span>
                    <h1 className="text-xl font-bold text-white font-mono">
                        {isId ? "Minigames Dinonaktifkan" : "Minigames Disabled"}
                    </h1>
                    <p className="text-sm text-gray-400">
                        {isId
                            ? `Modul Minigames sedang dimatikan oleh admin di server ${matchedGuild.name || guildId}.`
                            : `The Minigames module is currently disabled by an admin in ${matchedGuild.name || guildId}.`}
                    </p>
                    <Link href="/" className="inline-block px-5 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-mono font-bold">
                        {isId ? "Kembali ke Beranda" : "Return Home"}
                    </Link>
                </div>
            </div>
        );
    }

    const games = minigameList
        .filter((g) => g.enabled)
        .map((g) => ({
            ...g,
            serverEnabled: !disabledGames.includes(g.id)
        }));

    return (
        <ServerMinigamesHub
            guildId={guildId}
            guildName={matchedGuild.name || guildId}
            user={user}
            initialLang={initialLang}
            games={games}
        />
    );
}
