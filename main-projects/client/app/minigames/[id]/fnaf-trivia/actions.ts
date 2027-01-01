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
    source?: string;
    submittedByName: string;
}

export interface TriviaAnswerResult {
    correct: boolean;
    timedOut?: boolean;
    answerIndex: number;
    explanation: string;
    basePoints?: number;
    pointsEarned?: number;
    room?: TriviaRoomState;
}

export interface TriviaRoomPlayer {
    rank: number;
    userId: string;
    username: string;
    avatar: string | null;
    guildId: string | null;
    score: number;
    correctCount: number;
    answeredCount: number;
    currentStreak: number;
    bestStreak: number;
    hasAnsweredCurrent: boolean;
    isHost: boolean;
}

export interface TriviaRoomState {
    code: string;
    guildId: string;
    hostUserId: string;
    hostUsername: string;
    visibility: "PRIVATE" | "PUBLIC_LOCAL" | "PUBLIC_GLOBAL";
    status: "WAITING" | "ACTIVE" | "FINISHED" | "CLOSED";
    maxPlayers: number;
    timePerQuestion: number;
    remainingSeconds: number;
    category: string;
    difficulty: string;
    totalQuestions: number;
    currentQuestionIndex: number;
    currentQuestion: TriviaQuestionPublic | null;
    players: TriviaRoomPlayer[];
    expiresAt: string;
    finishedAt: string | null;
}

export interface TriviaPublicRoomSummary {
    code: string;
    guildId: string;
    hostUsername: string;
    visibility: "PUBLIC_LOCAL" | "PUBLIC_GLOBAL";
    category: string;
    difficulty: string;
    timePerQuestion: number;
    questionCount: number;
    playerCount: number;
    maxPlayers: number;
    sameGuild: boolean;
}

export interface TriviaSubmission {
    id: number;
    category: string;
    topic: string;
    difficulty: string;
    questionEn: string;
    questionId: string | null;
    status: "PENDING" | "APPROVED" | "REJECTED";
    createdAt: string;
}

export async function fetchTriviaQuestionsAction(category: string, difficulty: string, amount: number, lang: "en" | "id") {
    try {
        const params = new URLSearchParams({ category, difficulty, amount: String(amount), lang });
        const res = await fetch(`${BASE_URL}/public/trivia/questions?${params.toString()}`, { cache: "no-store" });
        if (!res.ok) return { success: false, questions: [] as TriviaQuestionPublic[] };
        const data = await res.json();
        return { success: true, questions: (data?.questions ?? []) as TriviaQuestionPublic[] };
    } catch {
        return { success: false, questions: [] as TriviaQuestionPublic[] };
    }
}

