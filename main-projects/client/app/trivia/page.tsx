import { redirect } from "next/navigation";

/**
 * FNaF Trivia kini spesifik per-server (/minigames/[serverId]/fnaf-trivia)
 * agar admin server bisa memblokir akses ketika minigame di-disable.
 */
export default function LegacyTriviaRedirect() {
    redirect("/");
}
