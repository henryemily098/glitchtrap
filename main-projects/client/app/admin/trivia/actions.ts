"use server";

import { getSessionToken } from "@/lib/api";

const normalizedDomain = (process.env.API_DOMAIN ?? "").replace(/\/+$/, "");
const normalizedPath = process.env.API_PATH
    ? (process.env.API_PATH.startsWith("/") ? process.env.API_PATH : `/${process.env.API_PATH}`)
    : "/api/v1";
const BASE_URL = `${normalizedDomain}${normalizedPath}`;

export interface AdminTriviaQuestion {
    id: number;
    category: string;
    topic: string;
    difficulty: string;
    questionEn: string;
    questionId: string | null;
    optionsEn: string[];
    optionsId: string[] | null;
    answerIndex: number;
    explanationEn: string | null;
    explanationId: string | null;
    status: "PENDING" | "APPROVED" | "REJECTED";
    source: string;
    submittedById: string | null;
    submittedByName: string | null;
    reviewedByName: string | null;
    timesPlayed: number;
    timesCorrect: number;
    createdAt: string;
}

export interface AdminTriviaStats {
    approvedCount: number;
    pendingCount: number;
    rejectedCount: number;
    totalPlayers: number;
}

export async function fetchAdminTriviaAction(status?: string) {
    const token = await getSessionToken();
    if (!token) return { success: false, questions: [] as AdminTriviaQuestion[], stats: null as AdminTriviaStats | null };
    try {
        const qs = status && status !== "ALL" ? `?status=${encodeURIComponent(status)}` : "";
        const res = await fetch(`${BASE_URL}/admin/trivia${qs}`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store"
        });
        if (!res.ok) return { success: false, questions: [] as AdminTriviaQuestion[], stats: null as AdminTriviaStats | null };
        const data = await res.json();
        return {
            success: true,
            questions: (data?.questions ?? []) as AdminTriviaQuestion[],
            stats: (data?.stats ?? null) as AdminTriviaStats | null
        };
    } catch {
        return { success: false, questions: [] as AdminTriviaQuestion[], stats: null as AdminTriviaStats | null };
    }
}

export async function createAdminTriviaAction(payload: Record<string, unknown>) {
    const token = await getSessionToken();
    if (!token) return { success: false, message: "Unauthorized" };
    try {
        const res = await fetch(`${BASE_URL}/admin/trivia`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(payload),
            cache: "no-store"
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) return { success: false, message: data?.message || "Failed to create question" };
        return { success: true, question: data as AdminTriviaQuestion };
    } catch {
        return { success: false, message: "Network error" };
    }
}

export async function updateAdminTriviaAction(id: number, payload: Record<string, unknown>) {
    const token = await getSessionToken();
    if (!token) return { success: false, message: "Unauthorized" };
    try {
        const res = await fetch(`${BASE_URL}/admin/trivia/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(payload),
            cache: "no-store"
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) return { success: false, message: data?.message || "Failed to update question" };
        return { success: true, question: data as AdminTriviaQuestion };
    } catch {
        return { success: false, message: "Network error" };
    }
}

export async function approveAdminTriviaAction(id: number, reviewedByName?: string) {
    const token = await getSessionToken();
    if (!token) return { success: false, message: "Unauthorized" };
    try {
        const res = await fetch(`${BASE_URL}/admin/trivia/${id}/approve`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ reviewedByName }),
            cache: "no-store"
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) return { success: false, message: data?.message || "Failed to approve" };
        return { success: true, question: data as AdminTriviaQuestion };
    } catch {
        return { success: false, message: "Network error" };
    }
}

export async function rejectAdminTriviaAction(id: number, reviewedByName?: string) {
    const token = await getSessionToken();
    if (!token) return { success: false, message: "Unauthorized" };
    try {
        const res = await fetch(`${BASE_URL}/admin/trivia/${id}/reject`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ reviewedByName }),
            cache: "no-store"
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) return { success: false, message: data?.message || "Failed to reject" };
        return { success: true, question: data as AdminTriviaQuestion };
    } catch {
        return { success: false, message: "Network error" };
    }
}

export async function deleteAdminTriviaAction(id: number) {
    const token = await getSessionToken();
    if (!token) return { success: false, message: "Unauthorized" };
    try {
        const res = await fetch(`${BASE_URL}/admin/trivia/${id}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store"
        });
        if (!res.ok) return { success: false, message: "Failed to delete" };
        return { success: true };
    } catch {
        return { success: false, message: "Network error" };
    }
}