export async function submitSingleplayerAnswerAction(payload: { questionId: number; selectedIndex: number; lang: "en" | "id" }) {
    try {
        const res = await fetch(`${BASE_URL}/public/trivia/answer`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            cache: "no-store"
        });
        if (!res.ok) return { success: false, data: null as TriviaAnswerResult | null };
        return { success: true, data: (await res.json()) as TriviaAnswerResult };
    } catch {
        return { success: false, data: null as TriviaAnswerResult | null };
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

// ---- Multiplayer Rooms ----

export async function listPublicRoomsAction(guildId: string) {
    try {
        const res = await fetch(`${BASE_URL}/public/trivia/rooms/public?guildId=${encodeURIComponent(guildId)}`, { cache: "no-store" });
        if (!res.ok) return [] as TriviaPublicRoomSummary[];
        const data = await res.json();
        return (data?.rooms ?? []) as TriviaPublicRoomSummary[];
    } catch {
        return [] as TriviaPublicRoomSummary[];
    }
}

export async function getHostedRoomAction(userId: string, lang: "en" | "id") {
    try {
        const res = await fetch(`${BASE_URL}/public/trivia/rooms/hosted?userId=${encodeURIComponent(userId)}&lang=${lang}`, { cache: "no-store" });
        if (!res.ok) return null;
        const data = await res.json();
        return data?.room?.code ? (data.room as TriviaRoomState) : null;
    } catch {
        return null;
    }
}

export async function createRoomAction(payload: {
    hostUserId: string;
    hostUsername: string;
    hostAvatar?: string;
    guildId: string;
    visibility: "PRIVATE" | "PUBLIC_LOCAL" | "PUBLIC_GLOBAL";
    maxPlayers: number;
    timePerQuestion: number;
    category: string;
    difficulty: string;
    amount: number;
    lang: "en" | "id";
}) {
    try {
        const res = await fetch(`${BASE_URL}/public/trivia/rooms`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            cache: "no-store"
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
            return {
                success: false,
                conflict: res.status === 409,
                existingCode: data?.existingCode as string | undefined,
                existingGuildId: data?.existingGuildId as string | undefined,
                error: data?.message || `Failed (${res.status})`
            };
        }
        return { success: true, room: data as TriviaRoomState };
    } catch {
        return { success: false, error: "Network error" };
    }
}

export async function joinRandomRoomAction(payload: {
    userId: string;
    username: string;
    avatar?: string;
    guildId: string;
    lang: "en" | "id";
}) {
    try {
        const res = await fetch(`${BASE_URL}/public/trivia/rooms/random`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            cache: "no-store"
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) return { success: false, error: data?.message || "No public rooms available." };
        return { success: true, room: data as TriviaRoomState };
    } catch {
        return { success: false, error: "Network error" };
    }
}

export async function joinRoomByCodeAction(code: string, payload: {
    userId: string;
    username: string;
    avatar?: string;
    guildId: string;
    lang: "en" | "id";
}) {
    try {
        const res = await fetch(`${BASE_URL}/public/trivia/rooms/${encodeURIComponent(code.trim().toUpperCase())}/join`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            cache: "no-store"
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) return { success: false, error: data?.message || "Failed to join room." };
        return { success: true, room: data as TriviaRoomState };
    } catch {
        return { success: false, error: "Network error" };
    }
}

export async function getRoomStateAction(code: string, lang: "en" | "id") {
    try {
        const res = await fetch(`${BASE_URL}/public/trivia/rooms/${encodeURIComponent(code.trim().toUpperCase())}?lang=${lang}`, { cache: "no-store" });
        if (!res.ok) return null;
        return (await res.json()) as TriviaRoomState;
    } catch {
        return null;
    }
}

export async function startRoomAction(code: string, userId: string, lang: "en" | "id") {
    try {
        const res = await fetch(`${BASE_URL}/public/trivia/rooms/${encodeURIComponent(code)}/start`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId, lang }),
            cache: "no-store"
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) return { success: false, error: data?.message || "Failed to start room." };
        return { success: true, room: data as TriviaRoomState };
    } catch {
        return { success: false, error: "Network error" };
    }
}

export async function submitRoomAnswerAction(code: string, userId: string, selectedIndex: number, lang: "en" | "id") {
    try {
        const res = await fetch(`${BASE_URL}/public/trivia/rooms/${encodeURIComponent(code)}/answer`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId, selectedIndex, lang }),
            cache: "no-store"
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) return { success: false, error: data?.message || "Failed to submit answer." };
        return { success: true, data: data as TriviaAnswerResult };
    } catch {
        return { success: false, error: "Network error" };
    }
}

export async function nextRoomQuestionAction(code: string, userId: string, lang: "en" | "id") {
    try {
        const res = await fetch(`${BASE_URL}/public/trivia/rooms/${encodeURIComponent(code)}/next`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId, lang }),
            cache: "no-store"
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) return { success: false, error: data?.message || "Failed to advance question." };
        return { success: true, room: data as TriviaRoomState };
    } catch {
        return { success: false, error: "Network error" };
    }
}

export async function leaveRoomAction(code: string, userId: string) {
    try {
        const res = await fetch(`${BASE_URL}/public/trivia/rooms/${encodeURIComponent(code)}/leave`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId }),
            cache: "no-store"
        });
        return res.ok;
    } catch {
        return false;
    }
}

// ---- Community Question Submissions ----

export async function submitCommunityQuestionAction(payload: {
    category: string;
    topic: string;
    difficulty: string;
    questionEn: string;
    questionId?: string;
    optionsEn: string[];
    answerIndex: number;
    explanationEn?: string;
    explanationId?: string;
    submittedByName?: string;
}) {
    const token = await getSessionToken();
    if (!token) return { success: false, error: "AUTH_REQUIRED" };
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
        if (!res.ok) return { success: false, error: data?.message || `Failed (${res.status})` };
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
