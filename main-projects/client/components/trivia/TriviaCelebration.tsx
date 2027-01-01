"use client";

import { useEffect, useState } from "react";

interface ConfettiPiece {
    id: number;
    left: number;
    color: string;
    delay: number;
    duration: number;
    size: number;
    rotate: number;
}

const COLORS = ["#a855f7", "#22c55e", "#f59e0b", "#ec4899", "#38bdf8", "#facc15"];

export default function TriviaCelebration({ show, isId }: { show: boolean; isId: boolean }) {
    const [pieces, setPieces] = useState<ConfettiPiece[]>([]);

    useEffect(() => {
        if (!show) {
            setPieces([]);
            return;
        }
        const generated: ConfettiPiece[] = Array.from({ length: 65 }, (_, i) => ({
            id: i,
            left: Math.random() * 100,
            color: COLORS[i % COLORS.length],
            delay: Math.random() * 0.9,
            duration: 2.6 + Math.random() * 2.2,
            size: 6 + Math.random() * 7,
            rotate: Math.random() * 360
        }));
        setPieces(generated);
    }, [show]);

    if (!show) return null;

    return (
        <>
            {/* Confetti burst layer */}
            <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
                {pieces.map((p) => (
                    <span
                        key={p.id}
                        style={{
                            left: `${p.left}%`,
                            top: "-20px",
                            width: `${p.size}px`,
                            height: `${p.size * 0.55}px`,
                            backgroundColor: p.color,
                            animationDelay: `${p.delay}s`,
                            animationDuration: `${p.duration}s`,
                            transform: `rotate(${p.rotate}deg)`
                        }}
                        className="absolute rounded-sm opacity-90 animate-trivia-confetti"
                    />
                ))}
            </div>

            {/* HURRAY Celebration Banner */}
            <div className="mb-4 mx-auto max-w-md rounded-2xl border border-amber-400/50 bg-gradient-to-r from-purple-600/25 via-amber-500/20 to-green-500/25 px-5 py-3 text-center shadow-lg shadow-purple-500/10">
                <div className="text-2xl md:text-3xl font-extrabold tracking-wide text-amber-300 animate-bounce">
                    🎉 HURRAY! 🎊
                </div>
                <p className="mt-1 text-xs font-mono text-gray-200">
                    {isId
                        ? "Keren! Setengah atau lebih jawabanmu berhasil benar!"
                        : "Awesome! You nailed at least half of the questions!"}
                </p>
            </div>

            <style jsx global>{`
                @keyframes triviaConfettiFall {
                    0% {
                        transform: translateY(-10vh) rotate(0deg);
                        opacity: 1;
                    }
                    100% {
                        transform: translateY(105vh) rotate(720deg);
                        opacity: 0;
                    }
                }
                .animate-trivia-confetti {
                    animation-name: triviaConfettiFall;
                    animation-timing-function: ease-in;
                    animation-iteration-count: 1;
                    animation-fill-mode: forwards;
                }
            `}</style>
        </>
    );
}
