import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { api, getSessionToken } from "@/lib/api";
import TriviaHub from "@/components/trivia/TriviaHub";
import {
    fetchTriviaStatsAction,
    fetchMySubmissionsAction,
    listPublicRoomsAction,
    getHostedRoomAction
} from "./actions";

export const metadata: Metadata = {
    title: "FNaF Trivia - Glitchtrap",
    description: "Singleplayer & Multiplayer FNaF Trivia rooms per Discord server."
};

export default async function ServerFnafTriviaPage({
    params
}: {
    params: Promise<{ id: string }>;
}) {
    const { id: guildId } = await params;
    const cookieStore = await cookies();
    const initialLang = (cookieStore.get("NEXT_LOCALE")?.value as "en" | "id") || "id";

    // Strict per-server guard: if minigames module OR fnaf-trivia is disabled for this server, block access!
    let blockedReason: "module_disabled" | "game_disabled" | null = null;
    try {
        const status = await api.getPublicMinigames(guildId);
        const disabledGames: string[] = status?.disabledGames || [];
        const minigamesEnabled = typeof status?.minigamesEnabled === "boolean" ? status.minigamesEnabled : true;
        if (!minigamesEnabled) blockedReason = "module_disabled";
        else if (disabledGames.includes("fnaf-trivia")) blockedReason = "game_disabled";
    } catch {
        // fail-open only if status endpoint unreachable
    }

    if (blockedReason) {
        const isId = initialLang === "id";
        return (
            <div className="min-h-screen bg-[#0c0a0f] text-gray-200 flex items-center justify-center p-6">
                <div className="max-w-md w-full bg-[#0f0c14] border border-red-500/40 rounded-2xl p-8 text-center space-y-4">
                    <span className="inline-block px-3 py-1 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-mono font-bold">
                        ACCESS BLOCKED
                    </span>
                    <h1 className="text-xl font-bold text-white font-mono">
                        {isId ? "FNaF Trivia Dinonaktifkan" : "FNaF Trivia Disabled"}
                    </h1>
                    <p className="text-sm text-gray-400">
                        {blockedReason === "module_disabled"
                            ? (isId ? "Modul Minigames sedang dimatikan oleh admin di server ini." : "The Minigames module is currently disabled by an admin in this server.")
                            : (isId ? "Minigame FNaF Trivia sedang dimatikan oleh admin di server ini." : "FNaF Trivia is currently disabled by an admin in this server.")}
                    </p>
                    <Link href="/" className="inline-block px-5 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-mono font-bold">
                        {isId ? "Kembali ke Beranda" : "Return Home"}
                    </Link>
                </div>
            </div>
        );
    }

    const token = await getSessionToken();
    let user = null;
    if (token) {
        try {
            user = await api.getUser(token);
        } catch {
            user = null;
        }
    }

    const [stats, publicRooms, hostedRoom, mySubmissions] = await Promise.all([
        fetchTriviaStatsAction(),
        listPublicRoomsAction(guildId),
        user ? getHostedRoomAction(user.id, initialLang) : Promise.resolve(null),
        user ? fetchMySubmissionsAction() : Promise.resolve([])
    ]);

    return (
        <TriviaHub
            guildId={guildId}
            user={user}
            initialLang={initialLang}
            initialStats={stats}
            initialPublicRooms={publicRooms}
            initialHostedRoom={hostedRoom}
            initialMySubmissions={mySubmissions}
        />
    );
}
