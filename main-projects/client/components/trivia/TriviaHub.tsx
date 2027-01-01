"use client";

import { useState, useEffect, useTransition, useCallback, useRef } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import TriviaCelebration from "./TriviaCelebration";
import { MarionetteMusicBox, playCelebrationFanfare } from "@/utils/triviaAudio";
import {
    fetchTriviaQuestionsAction,
    submitSingleplayerAnswerAction,
    submitCommunityQuestionAction,
    fetchMySubmissionsAction,
    listPublicRoomsAction,
    getHostedRoomAction,
    createRoomAction,
    joinRandomRoomAction,
    joinRoomByCodeAction,
    getRoomStateAction,
    startRoomAction,
    submitRoomAnswerAction,
    nextRoomQuestionAction,
    leaveRoomAction,
    TriviaQuestionPublic,
    TriviaAnswerResult,
    TriviaRoomState,
    TriviaPublicRoomSummary,
    TriviaSubmission
} from "@/app/minigames/[id]/fnaf-trivia/actions";
import {
    BsController,
    BsPeopleFill,
    BsPlusCircle,
    BsBatteryFull,
    BsBatteryHalf,
    BsCheckCircleFill,
    BsXCircleFill,
    BsFire,
    BsArrowRight,
    BsArrowRepeat,
    BsShieldLock,
    BsClockHistory,
    BsClock,
    BsGlobe2,
    BsLock,
    BsHouseDoor,
    BsTrophy,
    BsPlayFill,
    BsDoorOpen,
    BsShuffle,
    BsVolumeUpFill,
    BsVolumeMuteFill
} from "react-icons/bs";

const CATEGORIES = [
    { value: "all", en: "All FNaF", id: "Semua FNaF" },
    { value: "fnaf1", en: "FNaF 1", id: "FNaF 1" },
    { value: "fnaf2", en: "FNaF 2", id: "FNaF 2" },
    { value: "fnaf3", en: "FNaF 3", id: "FNaF 3" },
    { value: "fnaf4", en: "FNaF 4", id: "FNaF 4" },
    { value: "sl", en: "Sister Location", id: "Sister Location" },
    { value: "ffps", en: "FFPS", id: "FFPS" },
    { value: "ucn", en: "UCN", id: "UCN" },
    { value: "hw", en: "Help Wanted", id: "Help Wanted" },
    { value: "sb", en: "Security Breach", id: "Security Breach" },
    { value: "quote", en: "Voice Lines", id: "Dialog & Kutipan" },
    { value: "books", en: "Books & Novels", id: "Buku & Novel" },
    { value: "movie", en: "FNaF Movie", id: "Film FNaF" },
    { value: "general", en: "General Lore", id: "Lore Umum" }
];

const DIFFICULTIES = [
    { value: "all", en: "All", id: "Semua", pts: "" },
    { value: "easy", en: "Easy", id: "Mudah", pts: "+10" },
    { value: "medium", en: "Medium", id: "Sedang", pts: "+20" },
    { value: "hard", en: "Hard", id: "Sulit", pts: "+35" }
];

const TIME_OPTIONS = [0, 10, 15, 20, 30, 45, 60];
const TOPICS = ["lore", "character", "gameplay", "easter_egg", "quote", "timeline", "other"];
const LABELS = ["A", "B", "C", "D"];

interface TriviaHubProps {
    guildId: string;
    user: { id: string; username: string; avatar?: string } | null;
    initialLang: "en" | "id";
    initialStats: { approvedCount?: number } | null;
    initialPublicRooms: TriviaPublicRoomSummary[];
    initialHostedRoom: TriviaRoomState | null;
    initialMySubmissions: TriviaSubmission[];
}

