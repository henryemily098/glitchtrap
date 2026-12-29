import type { Metadata } from "next";
import { cookies } from "next/headers";

export const metadata: Metadata = { title: "Login gagal - Glitchtrap", robots: { index: false } };

const TEXT = {
    id: {
        title: "Login gagal",
        retry: "Coba lagi",
        home: "Kembali ke beranda",
        reasons: {
            state: "Cookie login tidak kembali dari browser. Pastikan cookie tidak diblokir dan alamat yang kamu buka sama dengan REDIRECT_URI di .env backend. Cookie ini berlaku 10 menit.",
            backend: "Backend yang berjalan masih versi lama. Build ulang main-projects/server dengan: docker compose up -d --build",
            exchange: "Backend gagal menukar kode dari Discord. Cek log spring-app-1, terutama CLIENT_SECRET dan REDIRECT_URI."
        }
    },
    en: {
        title: "Login failed",
        retry: "Try again",
        home: "Back to home",
        reasons: {
            state: "Your browser did not send the login cookie back. Make sure cookies are not blocked and that you opened the same address as REDIRECT_URI in the backend .env. The cookie lasts 10 minutes.",
            backend: "The running backend is an old version. Rebuild main-projects/server with: docker compose up -d --build",
            exchange: "The backend could not exchange the code from Discord. Check the spring-app-1 logs, especially CLIENT_SECRET and REDIRECT_URI."
        }
    }
};

export default async function AuthError({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
    const { reason } = await searchParams;
    const lang = (await cookies()).get("NEXT_LOCALE")?.value === "id" ? "id" : "en";
    const text = TEXT[lang];
    const message = text.reasons[reason === "state" || reason === "backend" ? reason : "exchange"];

    return (
        <main className="flex min-h-screen items-center justify-center bg-[#0c0a0f] p-6 text-white">
            <div className="max-w-md text-center">
                <h1 className="text-2xl font-bold">{text.title}</h1>
                <p className="mt-3 text-sm leading-relaxed text-gray-300">{message}</p>
                <div className="mt-6 flex justify-center gap-4 text-sm font-semibold">
                    {/* <a>, bukan <Link>: /auth adalah route handler, jangan di-prefetch. */}
                    <a href="/auth" className="rounded-lg bg-[#e4b400] px-4 py-2 text-black">{text.retry}</a>
                    <a href="/" className="rounded-lg border border-gray-600 px-4 py-2">{text.home}</a>
                </div>
            </div>
        </main>
    );
}
