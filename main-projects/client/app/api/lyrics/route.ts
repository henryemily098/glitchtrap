import { NextRequest, NextResponse } from "next/server";

const NOISE_PARENS_REGEX =
    /\([^)]*(official|video|audio|lyrics?|mv|m\/v|hd|4k|visualizer|remaster|live|feat\.?|ft\.?|fnaf\d*|topic|karaoke|instrumental|amv|mmv|pmv|sfm|blender|gmod|animation|animated|sped\s*up|slowed|reverb|nightcore|bass\s*boost)[^)]*\)/gi;
const NOISE_BRACKETS_REGEX =
    /\[[^\]]*(official|video|audio|lyrics?|mv|m\/v|hd|4k|visualizer|remaster|live|feat\.?|ft\.?|fnaf\d*|topic|karaoke|instrumental|amv|mmv|pmv|sfm|blender|gmod|animation|animated|sped\s*up|slowed|reverb|nightcore|bass\s*boost)[^\]]*\]/gi;

const NOISE_ONLY_SEGMENT_REGEX =
    /^(official(\s+music|\s+lyric|\s+audio|\s+sfm|\s+animated)?\s*(video|audio|mv|m\/v|visualizer|sfm)?|lyrics?(\s+video)?|full\s*(song|version|audio|video)|out\s+now|hd|4k|remaster(ed)?|audio\s+only|music\s+video|animated(\s+music\s+video)?|sfm|amv|mmv|pmv|sub\s*indo|eng\s*sub|romaji|karaoke|instrumental|loop|extended)$/i;

const DESCRIPTOR_SONG_REGEX =
    /\b(song|music\s+video|parody|tribute|theme|ost|soundtrack|remix|cover)\s*$/i;

function stripParens(raw: string): string {
    return raw
        .replace(/\([^)]*\)/g, " ")
        .replace(/\[[^\]]*\]/g, " ")
        .replace(/\b(feat\.?|ft\.?)\s+[^-|()\[\]]+/gi, " ")
        .replace(/\s{2,}/g, " ")
        .trim();
}

function stripNoiseTags(raw: string): string {
    return raw
        .replace(NOISE_PARENS_REGEX, " ")
        .replace(NOISE_BRACKETS_REGEX, " ")
        .replace(/\b(feat\.?|ft\.?|prod\.?\s+by|prod\.?)\s+[^-|()\[\]]+/gi, " ")
        .replace(/\s{2,}/g, " ")
        .trim();
}

function stripQuotes(raw: string): string {
    return raw
        .replace(/^["“”「『]+|["“”」』]+$/g, "")
        .replace(/\s{2,}/g, " ")
        .trim();
}

