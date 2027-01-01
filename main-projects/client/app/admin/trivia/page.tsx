import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api, getSessionToken } from "@/lib/api";
import AdminTriviaComponent from "@/components/admin/trivia/Component";
import { fetchAdminTriviaAction } from "./actions";

export const metadata: Metadata = {
    title: "Trivia Review - Admin Glitchtrap",
    description: "Review, approve, edit, and manage community FNaF Trivia questions."
};

export default async function AdminTriviaPage() {
    const cookieStore = await cookies();
    const initialLang = (cookieStore.get("NEXT_LOCALE")?.value as "en" | "id") || "id";
    const token = await getSessionToken();

    let user = null;
    if (token) {
        try {
            user = await api.getUser(token);
        } catch {
            user = null;
        }
    }
    if (!user) {
        redirect("/auth");
    }

    const isOwner = user.id === "452264675099541505";
    const hasAdminAccess = isOwner || !!user.role;

    const initialData = hasAdminAccess
        ? await fetchAdminTriviaAction("ALL")
        : { success: false, questions: [], stats: null };

    return (
        <AdminTriviaComponent
            user={user}
            initialLang={initialLang}
            initialQuestions={initialData.questions}
            initialStats={initialData.stats}
        />
    );
}
