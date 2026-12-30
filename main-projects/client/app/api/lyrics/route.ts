import { NextRequest, NextResponse } from "next/server";

function cleanTitle(raw: string): string {
    return raw
        .replace(/\(.*?(official|video|audio|lyrics?|mv|m\/v|hd|4k|visualizer|remaster|live|feat\.?|ft\.?).*?\)/gi, "")
        .replace(/\[.*?(official|video|audio|lyrics?|mv|m\/v|hd|4k|visualizer|remaster|live|feat\.?|ft\.?).*?\]/gi, "")
        .replace(/\b(feat\.?|ft\.?)\s+[^-|()\[\]]+/gi, "")
        .replace(/\s*\|\s*.*$/, "")
        .replace(/\s{2,}/g, " ")
        .trim();
}

function cleanArtist(raw: string): string {
    return raw
        .replace(/\s*-\s*topic$/i, "")
        .replace(/\b(vevo|official|music)\b/gi, "")
        .replace(/\s{2,}/g, " ")
        .trim();
}

interface LrcLibTrack {
    id?: number;
    trackName?: string;
    artistName?: string;
    duration?: number;
    syncedLyrics?: string | null;
    plainLyrics?: string | null;
}

export async function GET(req: NextRequest) {
    const rawTitle = (req.nextUrl.searchParams.get("title") || "").trim();
    const rawArtist = (req.nextUrl.searchParams.get("artist") || "").trim();
    const durationMs = Number(req.nextUrl.searchParams.get("duration") || "0");
    const durationSec = durationMs > 0 ? Math.round(durationMs / 1000) : 0;

    if (!rawTitle) {
        return NextResponse.json({ found: false, syncedLyrics: null, plainLyrics: null });
    }

    const title = cleanTitle(rawTitle) || rawTitle;
    const artist = cleanArtist(rawArtist);

    // Beberapa video YouTube pakai format "Artist - Song Title"
    let searchTitle = title;
    let searchArtist = artist;
    if (title.includes(" - ")) {
        const [left, ...rest] = title.split(" - ");
        const right = rest.join(" - ").trim();
        if (left.trim() && right) {
            searchArtist = left.trim();
            searchTitle = right;
        }
    }

    const headers = {
        "User-Agent": "GlitchtrapMusicBot/1.0 (https://glitchtrapbot.xyz)"
    };

    try {
        // 1. Exact match via /api/get
        if (searchArtist) {
            const getUrl = new URL("https://lrclib.net/api/get");
            getUrl.searchParams.set("track_name", searchTitle);
            getUrl.searchParams.set("artist_name", searchArtist);
            if (durationSec > 0) getUrl.searchParams.set("duration", String(durationSec));

            const exactRes = await fetch(getUrl.toString(), {
                headers,
                next: { revalidate: 3600 }
            });
            if (exactRes.ok) {
                const exactData: LrcLibTrack = await exactRes.json();
                if (exactData?.syncedLyrics || exactData?.plainLyrics) {
                    return NextResponse.json({
                        found: true,
                        syncedLyrics: exactData.syncedLyrics || null,
                        plainLyrics: exactData.plainLyrics || null,
                        trackName: exactData.trackName || searchTitle,
                        artistName: exactData.artistName || searchArtist
                    });
                }
            }
        }

        // 2. Fallback search via /api/search
        const query = searchArtist ? `${searchArtist} ${searchTitle}` : searchTitle;
        const searchUrl = new URL("https://lrclib.net/api/search");
        searchUrl.searchParams.set("q", query);

        const searchRes = await fetch(searchUrl.toString(), {
            headers,
            next: { revalidate: 3600 }
        });
        if (!searchRes.ok) {
            return NextResponse.json({ found: false, syncedLyrics: null, plainLyrics: null });
        }

        const candidates: LrcLibTrack[] = await searchRes.json();
        if (!Array.isArray(candidates) || candidates.length === 0) {
            return NextResponse.json({ found: false, syncedLyrics: null, plainLyrics: null });
        }

        // Prioritaskan yang punya syncedLyrics & durasi paling dekat
        const withLyrics = candidates.filter((c) => c.syncedLyrics || c.plainLyrics);
        if (withLyrics.length === 0) {
            return NextResponse.json({ found: false, syncedLyrics: null, plainLyrics: null });
        }

        withLyrics.sort((a, b) => {
            const aSynced = a.syncedLyrics ? 0 : 1;
            const bSynced = b.syncedLyrics ? 0 : 1;
            if (aSynced !== bSynced) return aSynced - bSynced;
            if (durationSec > 0) {
                const aDiff = Math.abs((a.duration || 0) - durationSec);
                const bDiff = Math.abs((b.duration || 0) - durationSec);
                return aDiff - bDiff;
            }
            return 0;
        });

        const best = withLyrics[0];
        return NextResponse.json({
            found: true,
            syncedLyrics: best.syncedLyrics || null,
            plainLyrics: best.plainLyrics || null,
            trackName: best.trackName || searchTitle,
            artistName: best.artistName || searchArtist
        });
    } catch {
        return NextResponse.json({ found: false, syncedLyrics: null, plainLyrics: null });
    }
}