function extractQuotedTitle(raw: string): string | null {
    const match = raw.match(/["“「『]([^"”」』]{2,80})["”」』]/);
    if (!match) return null;
    const candidate = stripNoiseTags(match[1]).trim();
    if (!candidate || candidate.length < 2 || NOISE_ONLY_SEGMENT_REGEX.test(candidate)) {
        return null;
    }
    return candidate;
}

function extractByPattern(raw: string): { title: string | null; artist: string | null } {
    // Contoh: `"You Can't Hide" by CK9C` atau `You Can't Hide by CK9C`
    const match = raw.match(/^\s*(.+?)\s+\bby\b\s+([^|()\[\]]+?)\s*$/i);
    if (!match) return { title: null, artist: null };

    const titlePart = stripQuotes(stripParens(match[1]));
    const artistPart = cleanArtist(stripQuotes(stripParens(match[2])));

    if (!titlePart || !artistPart || titlePart.length < 2 || artistPart.length < 2) {
        return { title: null, artist: null };
    }
    if (NOISE_ONLY_SEGMENT_REGEX.test(titlePart)) {
        return { title: null, artist: null };
    }

    return { title: titlePart, artist: artistPart };
}

function cleanArtist(raw: string): string {
    return raw
        .replace(/\s*-\s*topic$/i, "")
        .replace(/\b(vevo|official|music|channel|animations?|sfm)\b/gi, "")
        .replace(/[,&]+$/, "")
        .replace(/\s{2,}/g, " ")
        .trim();
}

function normalize(str: string): string {
    return str
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function tokenize(str: string): Set<string> {
    const tokens = normalize(str)
        .split(" ")
        .filter((w) => w.length > 0 && w !== "the" && w !== "a" && w !== "an" && w !== "song");
    return new Set(tokens);
}

function tokenOverlapScore(a: string, b: string): number {
    const setA = tokenize(a);
    const setB = tokenize(b);
    if (setA.size === 0 || setB.size === 0) return 0;

    let intersection = 0;
    for (const token of setA) {
        if (setB.has(token)) intersection++;
    }
    if (intersection === 0) return 0;

    // Dice/F1 agar judul pendek yang tepat tidak kalah oleh judul panjang
    const precision = intersection / setA.size;
    const recall = intersection / setB.size;
    return (2 * precision * recall) / (precision + recall);
}

function artistMatches(candidateArtist: string, targetArtist: string): boolean {
    const ca = normalize(candidateArtist);
    const ta = normalize(targetArtist);
    if (!ca || !ta) return false;
    return ca === ta || ca.includes(ta) || ta.includes(ca);
}

function dedupeStrings(items: string[]): string[] {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of items) {
        const trimmed = item.trim();
        const key = normalize(trimmed);
        if (!trimmed || !key || seen.has(key)) continue;
        seen.add(key);
        out.push(trimmed);
    }
    return out;
}

interface LrcLibTrack {
    id?: number;
    trackName?: string;
    artistName?: string;
    duration?: number;
    syncedLyrics?: string | null;
    plainLyrics?: string | null;
}

function scoreCandidate(
    candidate: LrcLibTrack,
    titleCandidates: string[],
    artistCandidates: string[],
    durationSec: number
): number {
    const candTrack = normalize(candidate.trackName || "");
    const candArtist = normalize(candidate.artistName || "");
    if (!candTrack) return -999;

    let bestTitleScore = 0;
    for (let i = 0; i < titleCandidates.length; i++) {
        const normTc = normalize(titleCandidates[i]);
        if (!normTc) continue;

        // Kandidat judul paling atas (mis. hasil tanda kutip / "by Artist") diberi bobot prioritas
        const priorityPenalty = i === 0 ? 0 : Math.min(20, i * 10);

        let rawScore = 0;
        if (candTrack === normTc) {
            rawScore = 100;
        } else {
            const dice = tokenOverlapScore(candTrack, normTc);
            rawScore = dice * 82;
            // Bonus bila seluruh nama lagu resmi muncul utuh dalam kandidat judul
            if (candTrack.length >= 4 && normTc.includes(candTrack)) {
                rawScore = Math.max(rawScore, 65 + Math.min(20, (candTrack.length / normTc.length) * 20));
            }
        }
        bestTitleScore = Math.max(bestTitleScore, rawScore - priorityPenalty);
    }

    // Jika tidak cocok dengan satupun kandidat judul, buang dari prioritas
    if (bestTitleScore < 35) {
        return bestTitleScore - 100;
    }

    let artistScore = 0;
    if (artistCandidates.length > 0 && candArtist) {
        for (let i = 0; i < artistCandidates.length; i++) {
            const normAc = normalize(artistCandidates[i]);
            if (!normAc) continue;
            const bonus = i === 0 ? 8 : 0;
            if (candArtist === normAc) {
                artistScore = Math.max(artistScore, 45 + bonus);
            } else if (candArtist.includes(normAc) || normAc.includes(candArtist)) {
                artistScore = Math.max(artistScore, 30 + Math.round(bonus / 2));
            }
        }
        if (artistScore === 0) {
            artistScore = -18;
        }
    }

    let durationScore = 0;
    if (durationSec > 0 && typeof candidate.duration === "number" && candidate.duration > 0) {
        const diff = Math.abs(candidate.duration - durationSec);
        if (diff <= 3) durationScore = 25;
        else if (diff <= 8) durationScore = 15;
        else if (diff <= 15) durationScore = 8;
        else if (diff <= 30) durationScore = 0;
        else if (diff > 45) durationScore = -25;
    }

    // Synced lyrics jadi tie-breaker, bukan mengalahkan lagu yang salah
    const syncedBonus = candidate.syncedLyrics ? 10 : 0;

    return bestTitleScore + artistScore + durationScore + syncedBonus;
}

const HEADERS = {
    "User-Agent": "GlitchtrapMusicBot/1.0 (https://glitchtrapbot.xyz)"
};

async function tryExactGet(
    trackName: string,
    artistName: string,
    durationSec: number
): Promise<LrcLibTrack | null> {
    if (!trackName || !artistName) return null;
    const url = new URL("https://lrclib.net/api/get");
    url.searchParams.set("track_name", trackName);
    url.searchParams.set("artist_name", artistName);
    if (durationSec > 0) url.searchParams.set("duration", String(durationSec));

    try {
        const res = await fetch(url.toString(), {
            headers: HEADERS,
            next: { revalidate: 3600 }
        });
        if (!res.ok) return null;
        const data: LrcLibTrack = await res.json();
        if (data?.syncedLyrics || data?.plainLyrics) return data;
    } catch {
        // Abaikan error per-percobaan, lanjut ke kandidat berikutnya
    }
    return null;
}

async function fetchSearchCandidates(params: { q?: string; trackName?: string; artistName?: string }): Promise<LrcLibTrack[]> {
    const url = new URL("https://lrclib.net/api/search");
    if (params.trackName) {
        url.searchParams.set("track_name", params.trackName.trim());
        if (params.artistName) {
            url.searchParams.set("artist_name", params.artistName.trim());
        }
    } else if (params.q?.trim()) {
        url.searchParams.set("q", params.q.trim());
    } else {
        return [];
    }

    try {
        const res = await fetch(url.toString(), {
            headers: HEADERS,
            next: { revalidate: 3600 }
        });
        if (!res.ok) return [];
        const data = await res.json();
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

export async function GET(req: NextRequest) {
    const rawTitle = (req.nextUrl.searchParams.get("title") || "").trim();
    const rawArtist = (req.nextUrl.searchParams.get("artist") || "").trim();
    const durationMs = Number(req.nextUrl.searchParams.get("duration") || "0");
    const durationSec = durationMs > 0 ? Math.round(durationMs / 1000) : 0;

    if (!rawTitle) {
        return NextResponse.json({ found: false, syncedLyrics: null, plainLyrics: null });
    }

    const cleanedChannelArtist = cleanArtist(rawArtist);
    const cleanedNoNoise = stripNoiseTags(rawTitle) || rawTitle;

    // Pisahkan berdasarkan pipe `|` tanpa membuang sisi kanan
    // Contoh: `FNAF SISTER LOCATION SONG | "You Can't Hide" by CK9C [Official SFM]`
    const pipeParts = cleanedNoNoise
        .split(/\s*\|\s*/)
        .map((p) => p.trim())
        .filter((p) => p.length > 0 && !NOISE_ONLY_SEGMENT_REGEX.test(stripParens(p)));

    const highConfidenceTitles: string[] = [];
    const regularTitles: string[] = [];
    const descriptorTitles: string[] = [];
    const extractedArtists: string[] = [];

    const classifyTitle = (t: string, target: "regular" | "high" = "regular") => {
        const clean = stripQuotes(stripParens(t));
        if (!clean || clean.length < 2 || NOISE_ONLY_SEGMENT_REGEX.test(clean)) return;
        if (target === "high") {
            highConfidenceTitles.push(clean);
        } else if (DESCRIPTOR_SONG_REGEX.test(clean)) {
            descriptorTitles.push(clean);
        } else {
            regularTitles.push(clean);
        }
    };

    const partsToInspect = pipeParts.length > 0 ? pipeParts : [cleanedNoNoise];

    for (const part of partsToInspect) {
        // 1. Cek pola `"Judul" by Artis` atau `Judul by Artis`
        const byParsed = extractByPattern(part);
        if (byParsed.title && byParsed.artist) {
            classifyTitle(byParsed.title, "high");
            extractedArtists.push(byParsed.artist);
        }

        // 2. Cek judul di dalam tanda kutip (mis. `"You Can't Hide"`)
        const quoted = extractQuotedTitle(part);
        if (quoted) {
            classifyTitle(quoted, "high");
        }

        // 3. Pecah segmen hyphen (` - ` / ` – ` / ` — `)
        const rawSegments = part
            .split(/\s+[-–—]\s+/)
            .map((s) => s.trim())
            .filter(Boolean);

        if (rawSegments.length >= 2) {
            const nonArtistSegments: string[] = [];
            for (const seg of rawSegments) {
                const strippedSeg = stripQuotes(stripParens(seg));
                if (cleanedChannelArtist && artistMatches(strippedSeg, cleanedChannelArtist)) {
                    extractedArtists.push(strippedSeg);
                } else {
                    nonArtistSegments.push(seg);
                }
            }

            const pool = nonArtistSegments.length > 0 ? nonArtistSegments : rawSegments;
            if (rawSegments.length >= 3) {
                // Untuk 3+ segmen: segmen tengah biasanya judul asli lagu
                for (const seg of [...pool.slice(1), pool[0]]) {
                    classifyTitle(seg);
                }
            } else if (pool.length === 2) {
                classifyTitle(pool[1]);
                classifyTitle(pool[0]);
                // Simpan kemungkinan artist bila belum ada dari pola "by"
                extractedArtists.push(cleanArtist(stripQuotes(stripParens(pool[0]))));
                extractedArtists.push(cleanArtist(stripQuotes(stripParens(pool[1]))));
            } else {
                for (const seg of pool) {
                    classifyTitle(seg);
                }
            }
        } else {
            classifyTitle(part);
        }
    }

    // Jika ada judul berkeyakinan tinggi (dari tanda kutip atau pola "by Artist"),
    // jangan pakai segmen deskriptor generik (mis. "FNAF SISTER LOCATION SONG") agar tidak nyasar ke lagu lain
    const rawTitleCandidates =
        highConfidenceTitles.length > 0
            ? [...highConfidenceTitles, ...regularTitles]
            : [...regularTitles, ...descriptorTitles];

    const titleCandidates = dedupeStrings(rawTitleCandidates);
    const artistCandidates = dedupeStrings([
        ...extractedArtists,
        ...(cleanedChannelArtist ? [cleanedChannelArtist] : [])
    ]);

    const primaryTitle = titleCandidates[0] || stripQuotes(stripParens(cleanedNoNoise));
    const primaryArtist = artistCandidates[0] || "";

    // 1. Coba exact match /api/get untuk kandidat judul & artis paling akurat
    for (const candidateTitle of titleCandidates.slice(0, 3)) {
        for (const candidateArtist of artistCandidates.slice(0, 2)) {
            if (normalize(candidateTitle) === normalize(candidateArtist)) continue;
            const exact = await tryExactGet(candidateTitle, candidateArtist, durationSec);
            if (exact) {
                return NextResponse.json({
                    found: true,
                    syncedLyrics: exact.syncedLyrics || null,
                    plainLyrics: exact.plainLyrics || null,
                    trackName: exact.trackName || candidateTitle,
                    artistName: exact.artistName || candidateArtist
                });
            }
        }
    }

    // 2. Kumpulkan hasil /api/search (terstruktur track_name + artist_name & bebas q) lalu beri skor
    const searchPromises: Promise<LrcLibTrack[]>[] = [];
    const usedTrackArtist = new Set<string>();

    for (const tc of titleCandidates.slice(0, 2)) {
        if (primaryArtist) {
            const key = `${normalize(tc)}|${normalize(primaryArtist)}`;
            if (!usedTrackArtist.has(key)) {
                usedTrackArtist.add(key);
                searchPromises.push(fetchSearchCandidates({ trackName: tc, artistName: primaryArtist }));
            }
        }
        searchPromises.push(fetchSearchCandidates({ trackName: tc }));
        searchPromises.push(fetchSearchCandidates({ q: primaryArtist ? `${primaryArtist} ${tc}` : tc }));
    }

    const resultsByKey = new Map<string, LrcLibTrack>();
    const searchBatches = await Promise.all(searchPromises);

    for (const batch of searchBatches) {
        for (const item of batch) {
            if (!item?.syncedLyrics && !item?.plainLyrics) continue;
            const key = String(item.id ?? `${item.artistName}:${item.trackName}:${item.duration}`);
            if (!resultsByKey.has(key)) {
                resultsByKey.set(key, item);
            }
        }
    }

    const allCandidates = Array.from(resultsByKey.values());
    if (allCandidates.length === 0) {
        return NextResponse.json({ found: false, syncedLyrics: null, plainLyrics: null });
    }

    const scored = allCandidates
        .map((candidate) => ({
            candidate,
            score: scoreCandidate(candidate, titleCandidates, artistCandidates, durationSec)
        }))
        .sort((a, b) => b.score - a.score);

    const best = scored[0];
    if (!best || best.score < 25) {
        return NextResponse.json({ found: false, syncedLyrics: null, plainLyrics: null });
    }

    return NextResponse.json({
        found: true,
        syncedLyrics: best.candidate.syncedLyrics || null,
        plainLyrics: best.candidate.plainLyrics || null,
        trackName: best.candidate.trackName || primaryTitle,
        artistName: best.candidate.artistName || primaryArtist
    });
}
