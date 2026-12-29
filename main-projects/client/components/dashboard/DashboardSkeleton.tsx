/** Kerangka halaman yang langsung tampil selama data dashboard masih diambil. */
export default function DashboardSkeleton({ sidebar = false }: { sidebar?: boolean }) {
    return (
        <div className="flex min-h-screen w-full bg-[#0c0a0f] pt-20" role="status" aria-label="Loading">
            {sidebar && (
                <div className="hidden w-64 shrink-0 animate-pulse space-y-3 border-r border-neutral-900 p-4 md:block">
                    <div className="h-12 rounded-lg bg-white/10" />
                    {Array.from({ length: 7 }, (_, i) => <div key={i} className="h-9 rounded-lg bg-white/5" />)}
                </div>
            )}
            <div className="flex-1 animate-pulse space-y-6 bg-[#09070c] p-6 md:p-8">
                <div className="h-8 w-56 max-w-full rounded-lg bg-white/10" />
                <div className="h-4 w-96 max-w-full rounded bg-white/5" />
                <div className="grid gap-4 md:grid-cols-2">
                    {Array.from({ length: 4 }, (_, i) => <div key={i} className="h-40 rounded-xl border border-white/5 bg-white/5" />)}
                </div>
            </div>
        </div>
    );
}