export default function TriviaHub({
    guildId,
    user,
    initialLang,
    initialStats,
    initialPublicRooms,
    initialHostedRoom,
    initialMySubmissions
}: TriviaHubProps) {
    const [lang, setLang] = useState<"en" | "id">(initialLang);
    const isId = lang === "id";
    const [tab, setTab] = useState<"single" | "multi" | "submit">("single");
    const [isPending, startTransition] = useTransition();

    // ---- Shared Singleplayer Settings ----
    const [category, setCategory] = useState("all");
    const [difficulty, setDifficulty] = useState("all");
    const [amount, setAmount] = useState(5);
    const [timePerQ, setTimePerQ] = useState(20);

    // ---- Singleplayer Runtime ----
    const [questions, setQuestions] = useState<TriviaQuestionPublic[]>([]);
    const [idx, setIdx] = useState(0);
    const [lives, setLives] = useState(3);
    const [streak, setStreak] = useState(0);
    const [sessionPts, setSessionPts] = useState(0);
    const [correctTotal, setCorrectTotal] = useState(0);
    const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
    const [answerResult, setAnswerResult] = useState<TriviaAnswerResult | null>(null);
    const [spPhase, setSpPhase] = useState<"setup" | "playing" | "finished">("setup");
    const [spTimeLeft, setSpTimeLeft] = useState(20);
    const [spError, setSpError] = useState<string | null>(null);

    // ---- Multiplayer State ----
    const [publicRooms, setPublicRooms] = useState<TriviaPublicRoomSummary[]>(initialPublicRooms);
    const [hostedRoom, setHostedRoom] = useState<TriviaRoomState | null>(initialHostedRoom);
    const [activeRoom, setActiveRoom] = useState<TriviaRoomState | null>(null);
    const [joinCode, setJoinCode] = useState("");
    const [mpError, setMpError] = useState<string | null>(null);
    const [mpSelectedIdx, setMpSelectedIdx] = useState<number | null>(null);
    const [mpFeedback, setMpFeedback] = useState<TriviaAnswerResult | null>(null);
    const [mpTimeLeft, setMpTimeLeft] = useState(20);

    // Create Room form
    const [roomVisibility, setRoomVisibility] = useState<"PRIVATE" | "PUBLIC_LOCAL" | "PUBLIC_GLOBAL">("PUBLIC_LOCAL");
    const [roomMaxPlayers, setRoomMaxPlayers] = useState(10);
    const [roomTimePerQ, setRoomTimePerQ] = useState(20);
    const [roomCategory, setRoomCategory] = useState("all");
    const [roomDifficulty, setRoomDifficulty] = useState("all");
    const [roomAmount, setRoomAmount] = useState(5);

    // ---- Submit Question State ----
    const [subCategory, setSubCategory] = useState("fnaf1");
    const [subTopic, setSubTopic] = useState("lore");
    const [subDifficulty, setSubDifficulty] = useState("medium");
    const [subQuestionEn, setSubQuestionEn] = useState("");
    const [subQuestionId, setSubQuestionId] = useState("");
    const [subOptionsEn, setSubOptionsEn] = useState(["", "", "", ""]);
    const [subAnswerIndex, setSubAnswerIndex] = useState(0);
    const [subExpEn, setSubExpEn] = useState("");
    const [subExpId, setSubExpId] = useState("");
    const [subMsg, setSubMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
    const [mySubmissions, setMySubmissions] = useState<TriviaSubmission[]>(initialMySubmissions);

    // ---- Marionette Music Box & Celebration ----
    const [musicMuted, setMusicMuted] = useState(false);
    const [showCelebration, setShowCelebration] = useState(false);
    const musicBoxRef = useRef<MarionetteMusicBox | null>(null);
    const celebratedKeyRef = useRef<string | null>(null);

    useEffect(() => {
        const box = new MarionetteMusicBox();
        musicBoxRef.current = box;
        return () => {
            box.dispose();
            musicBoxRef.current = null;
        };
    }, []);

    useEffect(() => {
        musicBoxRef.current?.setMuted(musicMuted);
    }, [musicMuted]);

    const isActivelyPlaying = spPhase === "playing" || activeRoom?.status === "ACTIVE";
    useEffect(() => {
        if (isActivelyPlaying) {
            musicBoxRef.current?.start();
        } else {
            musicBoxRef.current?.stop();
        }
    }, [isActivelyPlaying]);

    // Trigger celebration when finishing singleplayer with >= 50% correct
    useEffect(() => {
        if (spPhase === "finished") {
            const key = `sp-${questions.length}-${correctTotal}-${sessionPts}`;
            if (lives > 0 && questions.length > 0 && correctTotal >= questions.length / 2 && celebratedKeyRef.current !== key) {
                celebratedKeyRef.current = key;
                setShowCelebration(true);
                if (!musicMuted) playCelebrationFanfare();
            }
        } else if (spPhase === "setup") {
            setShowCelebration(false);
            celebratedKeyRef.current = null;
        }
    }, [spPhase, lives, questions.length, correctTotal, sessionPts, musicMuted]);

    // Trigger celebration when finishing multiplayer with >= 50% correct
    useEffect(() => {
        if (activeRoom?.status === "FINISHED" && user) {
            const me = activeRoom.players.find((p) => p.userId === user.id);
            const key = `mp-${activeRoom.code}`;
            if (me && activeRoom.totalQuestions > 0 && me.correctCount >= activeRoom.totalQuestions / 2 && celebratedKeyRef.current !== key) {
                celebratedKeyRef.current = key;
                setShowCelebration(true);
                if (!musicMuted) playCelebrationFanfare();
            }
        }
    }, [activeRoom, user, musicMuted]);

    const changeLang = (selected: "en" | "id") => {
        setLang(selected);
        document.cookie = `NEXT_LOCALE=${selected}; path=/; max-age=31536000; SameSite=Lax`;
    };

    // ---- Singleplayer Answer & Timer ----
    const handleSingleAnswer = useCallback((optIndex: number) => {
        if (selectedIdx !== null || spPhase !== "playing") return;
        const current = questions[idx];
        if (!current) return;
        setSelectedIdx(optIndex);
        startTransition(async () => {
            const res = await submitSingleplayerAnswerAction({ questionId: current.id, selectedIndex: optIndex, lang });
            if (res.success && res.data) {
                setAnswerResult(res.data);
                if (res.data.correct) {
                    const nextStreak = streak + 1;
                    const streakBonus = Math.min(Math.max(0, nextStreak - 1) * 5, 25);
                    const speedBonus = timePerQ > 0 ? Math.round((Math.max(0, spTimeLeft) * 10) / Math.max(1, timePerQ)) : 0;
                    setStreak(nextStreak);
                    setCorrectTotal((c) => c + 1);
                    setSessionPts((p) => p + (res.data!.basePoints ?? 20) + streakBonus + speedBonus);
                } else {
                    setStreak(0);
                    setLives((l) => l - 1);
                }
            }
        });
    }, [selectedIdx, spPhase, questions, idx, lang, streak, spTimeLeft, timePerQ]);

    useEffect(() => {
        if (spPhase !== "playing" || selectedIdx !== null || timePerQ === 0) return;
        if (spTimeLeft <= 0) {
            handleSingleAnswer(-1);
            return;
        }
        const timer = setTimeout(() => setSpTimeLeft((s) => s - 1), 1000);
        return () => clearTimeout(timer);
    }, [spPhase, selectedIdx, spTimeLeft, timePerQ, handleSingleAnswer]);

    const startSingleplayer = () => {
        setSpError(null);
        startTransition(async () => {
            const res = await fetchTriviaQuestionsAction(category, difficulty, amount, lang);
            if (!res.success || res.questions.length === 0) {
                setSpError(isId ? "Belum ada soal yang cocok dengan filter." : "No approved questions match that filter.");
                return;
            }
            setQuestions(res.questions);
            setIdx(0);
            setLives(3);
            setStreak(0);
            setSessionPts(0);
            setCorrectTotal(0);
            setSelectedIdx(null);
            setAnswerResult(null);
            setSpTimeLeft(timePerQ);
            setSpPhase("playing");
        });
    };

    const nextSingleQuestion = () => {
        if (lives <= 0 || idx >= questions.length - 1) {
            setSpPhase("finished");
            return;
        }
        setIdx((i) => i + 1);
        setSelectedIdx(null);
        setAnswerResult(null);
        setSpTimeLeft(timePerQ);
    };

    // ---- Multiplayer Room Polling & Countdown ----
    useEffect(() => {
        if (!activeRoom || activeRoom.status === "FINISHED" || activeRoom.status === "CLOSED") return;
        const interval = setInterval(async () => {
            const updated = await getRoomStateAction(activeRoom.code, lang);
            if (!updated) {
                setActiveRoom(null);
                setMpError(isId ? "Room telah ditutup atau kadaluarsa." : "Room has been closed or expired.");
                return;
            }
            if (updated.currentQuestionIndex !== activeRoom.currentQuestionIndex || updated.status !== activeRoom.status) {
                setMpSelectedIdx(null);
                setMpFeedback(null);
            }
            setActiveRoom(updated);
            setMpTimeLeft(updated.remainingSeconds);
        }, 2000);
        return () => clearInterval(interval);
    }, [activeRoom, lang, isId]);

    useEffect(() => {
        if (!activeRoom || activeRoom.status !== "ACTIVE" || activeRoom.timePerQuestion === 0 || mpTimeLeft <= 0) return;
        const t = setTimeout(() => setMpTimeLeft((s) => Math.max(0, s - 1)), 1000);
        return () => clearTimeout(t);
    }, [activeRoom?.status, activeRoom?.currentQuestionIndex, activeRoom?.timePerQuestion, mpTimeLeft]);

    const refreshLobby = () => {
        startTransition(async () => {
            const [rooms, hosted] = await Promise.all([
                listPublicRoomsAction(guildId),
                user ? getHostedRoomAction(user.id, lang) : Promise.resolve(null)
            ]);
            setPublicRooms(rooms);
            setHostedRoom(hosted);
        });
    };

    const handleCreateRoom = () => {
        if (!user) return;
        setMpError(null);
        startTransition(async () => {
            const res = await createRoomAction({
                hostUserId: user.id,
                hostUsername: user.username,
                hostAvatar: user.avatar,
                guildId,
                visibility: roomVisibility,
                maxPlayers: roomMaxPlayers,
                timePerQuestion: roomTimePerQ,
                category: roomCategory,
                difficulty: roomDifficulty,
                amount: roomAmount,
                lang
            });
            if (!res.success || !res.room) {
                setMpError(res.error || "Failed to create room.");
                return;
            }
            setHostedRoom(res.room);
            setActiveRoom(res.room);
            setMpTimeLeft(res.room.timePerQuestion);
        });
    };

    const handleJoinRandom = () => {
        if (!user) return;
        setMpError(null);
        startTransition(async () => {
            const res = await joinRandomRoomAction({
                userId: user.id,
                username: user.username,
                avatar: user.avatar,
                guildId,
                lang
            });
            if (!res.success || !res.room) {
                setMpError(res.error || (isId ? "Belum ada room publik tersedia." : "No open public rooms right now."));
                return;
            }
            setActiveRoom(res.room);
            setMpTimeLeft(res.room.remainingSeconds);
        });
    };

    const handleJoinByCode = (code: string) => {
        if (!user || !code.trim()) return;
        setMpError(null);
        startTransition(async () => {
            const res = await joinRoomByCodeAction(code, {
                userId: user.id,
                username: user.username,
                avatar: user.avatar,
                guildId,
                lang
            });
            if (!res.success || !res.room) {
                setMpError(res.error || "Failed to join room.");
                return;
            }
            setActiveRoom(res.room);
            setMpTimeLeft(res.room.remainingSeconds);
            setMpSelectedIdx(null);
            setMpFeedback(null);
        });
    };

    const handleMpStart = () => {
        if (!activeRoom || !user) return;
        startTransition(async () => {
            const res = await startRoomAction(activeRoom.code, user.id, lang);
            if (res.success && res.room) {
                setActiveRoom(res.room);
                setMpTimeLeft(res.room.remainingSeconds);
                setMpSelectedIdx(null);
                setMpFeedback(null);
            } else {
                setMpError(res.error || "Failed to start.");
            }
        });
    };

    const handleMpAnswer = (optIdx: number) => {
        if (!activeRoom || !user || mpSelectedIdx !== null) return;
        setMpSelectedIdx(optIdx);
        startTransition(async () => {
            const res = await submitRoomAnswerAction(activeRoom.code, user.id, optIdx, lang);
            if (res.success && res.data) {
                setMpFeedback(res.data);
                if (res.data.room) setActiveRoom(res.data.room);
            } else {
                setMpError(res.error || "Failed to submit answer.");
            }
        });
    };

    const handleMpNext = () => {
        if (!activeRoom || !user) return;
        startTransition(async () => {
            const res = await nextRoomQuestionAction(activeRoom.code, user.id, lang);
            if (res.success && res.room) {
                setActiveRoom(res.room);
                setMpTimeLeft(res.room.remainingSeconds);
                setMpSelectedIdx(null);
                setMpFeedback(null);
                if (res.room.status === "FINISHED") {
                    setHostedRoom(null);
                }
            }
        });
    };

    const handleMpLeave = () => {
        if (!activeRoom || !user) return;
        const code = activeRoom.code;
        const wasHost = activeRoom.hostUserId === user.id;
        startTransition(async () => {
            await leaveRoomAction(code, user.id);
            setActiveRoom(null);
            setMpSelectedIdx(null);
            setMpFeedback(null);
            if (wasHost) setHostedRoom(null);
            refreshLobby();
        });
    };

    // ---- Submit Community Question ----
    const handleSubmitQuestion = (e: React.FormEvent) => {
        e.preventDefault();
        setSubMsg(null);
        if (!subQuestionEn.trim() && !subQuestionId.trim()) {
            setSubMsg({ type: "err", text: isId ? "Tulis minimal satu teks pertanyaan." : "Please enter at least one question text." });
            return;
        }
        if (subOptionsEn.some((o) => !o.trim())) {
            setSubMsg({ type: "err", text: isId ? "Keempat opsi jawaban (A-D) wajib diisi." : "All 4 answer options (A-D) are required." });
            return;
        }
        startTransition(async () => {
            const res = await submitCommunityQuestionAction({
                category: subCategory,
                topic: subTopic,
                difficulty: subDifficulty,
                questionEn: subQuestionEn.trim() || subQuestionId.trim(),
                questionId: subQuestionId.trim() || undefined,
                optionsEn: subOptionsEn.map((o) => o.trim()),
                answerIndex: subAnswerIndex,
                explanationEn: subExpEn.trim() || undefined,
                explanationId: subExpId.trim() || undefined,
                submittedByName: user?.username
            });
            if (!res.success) {
                setSubMsg({ type: "err", text: res.error || "Failed to submit." });
                return;
            }
            setSubMsg({ type: "ok", text: isId ? "Soal dikirim ke antrian review admin!" : "Question sent to admin review queue!" });
            setSubQuestionEn("");
            setSubQuestionId("");
            setSubOptionsEn(["", "", "", ""]);
            setSubAnswerIndex(0);
            setSubExpEn("");
            setSubExpId("");
            setMySubmissions(await fetchMySubmissionsAction());
        });
    };

    const currentQ = questions[idx];
    const isHost = !!(activeRoom && user && activeRoom.hostUserId === user.id);

    return (
        <div className="min-h-screen bg-[#0c0a0f] text-gray-200 flex flex-col">
            <Navbar user={user} currentLang={lang} changeLang={changeLang} />

            <main className="flex-1 max-w-5xl w-full mx-auto px-4 pt-28 pb-16">
                {/* Header */}
                <div className="text-center mb-8">
                    <span className="inline-block px-3 py-1 mb-3 text-xs font-mono tracking-widest uppercase rounded-full border border-purple-500/30 bg-purple-500/10 text-purple-300">
                        SERVER ARCADE // {guildId}
                    </span>
                    <h1 className="text-3xl md:text-5xl font-bold text-white tracking-tight">
                        FNaF <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-green-400">Trivia</span>
                    </h1>
                    <p className="mt-3 text-sm text-gray-400 max-w-2xl mx-auto">
                        {isId
                            ? "Pilih Singleplayer atau buat/gabung Room Multiplayer (maks 10 pemain). Peringkat bersifat sementara per-room & otomatis hilang 24 jam setelah selesai."
                            : "Play Singleplayer or create/join a Multiplayer Room (up to 10 players). Rankings are temporary per room & expire 24 hours after finishing."}
                    </p>
                    {initialStats?.approvedCount !== undefined && (
                        <div className="mt-3 text-xs font-mono text-gray-500">
                            {isId ? "Total Bank Soal Aktif:" : "Active Question Bank:"} <strong className="text-green-400">{initialStats.approvedCount}</strong>
                        </div>
                    )}
                </div>

                {/* Tabs */}
                <div className="flex justify-center flex-wrap gap-2 mb-8">
                    {[
                        { key: "single", icon: BsController, label: "Singleplayer" },
                        { key: "multi", icon: BsPeopleFill, label: "Multiplayer" },
                        { key: "submit", icon: BsPlusCircle, label: isId ? "Ajukan Soal" : "Submit Question" }
                    ].map((item) => {
                        const Icon = item.icon;
                        const active = tab === item.key;
                        return (
                            <button
                                key={item.key}
                                onClick={() => {
                                    setTab(item.key as "single" | "multi" | "submit");
                                    if (item.key === "multi" && !activeRoom) refreshLobby();
                                }}
                                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-mono text-xs md:text-sm font-semibold border transition-all cursor-pointer ${
                                    active
                                        ? "bg-purple-600/20 border-purple-500/60 text-white"
                                        : "bg-[#0f0c14] border-neutral-800 text-gray-400 hover:text-white"
                                }`}
                            >
                                <Icon className={active ? "text-purple-400" : ""} />
                                {item.label}
                            </button>
                        );
                    })}
                    <button
                        onClick={() => setMusicMuted((m) => !m)}
                        title={isId ? "Putar / bisukan musik kotak Marionette" : "Toggle Marionette Music Box"}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-mono text-xs md:text-sm font-semibold border transition-all cursor-pointer ${
                            musicMuted
                                ? "bg-[#0f0c14] border-neutral-800 text-gray-500 hover:text-gray-300"
                                : "bg-green-500/15 border-green-500/40 text-green-300 hover:bg-green-500/25"
                        }`}
                    >
                        {musicMuted ? <BsVolumeMuteFill /> : <BsVolumeUpFill />}
                        {musicMuted ? (isId ? "Musik: OFF" : "Music Box: OFF") : (isId ? "Musik: ON" : "Music Box: ON")}
                    </button>
                </div>

                {/* ============ SINGLEPLAYER TAB ============ */}
                {tab === "single" && (
                    <div className="bg-[#0f0c14] border border-neutral-800 rounded-2xl p-6 md:p-8">
                        {spPhase === "setup" && (
                            <div className="space-y-6">
                                <div>
                                    <label className="block text-xs font-mono uppercase text-gray-400 mb-3">
                                        {isId ? "Kategori" : "Category"}
                                    </label>
                                    <div className="flex flex-wrap gap-2">
                                        {CATEGORIES.map((c) => (
                                            <button
                                                key={c.value}
                                                onClick={() => setCategory(c.value)}
                                                className={`px-3 py-1.5 rounded-lg text-xs font-mono border cursor-pointer ${
                                                    category === c.value ? "bg-purple-600/30 border-purple-500 text-white" : "bg-[#09070c] border-neutral-800 text-gray-400"
                                                }`}
                                            >
                                                {isId ? c.id : c.en}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                    <div>
                                        <label className="block text-xs font-mono uppercase text-gray-400 mb-2">
                                            {isId ? "Tingkat Kesulitan" : "Difficulty"}
                                        </label>
                                        <div className="grid grid-cols-2 gap-2">
                                            {DIFFICULTIES.map((d) => (
                                                <button
                                                    key={d.value}
                                                    onClick={() => setDifficulty(d.value)}
                                                    className={`px-2 py-2 rounded-lg text-xs font-mono border cursor-pointer ${
                                                        difficulty === d.value ? "bg-green-600/20 border-green-500 text-white" : "bg-[#09070c] border-neutral-800 text-gray-400"
                                                    }`}
                                                >
                                                    {isId ? d.id : d.en}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-mono uppercase text-gray-400 mb-2">
                                            {isId ? "Jumlah Soal" : "Questions"}
                                        </label>
                                        <div className="flex gap-2">
                                            {[5, 10, 15].map((n) => (
                                                <button
                                                    key={n}
                                                    onClick={() => setAmount(n)}
                                                    className={`flex-1 py-2 rounded-lg text-xs font-mono border cursor-pointer ${
                                                        amount === n ? "bg-amber-500/20 border-amber-500 text-white" : "bg-[#09070c] border-neutral-800 text-gray-400"
                                                    }`}
                                                >
                                                    {n}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-mono uppercase text-gray-400 mb-2 flex items-center gap-1">
                                            <BsClock /> {isId ? "Waktu / Soal (detik)" : "Time / Question (sec)"}
                                        </label>
                                        <div className="grid grid-cols-3 gap-1.5">
                                            {TIME_OPTIONS.map((t) => (
                                                <button
                                                    key={t}
                                                    onClick={() => setTimePerQ(t)}
                                                    className={`py-2 rounded-lg text-xs font-mono border cursor-pointer ${
                                                        t === 0 ? "col-span-3" : ""
                                                    } ${
                                                        timePerQ === t ? "bg-blue-500/20 border-blue-400 text-white" : "bg-[#09070c] border-neutral-800 text-gray-400"
                                                    }`}
                                                >
                                                    {t === 0 ? (isId ? "∞ Tanpa Batas" : "∞ Unlimited") : `${t}s`}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {spError && <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-mono">{spError}</div>}

                                <button
                                    onClick={startSingleplayer}
                                    disabled={isPending}
                                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-purple-600 to-green-600 hover:from-purple-500 hover:to-green-500 text-white font-mono font-bold text-sm cursor-pointer disabled:opacity-50"
                                >
                                    {isPending ? (isId ? "Memuat..." : "Loading...") : (isId ? "MULAI SINGLEPLAYER" : "START SINGLEPLAYER")}
                                </button>
                            </div>
                        )}

                        {spPhase === "playing" && currentQ && (
                            <div className="space-y-5">
                                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-neutral-800 text-xs font-mono">
                                    <div className="flex items-center gap-2">
                                        <span className="px-2.5 py-1 rounded bg-purple-500/20 text-purple-300 uppercase">{currentQ.category}</span>
                                        <span className="text-gray-400">{idx + 1}/{questions.length}</span>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <span className={`flex items-center gap-1 font-bold ${timePerQ > 0 && spTimeLeft <= 5 ? "text-red-400 animate-pulse" : "text-blue-400"}`}>
                                            <BsClock /> {timePerQ === 0 ? "∞" : `${spTimeLeft}s`}
                                        </span>
                                        <span className="flex items-center gap-1 text-amber-400"><BsFire /> {streak}</span>
                                        <span className="flex items-center gap-1 text-green-400">{lives >= 2 ? <BsBatteryFull /> : <BsBatteryHalf />} {lives}/3</span>
                                        <span className="text-white font-bold">{sessionPts} pts</span>
                                    </div>
                                </div>

                                {timePerQ > 0 && (
                                    <div className="w-full h-1.5 bg-neutral-900 rounded-full overflow-hidden">
                                        <div
                                            className={`h-full transition-all duration-1000 ${spTimeLeft <= 5 ? "bg-red-500" : "bg-gradient-to-r from-purple-500 to-green-400"}`}
                                            style={{ width: `${(spTimeLeft / timePerQ) * 100}%` }}
                                        />
                                    </div>
                                )}

                                <h2 className="text-lg md:text-2xl font-bold text-white">{currentQ.question}</h2>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {currentQ.options.map((opt, i) => {
                                        let cls = "bg-[#09070c] border-neutral-800 hover:border-purple-500/60 text-gray-200";
                                        if (selectedIdx !== null && answerResult) {
                                            if (i === answerResult.answerIndex) cls = "bg-green-500/20 border-green-500 text-green-200";
                                            else if (i === selectedIdx && !answerResult.correct) cls = "bg-red-500/20 border-red-500 text-red-200";
                                            else cls = "bg-[#09070c] border-neutral-900 text-gray-500 opacity-60";
                                        }
                                        return (
                                            <button
                                                key={i}
                                                disabled={selectedIdx !== null || isPending}
                                                onClick={() => handleSingleAnswer(i)}
                                                className={`p-4 rounded-xl border text-left flex items-center gap-3 cursor-pointer disabled:cursor-default ${cls}`}
                                            >
                                                <span className="w-7 h-7 shrink-0 rounded-lg bg-neutral-900 border border-neutral-700 flex items-center justify-center font-mono text-xs font-bold">{LABELS[i]}</span>
                                                <span className="text-sm">{opt}</span>
                                                {selectedIdx !== null && answerResult && i === answerResult.answerIndex && <BsCheckCircleFill className="ml-auto text-green-400" />}
                                                {selectedIdx !== null && answerResult && i === selectedIdx && !answerResult.correct && <BsXCircleFill className="ml-auto text-red-400" />}
                                            </button>
                                        );
                                    })}
                                </div>

                                {answerResult && (
                                    <div className="p-4 rounded-xl bg-purple-950/20 border border-purple-500/30 space-y-3">
                                        {answerResult.explanation && (
                                            <p className="text-sm text-gray-300"><span className="text-purple-400 font-mono font-bold mr-2">LORE:</span>{answerResult.explanation}</p>
                                        )}
                                        <div className="flex items-center justify-between text-xs font-mono">
                                            <span className="text-gray-500">{isId ? "Diajukan oleh:" : "By:"} {currentQ.submittedByName}</span>
                                            <button onClick={nextSingleQuestion} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold cursor-pointer">
                                                {lives <= 0 || idx >= questions.length - 1 ? (isId ? "Lihat Hasil" : "Finish") : (isId ? "Lanjut" : "Next")} <BsArrowRight />
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {spPhase === "finished" && (
                            <div className="text-center space-y-6 py-4">
                                <TriviaCelebration show={showCelebration && lives > 0 && correctTotal >= questions.length / 2} isId={isId} />
                                <h2 className={`text-3xl font-bold font-mono ${lives <= 0 ? "text-red-400" : "text-green-400"}`}>
                                    {lives <= 0 ? "POWER OUTAGE // GAME OVER" : (isId ? "SHIFT SELESAI!" : "SHIFT COMPLETE!")}
                                </h2>
                                <div className="grid grid-cols-3 gap-4 max-w-md mx-auto">
                                    <div className="p-4 rounded-xl bg-[#09070c] border border-neutral-800">
                                        <div className="text-xs font-mono text-gray-400">{isId ? "Benar" : "Correct"}</div>
                                        <div className="text-2xl font-bold text-white">{correctTotal}/{questions.length}</div>
                                    </div>
                                    <div className="p-4 rounded-xl bg-[#09070c] border border-neutral-800">
                                        <div className="text-xs font-mono text-gray-400">{isId ? "Skor Sesi" : "Score"}</div>
                                        <div className="text-2xl font-bold text-amber-400">{sessionPts}</div>
                                    </div>
                                    <div className="p-4 rounded-xl bg-[#09070c] border border-neutral-800">
                                        <div className="text-xs font-mono text-gray-400">{isId ? "Baterai" : "Battery"}</div>
                                        <div className="text-2xl font-bold text-green-400">{Math.max(0, lives)}/3</div>
                                    </div>
                                </div>
                                <button onClick={() => setSpPhase("setup")} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-mono text-xs font-bold cursor-pointer">
                                    <BsArrowRepeat /> {isId ? "Main Lagi" : "Play Again"}
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* ============ MULTIPLAYER TAB ============ */}
                {tab === "multi" && (
                    <div className="space-y-6">
                        {!user ? (
                            <div className="bg-[#0f0c14] border border-neutral-800 rounded-2xl p-8 text-center space-y-4">
                                <BsShieldLock className="text-4xl text-amber-400 mx-auto" />
                                <h2 className="text-xl font-bold text-white">{isId ? "Login Diperlukan untuk Multiplayer" : "Login Required for Multiplayer"}</h2>
                                <p className="text-sm text-gray-400 max-w-md mx-auto">
                                    {isId
                                        ? "Aturan global 1 user hanya bisa host 1 room aktif memerlukan identitas Discord kamu."
                                        : "The global 1-active-host-room-per-user rule requires your Discord identity."}
                                </p>
                                <Link href="/auth" className="inline-block px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-mono text-xs font-bold">
                                    {isId ? "Login dengan Discord" : "Sign in with Discord"}
                                </Link>
                            </div>
                        ) : activeRoom ? (
                            /* ACTIVE ROOM VIEW */
                            <div className="bg-[#0f0c14] border border-purple-500/40 rounded-2xl p-6 space-y-6">
                                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-800">
                                    <div>
                                        <div className="flex items-center gap-2 text-xs font-mono">
                                            <span className="px-2.5 py-1 rounded bg-purple-600/30 border border-purple-500 text-white font-bold">
                                                ROOM {activeRoom.code}
                                            </span>
                                            <span className="px-2 py-0.5 rounded bg-neutral-800 text-gray-300">{activeRoom.visibility}</span>
                                            <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300">{activeRoom.timePerQuestion === 0 ? (isId ? "∞ Tanpa Batas" : "∞ Unlimited") : `${activeRoom.timePerQuestion}s/Q`}</span>
                                            <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">{activeRoom.players.length}/{activeRoom.maxPlayers}</span>
                                        </div>
                                        <p className="text-xs text-gray-500 mt-1 font-mono">Host: {activeRoom.hostUsername}</p>
                                    </div>
                                    <button onClick={handleMpLeave} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/35 border border-red-500/40 text-red-300 text-xs font-mono cursor-pointer">
                                        <BsDoorOpen /> {isHost ? (isId ? "Tutup Room" : "Close Room") : (isId ? "Keluar" : "Leave")}
                                    </button>
                                </div>

                                {mpError && <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-mono">{mpError}</div>}

                                {activeRoom.status === "WAITING" && (
                                    <div className="space-y-4">
                                        <div className="text-sm text-gray-300">
                                            {isId ? "Menunggu pemain lain bergabung. Bagikan kode room:" : "Waiting for players. Share room code:"}{" "}
                                            <strong className="font-mono text-purple-400 text-base">{activeRoom.code}</strong>
                                        </div>
                                        {isHost && (
                                            <button onClick={handleMpStart} disabled={isPending} className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-green-600 text-white font-mono text-xs font-bold cursor-pointer">
                                                <BsPlayFill /> {isId ? "MULAI PERTANDINGAN" : "START MATCH"}
                                            </button>
                                        )}
                                    </div>
                                )}

                                {activeRoom.status === "ACTIVE" && activeRoom.currentQuestion && (
                                    <div className="space-y-5">
                                        <div className="flex items-center justify-between text-xs font-mono">
                                            <span className="text-gray-400">Q {activeRoom.currentQuestionIndex + 1}/{activeRoom.totalQuestions}</span>
                                            <span className={`font-bold flex items-center gap-1 ${activeRoom.timePerQuestion > 0 && mpTimeLeft <= 5 ? "text-red-400 animate-pulse" : "text-blue-400"}`}>
                                                <BsClock /> {activeRoom.timePerQuestion === 0 ? "∞" : `${mpTimeLeft}s`}
                                            </span>
                                        </div>
                                        <h2 className="text-lg md:text-xl font-bold text-white">{activeRoom.currentQuestion.question}</h2>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            {activeRoom.currentQuestion.options.map((opt, i) => {
                                                let cls = "bg-[#09070c] border-neutral-800 hover:border-purple-500/60 text-gray-200";
                                                if (mpFeedback) {
                                                    if (i === mpFeedback.answerIndex) cls = "bg-green-500/20 border-green-500 text-green-200";
                                                    else if (i === mpSelectedIdx && !mpFeedback.correct) cls = "bg-red-500/20 border-red-500 text-red-200";
                                                }
                                                return (
                                                    <button
                                                        key={i}
                                                        disabled={mpSelectedIdx !== null || isPending}
                                                        onClick={() => handleMpAnswer(i)}
                                                        className={`p-3.5 rounded-xl border text-left flex items-center gap-3 cursor-pointer disabled:cursor-default ${cls}`}
                                                    >
                                                        <span className="w-7 h-7 rounded-lg bg-neutral-900 border border-neutral-700 flex items-center justify-center font-mono text-xs font-bold">{LABELS[i]}</span>
                                                        <span className="text-sm">{opt}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                        {mpFeedback && (
                                            <div className="p-3 rounded-xl bg-purple-950/20 border border-purple-500/30 text-xs text-gray-300">
                                                <strong className={mpFeedback.correct ? "text-green-400" : "text-red-400"}>
                                                    {mpFeedback.timedOut ? "TIME UP!" : mpFeedback.correct ? `+${mpFeedback.pointsEarned} pts!` : "WRONG!"}
                                                </strong>{" "}
                                                {mpFeedback.explanation}
                                            </div>
                                        )}
                                        {isHost && (
                                            <div className="flex justify-end">
                                                <button onClick={handleMpNext} disabled={isPending} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-mono text-xs font-bold cursor-pointer">
                                                    {activeRoom.currentQuestionIndex + 1 >= activeRoom.totalQuestions ? (isId ? "Akhiri & Lihat Peringkat" : "Finish & Rankings") : (isId ? "Soal Berikutnya" : "Next Question")} <BsArrowRight />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {activeRoom.status === "FINISHED" && (
                                    <div className="space-y-4">
                                        <TriviaCelebration
                                            show={showCelebration && !!user && (activeRoom.players.find((p) => p.userId === user.id)?.correctCount ?? 0) >= activeRoom.totalQuestions / 2}
                                            isId={isId}
                                        />
                                        <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/30 text-xs font-mono text-green-300">
                                            {isId
                                                ? "Permainan selesai! Hasil leaderboard room ini bersifat sementara dan akan otomatis terhapus dalam 24 jam."
                                                : "Match finished! This room leaderboard is temporary and will auto-expire in 24 hours."}
                                        </div>
                                    </div>
                                )}

                                {/* Temporary Room Leaderboard */}
                                <div className="border-t border-neutral-800 pt-4 space-y-2">
                                    <h3 className="text-xs font-mono font-bold text-amber-400 flex items-center gap-2">
                                        <BsTrophy /> {isId ? "Leaderboard Room (Sementara)" : "Temporary Room Leaderboard"}
                                    </h3>
                                    <div className="space-y-1.5">
                                        {activeRoom.players.map((p) => (
                                            <div key={p.userId} className="px-3 py-2 rounded-lg bg-[#09070c] border border-neutral-800 flex items-center justify-between text-xs font-mono">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-amber-400 font-bold">#{p.rank}</span>
                                                    <span className="text-white">{p.username}</span>
                                                    {p.isHost && <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300">HOST</span>}
                                                </div>
                                                <div className="flex items-center gap-3 text-gray-300">
                                                    <span>{p.score} pts</span>
                                                    <span className="text-green-400">{p.correctCount}/{p.answeredCount}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            /* MULTIPLAYER LOBBY */
                            <div className="space-y-6">
                                {hostedRoom && (
                                    <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/40 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
                                        <span className="text-amber-300">
                                            {isId
                                                ? `Kamu sedang menjadi host room aktif ${hostedRoom.code} (1 user maks 1 room host global). Kamu tetap bisa gabung room lain sebagai anggota.`
                                                : `You are currently hosting room ${hostedRoom.code} (max 1 hosted room globally). You can still join other rooms as a member.`}
                                        </span>
                                        <button onClick={() => setActiveRoom(hostedRoom)} className="px-3 py-1.5 rounded-lg bg-amber-500 text-black font-bold cursor-pointer">
                                            {isId ? "Buka Room Saya" : "Open My Room"}
                                        </button>
                                    </div>
                                )}

                                {mpError && <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-mono">{mpError}</div>}

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Quick Join */}
                                    <div className="bg-[#0f0c14] border border-neutral-800 rounded-2xl p-6 space-y-4">
                                        <h2 className="text-sm font-mono font-bold text-white">{isId ? "// Gabung Room" : "// Join a Room"}</h2>
                                        <button onClick={handleJoinRandom} disabled={isPending} className="w-full py-3 rounded-xl bg-purple-600/20 hover:bg-purple-600/35 border border-purple-500/50 text-white font-mono text-xs font-bold flex items-center justify-center gap-2 cursor-pointer">
                                            <BsShuffle /> {isId ? "Gabung Acak (Room Publik)" : "Join Random Public Room"}
                                        </button>
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                maxLength={8}
                                                value={joinCode}
                                                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                                                placeholder={isId ? "Kode Room (cth: FNAF42)" : "Room Code (e.g. FNAF42)"}
                                                className="flex-1 px-3 py-2 rounded-lg bg-[#09070c] border border-neutral-800 text-xs font-mono text-white uppercase"
                                            />
                                            <button onClick={() => handleJoinByCode(joinCode)} disabled={isPending || !joinCode.trim()} className="px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white font-mono text-xs font-bold cursor-pointer">
                                                Join
                                            </button>
                                        </div>

                                        <div className="pt-2 space-y-2">
                                            <div className="flex items-center justify-between text-xs font-mono text-gray-400">
                                                <span>{isId ? "Room Publik Tersedia" : "Open Public Rooms"}</span>
                                                <button onClick={refreshLobby} className="hover:text-white flex items-center gap-1 cursor-pointer"><BsArrowRepeat /> Refresh</button>
                                            </div>
                                            {publicRooms.length === 0 ? (
                                                <div className="text-xs text-gray-500 font-mono py-4 text-center">{isId ? "Belum ada room publik terbuka." : "No open public rooms."}</div>
                                            ) : (
                                                publicRooms.map((r) => (
                                                    <div key={r.code} className="p-3 rounded-xl bg-[#09070c] border border-neutral-800 flex items-center justify-between text-xs">
                                                        <div>
                                                            <div className="font-mono font-bold text-white flex items-center gap-2">
                                                                {r.code}
                                                                <span className={`px-1.5 py-0.5 rounded text-[9px] ${r.visibility === "PUBLIC_GLOBAL" ? "bg-blue-500/20 text-blue-300" : "bg-green-500/20 text-green-300"}`}>
                                                                    {r.visibility === "PUBLIC_GLOBAL" ? "GLOBAL" : "LOCAL"}
                                                                </span>
                                                            </div>
                                                            <div className="text-[11px] text-gray-400 font-mono">
                                                                {r.hostUsername} • {r.playerCount}/{r.maxPlayers} • {r.timePerQuestion === 0 ? "∞" : `${r.timePerQuestion}s`}
                                                            </div>
                                                        </div>
                                                        <button onClick={() => handleJoinByCode(r.code)} className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-mono text-[11px] font-bold cursor-pointer">
                                                            Join
                                                        </button>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>

                                    {/* Create Room */}
                                    <div className="bg-[#0f0c14] border border-neutral-800 rounded-2xl p-6 space-y-4">
                                        <h2 className="text-sm font-mono font-bold text-white">{isId ? "// Buat Room (Maks 10 Pemain)" : "// Create Room (Max 10 Players)"}</h2>
                                        <div className="grid grid-cols-3 gap-2">
                                            {[
                                                { v: "PRIVATE", icon: BsLock, label: "Private" },
                                                { v: "PUBLIC_LOCAL", icon: BsHouseDoor, label: isId ? "Publik Lokal" : "Local" },
                                                { v: "PUBLIC_GLOBAL", icon: BsGlobe2, label: isId ? "Publik Global" : "Global" }
                                            ].map((opt) => {
                                                const Icon = opt.icon;
                                                return (
                                                    <button
                                                        key={opt.v}
                                                        onClick={() => setRoomVisibility(opt.v as "PRIVATE" | "PUBLIC_LOCAL" | "PUBLIC_GLOBAL")}
                                                        className={`p-2 rounded-lg border text-[11px] font-mono flex flex-col items-center gap-1 cursor-pointer ${
                                                            roomVisibility === opt.v ? "bg-purple-600/25 border-purple-500 text-white" : "bg-[#09070c] border-neutral-800 text-gray-400"
                                                        }`}
                                                    >
                                                        <Icon /> {opt.label}
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        <div className="grid grid-cols-2 gap-3 text-xs">
                                            <div>
                                                <label className="block font-mono text-gray-400 mb-1">{isId ? "Maks Pemain" : "Max Players"}</label>
                                                <input type="number" min={2} max={10} value={roomMaxPlayers} onChange={(e) => setRoomMaxPlayers(Math.max(2, Math.min(10, Number(e.target.value) || 10)))} className="w-full px-3 py-2 rounded-lg bg-[#09070c] border border-neutral-800 text-white font-mono" />
                                            </div>
                                            <div>
                                                <label className="block font-mono text-gray-400 mb-1">{isId ? "Waktu / Soal" : "Time / Q"}</label>
                                                <select value={roomTimePerQ} onChange={(e) => setRoomTimePerQ(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg bg-[#09070c] border border-neutral-800 text-white font-mono">
                                                    {TIME_OPTIONS.map((t) => <option key={t} value={t}>{t === 0 ? (isId ? "∞ Tanpa Batas" : "∞ Unlimited") : `${t}s`}</option>)}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block font-mono text-gray-400 mb-1">{isId ? "Kategori" : "Category"}</label>
                                                <select value={roomCategory} onChange={(e) => setRoomCategory(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#09070c] border border-neutral-800 text-white font-mono">
                                                    {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{isId ? c.id : c.en}</option>)}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block font-mono text-gray-400 mb-1">{isId ? "Jumlah Soal" : "Questions"}</label>
                                                <select value={roomAmount} onChange={(e) => setRoomAmount(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg bg-[#09070c] border border-neutral-800 text-white font-mono">
                                                    {[5, 10, 15].map((n) => <option key={n} value={n}>{n}</option>)}
                                                </select>
                                            </div>
                                        </div>

                                        <button
                                            onClick={handleCreateRoom}
                                            disabled={isPending || !!hostedRoom}
                                            className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-green-600 hover:from-purple-500 hover:to-green-500 text-white font-mono text-xs font-bold cursor-pointer disabled:opacity-40"
                                        >
                                            {hostedRoom
                                                ? (isId ? "Tutup Room Aktif Dulu" : "Close Your Active Room First")
                                                : (isId ? "BUAT ROOM" : "CREATE ROOM")}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* ============ SUBMIT QUESTION TAB ============ */}
                {tab === "submit" && (
                    <div className="space-y-6">
                        {!user ? (
                            <div className="bg-[#0f0c14] border border-neutral-800 rounded-2xl p-8 text-center space-y-4">
                                <BsShieldLock className="text-4xl text-amber-400 mx-auto" />
                                <h2 className="text-xl font-bold text-white">{isId ? "Login Diperlukan" : "Login Required"}</h2>
                                <Link href="/auth" className="inline-block px-6 py-2.5 rounded-xl bg-purple-600 text-white font-mono text-xs font-bold">
                                    {isId ? "Login dengan Discord" : "Sign in with Discord"}
                                </Link>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmitQuestion} className="bg-[#0f0c14] border border-neutral-800 rounded-2xl p-6 space-y-4">
                                <h2 className="text-sm font-mono font-bold text-white">{isId ? "// Ajukan Soal Baru (Maks 5 Pending / 24 Jam)" : "// Submit Question (Max 5 Pending / 24h)"}</h2>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    <select value={subCategory} onChange={(e) => setSubCategory(e.target.value)} className="px-3 py-2 rounded-lg bg-[#09070c] border border-neutral-800 text-xs text-white">
                                        {CATEGORIES.filter((c) => c.value !== "all").map((c) => <option key={c.value} value={c.value}>{isId ? c.id : c.en}</option>)}
                                    </select>
                                    <select value={subTopic} onChange={(e) => setSubTopic(e.target.value)} className="px-3 py-2 rounded-lg bg-[#09070c] border border-neutral-800 text-xs text-white uppercase">
                                        {TOPICS.map((tp) => <option key={tp} value={tp}>{tp}</option>)}
                                    </select>
                                    <select value={subDifficulty} onChange={(e) => setSubDifficulty(e.target.value)} className="px-3 py-2 rounded-lg bg-[#09070c] border border-neutral-800 text-xs text-white">
                                        <option value="easy">easy</option>
                                        <option value="medium">medium</option>
                                        <option value="hard">hard</option>
                                    </select>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <textarea rows={2} value={subQuestionEn} onChange={(e) => setSubQuestionEn(e.target.value)} placeholder="Question (EN)" className="px-3 py-2 rounded-lg bg-[#09070c] border border-neutral-800 text-sm text-white" />
                                    <textarea rows={2} value={subQuestionId} onChange={(e) => setSubQuestionId(e.target.value)} placeholder="Pertanyaan (ID, opsional)" className="px-3 py-2 rounded-lg bg-[#09070c] border border-neutral-800 text-sm text-white" />
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                    {subOptionsEn.map((opt, i) => (
                                        <div key={i} className="flex items-center gap-2">
                                            <input type="radio" checked={subAnswerIndex === i} onChange={() => setSubAnswerIndex(i)} className="accent-green-500" />
                                            <span className="text-xs font-mono text-gray-400 w-4">{LABELS[i]}</span>
                                            <input type="text" value={opt} onChange={(e) => { const n = [...subOptionsEn]; n[i] = e.target.value; setSubOptionsEn(n); }} placeholder={`Option ${LABELS[i]}`} className="flex-1 px-3 py-2 rounded-lg bg-[#09070c] border border-neutral-800 text-xs text-white" />
                                        </div>
                                    ))}
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <input type="text" value={subExpEn} onChange={(e) => setSubExpEn(e.target.value)} placeholder="Explanation (EN, optional)" className="px-3 py-2 rounded-lg bg-[#09070c] border border-neutral-800 text-xs text-white" />
                                    <input type="text" value={subExpId} onChange={(e) => setSubExpId(e.target.value)} placeholder="Penjelasan (ID, opsional)" className="px-3 py-2 rounded-lg bg-[#09070c] border border-neutral-800 text-xs text-white" />
                                </div>
                                {subMsg && <div className={`p-3 rounded-xl text-xs font-mono border ${subMsg.type === "ok" ? "bg-green-500/10 border-green-500/30 text-green-300" : "bg-red-500/10 border-red-500/30 text-red-300"}`}>{subMsg.text}</div>}
                                <button type="submit" disabled={isPending} className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-green-600 text-white font-mono text-xs font-bold cursor-pointer">
                                    {isId ? "KIRIM KE ANTRIAN REVIEW" : "SUBMIT FOR REVIEW"}
                                </button>
                            </form>
                        )}
                        {user && mySubmissions.length > 0 && (
                            <div className="bg-[#0f0c14] border border-neutral-800 rounded-2xl p-5 space-y-2">
                                <h3 className="text-xs font-mono font-bold text-white flex items-center gap-2"><BsClockHistory className="text-purple-400" /> {isId ? "Riwayat Pengajuan Saya" : "My Submissions"}</h3>
                                {mySubmissions.map((s) => (
                                    <div key={s.id} className="p-2.5 rounded-lg bg-[#09070c] border border-neutral-800 flex items-center justify-between text-xs">
                                        <span className="truncate">{isId && s.questionId ? s.questionId : s.questionEn}</span>
                                        <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${s.status === "APPROVED" ? "text-green-400" : s.status === "REJECTED" ? "text-red-400" : "text-amber-400"}`}>{s.status}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </main>

            <Footer currentLang={lang} />
        </div>
    );
}
