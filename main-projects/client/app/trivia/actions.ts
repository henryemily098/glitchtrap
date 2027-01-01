"use server";

import { getSessionToken } from "@/lib/api";

const normalizedDomain = (process.env.API_DOMAIN ?? "").replace(/\/+$/, "");
const normalizedPath = process.env.API_PATH
    ? (process.env.API_PATH.startsWith("/") ? process.env.API_PATH : `/${process.env.API_PATH}`)
    : "/api/v1";
const BASE_URL = `${normalizedDomain}${normalizedPath}`;

export interface TriviaQuestionPublic {
    id: number;
    category: string;
    topic: string;
    difficulty: string;
    question: string;
    options: string[];
    source: string;
    submittedByName: string;
}

export interface TriviaAnswerResult {
    correct: boolean;
    answerIndex: number;
    explanation: string;
    pointsEarned: number;
    currentStreak: number;
    bestStreak: number;
    totalPoints: number;
}

export interface TriviaLeaderboardRow {
    rank: number;
    userId: string;
    username: string;
    avatar: string | null;
    correctCount: number;
    totalAnswered: number;
    accuracy: number;
    currentStreak: number;
    bestStreak: number;
    points: number;
}

export interface TriviaSubmission {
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
    submittedByName: string | null;
    createdAt: string;
}

export async function fetchTriviaQuestionsAction(category: string, difficulty: string, amount: number, lang: "en" | "id") {
    try {
        const params = new URLSearchParams({
            category,
            difficulty,
            amount: String(amount),
            lang
        });
        const res = await fetch(`${BASE_URL}/public/trivia/questions?${params.toString()}`, { cache: "no-store" });
        if (!res.ok) return { success: false, questions: [] as TriviaQuestionPublic[] };
        const data = await res.json();
        return { success: true, questions: (data?.questions ?? []) as TriviaQuestionPublic[] };
    } catch {
        return { success: false, questions: [] as TriviaQuestionPublic[] };
    }
}

export async function submitTriviaAnswerAction(payload: {
    questionId: number;
    selectedIndex: number;
    userId?: string;
    username?: string;
    avatar?: string;
    lang: "en" | "id";
}) {
    try {
        const res = await fetch(`${BASE_URL}/public/trivia/answer`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            cache: "no-store"
        });
        if (!res.ok) return { success: false, data: null as TriviaAnswerResult | null };
        const data = (await res.json()) as TriviaAnswerResult;
        return { success: true, data };
    } catch {
        return { success: false, data: null as TriviaAnswerResult | null };
    }
}

export async function fetchTriviaLeaderboardAction() {
    try {
        const res = await fetch(`${BASE_URL}/public/trivia/leaderboard`, { cache: "no-store" });
        if (!res.ok) return { success: false, leaderboard: [] as TriviaLeaderboardRow[] };
        const data = await res.json();
        return { success: true, leaderboard: (data?.leaderboard ?? []) as TriviaLeaderboardRow[] };
    } catch {
        return { success: false, leaderboard: [] as TriviaLeaderboardRow[] };
    }
}

export async function fetchTriviaStatsAction() {
    try {
        const res = await fetch(`${BASE_URL}/public/trivia/stats`, { cache: "no-store" });
        if (!res.ok) return null;
        return await res.json();
    } catch {
        return null;
    }
}

export async function submitCommunityQuestionAction(payload: {
    category: string;
    topic: string;
    difficulty: string;
    questionEn: string;
    questionId?: string;
    optionsEn: string[];
    optionsId?: string[];
    answerIndex: number;
    explanationEn?: string;
    explanationId?: string;
    submittedByName?: string;
}) {
    const token = await getSessionToken();
    if (!token) {
        return { success: false, error: "AUTH_REQUIRED" };
    }
    try {
        const res = await fetch(`${BASE_URL}/trivia/submit`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(payload),
            cache: "no-store"
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
            return {
                success: false,
                status: res.status,
                error: data?.message || `Request failed (${res.status})`
            };
        }
        return { success: true, submission: data as TriviaSubmission };
    } catch {
        return { success: false, error: "Network error" };
    }
}

export async function fetchMySubmissionsAction() {
    const token = await getSessionToken();
    if (!token) return [] as TriviaSubmission[];
    try {
        const res = await fetch(`${BASE_URL}/trivia/mine`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store"
        });
        if (!res.ok) return [] as TriviaSubmission[];
        const data = await res.json();
        return (data?.submissions ?? []) as TriviaSubmission[];
    } catch {
        return [] as TriviaSubmission[];
    }
}
