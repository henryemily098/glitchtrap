import { NextRequest, NextResponse } from "next/server";

const NOISE_PARENS_REGEX =
    /\([^)]*(official|video|audio|lyrics?|mv|m\/v|hd|4k|visualizer|remaster|fnaf\d*|topic|amv|mmv|pmv|sfm|blender|gmod|animation|animated|bass\s*boost)[^)]*\)/gi;
const NOISE_BRACKETS_REGEX =
    /\[[^\]]*(official|video|audio|lyrics?|mv|m\/v|hd|4k|visualizer|remaster|fnaf\d*|topic|amv|mmv|pmv|sfm|blender|gmod|animation|animated|bass\s*boost)[^\]]*\]/gi;

const FEAT_REGEX = /\b(?:feat\.?|ft\.?|featuring)\s+([^()\[\]|–—]+)/gi;

const NOISE_ONLY_SEGMENT_REGEX =
    /^(official(\s+music|\s+lyric|\s+audio|\s+sfm|\s+animated)?\s*(video|audio|mv|m\/v|visualizer|sfm)?|lyrics?(\s+video)?|full\s*(song|version|audio|video)|out\s+now|hd|4k|remaster(ed)?|audio\s+only|music\s+video|animated(\s+music\s+video)?|sfm|amv|mmv|pmv|sub\s*indo|eng\s*sub|romaji|loop)$/i;

const DESCRIPTOR_SONG_REGEX =
    /\b(song|music\s+video|parody|tribute|theme|ost|soundtrack)\s*$/i;

const VARIANT_PATTERNS: Array<{ tag: string; regex: RegExp }> = [
    { tag: "remix", regex: /\b(remix|rmx|flip|bootleg|mashup|vip|rework|redub)\b/i },
    { tag: "sped_up", regex: /\b(sped\s*up|speed\s*up|nightcore)\b/i },
    { tag: "slowed", regex: /\b(slowed|reverb|vaporwave|daycore)\b/i },
    { tag: "acoustic", regex: /\b(acoustic|unplugged|piano\s*(ver|version)?)\b/i },
    { tag: "live", regex: /\b(live|concert|session)\b/i },
    { tag: "cover", regex: /\bcover\b/i },
    { tag: "instrumental", regex: /\b(instrumental|karaoke|off\s*vocal|minus\s*one)\b/i },
    { tag: "short", regex: /\b(short(\s*ver(sion)?)?|tv\s*size|tv\s*ver|radio\s*edit|cut\s*ver(sion)?)\b/i },
    { tag: "extended", regex: /\b(extended|long\s*ver(sion)?)\b/i },
    { tag: "metal", regex: /\b(metal|rock\s*ver(sion)?|heavy\s*metal)\b/i },
    { tag: "lofi", regex: /\b(lo[\s-]?fi)\b/i },
    { tag: "orchestral", regex: /\b(orchestral|symphonic)\b/i },
    { tag: "8bit", regex: /\b(8[\s-]?bit|chiptune)\b/i },
];

const SYNC_DURATION_TOLERANCE_SEC = 12;

function detectVariants(text: string): Set<string> {
    const found = new Set<string>();
    if (!text) return found;
    for (const { tag, regex } of VARIANT_PATTERNS) {
        if (regex.test(text)) found.add(tag);
    }
    return found;
}

function hasVariantMismatch(requested: Set<string>, candidate: Set<string>): boolean {
    if (requested.size === 0 && candidate.size === 0) return false;
    if (requested.size > 0) {
        for (const tag of requested) {
            if (candidate.has(tag)) return false;
        }
        return true;
    }
    return candidate.size > 0;
}

function isSyncTrusted(
    candidate: LrcLibTrack,
    requestedVariants: Set<string>,
    requestedQualifierTokens: string[],
    durationSec: number
): boolean {
    const candVariants = detectVariants(`${candidate.trackName || ""} ${candidate.albumName || ""}`);
    if (hasVariantMismatch(requestedVariants, candVariants)) return false;
    if (!isQualifierMatch(requestedQualifierTokens, candidate)) return false;
    if (hasExtraCandidateQualifier(requestedQualifierTokens, candidate)) return false;
    if (durationSec > 0 && typeof candidate.duration === "number" && candidate.duration > 0) {
        return Math.abs(candidate.duration - durationSec) <= SYNC_DURATION_TOLERANCE_SEC;
    }
    return true;
}

function lrcToPlain(lrc: string): string {
    return lrc
        .split(/\r?\n/)
        .map((line) => line.replace(/\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]/g, "").trim())
        .filter(Boolean)
        .join("\n");
}

const STOP_QUALIFIER_WORDS = new Set([
    "the", "a", "an", "of", "and", "or", "in", "on", "to", "for", "with", "by",
    "ver", "version", "edit", "edition", "pt", "part",
    // Kata varian generik sudah ditangani oleh VARIANT_PATTERNS (OR matching),
    // agar kombinasi seperti "(Remix/Cover)" tidak wajib cocok semua sekaligus
    "remix", "rmx", "flip", "bootleg", "mashup", "vip", "rework", "redub", "cover",
    "sped", "speed", "up", "nightcore", "slowed", "reverb", "vaporwave", "daycore",
    "acoustic", "unplugged", "piano", "live", "concert", "session",
    "instrumental", "karaoke", "off", "vocal", "minus", "one",
    "short", "tv", "size", "radio", "cut", "extended", "long",
    "metal", "rock", "heavy", "lofi", "lo", "fi", "orchestral", "symphonic", "bit", "chiptune"
]);

function extractFeaturedArtists(raw: string): string[] {
    const found: string[] = [];
    // 1. Di dalam tanda kurung/siku: `(feat. Victoria Justice)`
    const parenMatches = raw.matchAll(/[(\[]\s*(?:feat\.?|ft\.?|featuring)\s+([^)\]]+?)\s*[)\]]/gi);
    for (const m of parenMatches) {
        for (const part of m[1].split(/\s*(?:,|&|\band\b)\s*/i)) {
            const name = cleanArtist(part);
            if (name && name.length >= 2) found.push(name);
        }
    }
    // 2. Di luar tanda kurung: `What If I Call feat. Victoria Justice`
    const outerMatches = raw.matchAll(/\b(?:feat\.?|ft\.?|featuring)\s+([^()\[\]|–—-]+?)(?=\s*(?:[()\[\]|]|$))/gi);
    for (const m of outerMatches) {
        for (const part of m[1].split(/\s*(?:,|&|\band\b)\s*/i)) {
            const name = cleanArtist(part);
            if (name && name.length >= 2) found.push(name);
        }
    }
    return dedupeStrings(found);
}

function extractQualifiers(raw: string): string[] {
    const qualifiers: string[] = [];
    const matches = raw.matchAll(/[(\[]([^)\]]+)[)\]]/g);
    for (const m of matches) {
        const inner = m[1].trim();
        if (!inner) continue;
        // Abaikan jika isinya hanya tag noise (Official Video, HD, SFM, dll.) atau feat.
        if (NOISE_ONLY_SEGMENT_REGEX.test(inner)) continue;
        if (/^(?:feat\.?|ft\.?|featuring|prod\.?\s+by|prod\.?)\b/i.test(inner)) continue;
        if (/\b(official|music\s*video|lyric\s*video|audio\s*only|visualizer|sfm|amv|mmv|pmv|hd|4k|fnaf\d*|topic)\b/i.test(inner)) continue;
        qualifiers.push(inner);
    }
    return dedupeStrings(qualifiers);
}

function qualifierTokens(qualifiers: string[]): string[] {
    const tokens = new Set<string>();
    for (const q of qualifiers) {
        for (const w of normalize(q).split(" ")) {
            if (w.length >= 2 && !STOP_QUALIFIER_WORDS.has(w)) {
                tokens.add(w);
            }
        }
    }
    return Array.from(tokens);
}

function isQualifierMatch(requestedTokens: string[], candidate: LrcLibTrack): boolean {
    if (requestedTokens.length === 0) return true;
    const candHaystack = normalize(`${candidate.trackName || ""} ${candidate.albumName || ""}`);
    const candWords = new Set(candHaystack.split(" ").filter(Boolean));
    let matched = 0;
    for (const t of requestedTokens) {
        if (candWords.has(t) || candHaystack.includes(t)) matched++;
    }
    // Butuh minimal mayoritas token qualifier cocok agar edisi berbeda (mis. "Merry Christmas") tidak tertukar ke original
    return matched >= Math.ceil(requestedTokens.length * 0.6);
}

function hasExtraCandidateQualifier(requestedTokens: string[], candidate: LrcLibTrack): boolean {
    if (requestedTokens.length > 0) return false;
    const candQualifiers = extractQualifiers(candidate.trackName || "");
    return qualifierTokens(candQualifiers).length > 0;
}

function isFeaturedMatch(requestedFeatured: string[], candidate: LrcLibTrack): boolean {
    if (requestedFeatured.length === 0) return true;
    const candHaystack = normalize(`${candidate.artistName || ""} ${candidate.trackName || ""}`);
    return requestedFeatured.some((fa) => {
        const normFa = normalize(fa);
        return normFa.length >= 2 && candHaystack.includes(normFa);
    });
}

function hasExtraCandidateFeatured(requestedFeatured: string[], candidate: LrcLibTrack): boolean {
    if (requestedFeatured.length > 0) return false;
    return extractFeaturedArtists(candidate.trackName || "").length > 0;
}

function extractVariantCredits(raw: string): string[] {
    const credits: string[] = [];
    // Contoh: "(Rosie Sapphire Remix)" atau "[Living Tombstone Remix]"
    const parenMatches = raw.matchAll(/[(\[]([^)\]]+?)\s+\b(remix|rmx|flip|bootleg|cover|rework|vip)\b[^)\]]*[)\]]/gi);
    for (const m of parenMatches) {
        const name = cleanArtist(m[1]);
        if (name && name.length >= 2 && !NOISE_ONLY_SEGMENT_REGEX.test(name)) {
            credits.push(name);
        }
    }
    return credits;
}

function stripParens(raw: string): string {
    return raw
        .replace(/\([^)]*\)/g, " ")
        .replace(/\[[^\]]*\]/g, " ")
        .replace(FEAT_REGEX, " ")
        .replace(/\s{2,}/g, " ")
        .trim();
}

function stripNoiseTags(raw: string): string {
    return raw
        .replace(NOISE_PARENS_REGEX, " ")
        .replace(NOISE_BRACKETS_REGEX, " ")
        .replace(/\b(prod\.?\s+by|prod\.?)\s+[^-|()\[\]]+/gi, " ")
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
    // Contoh: `"You Can't Hide" by CK9C` atau `Afton Family Remix by Rosie Sapphire`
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
    albumName?: string;
    duration?: number;
    syncedLyrics?: string | null;
    plainLyrics?: string | null;
}

function scoreCandidate(
    candidate: LrcLibTrack,
    titleCandidates: string[],
    artistCandidates: string[],
    requestedVariants: Set<string>,
    requestedQualifierTokens: string[],
    requestedFeatured: string[],
    durationSec: number
): number {
    const candTrack = normalize(candidate.trackName || "");
    const candArtist = normalize(candidate.artistName || "");
    if (!candTrack) return -999;

    let bestTitleScore = 0;
    for (let i = 0; i < titleCandidates.length; i++) {
        const normTc = normalize(titleCandidates[i]);
        if (!normTc) continue;

        const priorityPenalty = i === 0 ? 0 : Math.min(20, i * 10);

        let rawScore = 0;
        if (candTrack === normTc) {
            rawScore = 100;
        } else {
            const dice = tokenOverlapScore(candTrack, normTc);
            rawScore = dice * 82;
            if (candTrack.length >= 4 && normTc.includes(candTrack)) {
                rawScore = Math.max(rawScore, 65 + Math.min(20, (candTrack.length / normTc.length) * 20));
            }
        }
        bestTitleScore = Math.max(bestTitleScore, rawScore - priorityPenalty);
    }

    if (bestTitleScore < 35) {
        return bestTitleScore - 100;
    }

    // 1. Skor kecocokan varian (remix / nightcore / sped up / slowed / cover / short / dll.)
    const candVariants = detectVariants(`${candidate.trackName || ""} ${candidate.albumName || ""}`);
    let variantScore = 0;
    if (hasVariantMismatch(requestedVariants, candVariants)) {
        variantScore = requestedVariants.size > 0 ? -45 : -35;
    } else if (requestedVariants.size > 0) {
        variantScore = 40;
    }

    // 2. Skor kecocokan qualifier edisi/versi di dalam tanda kurung (mis. "Merry Christmas")
    let qualifierScore = 0;
    if (requestedQualifierTokens.length > 0) {
        qualifierScore = isQualifierMatch(requestedQualifierTokens, candidate) ? 45 : -65;
    } else if (hasExtraCandidateQualifier(requestedQualifierTokens, candidate)) {
        qualifierScore = -40;
    }

    // 3. Skor kecocokan featured artist (mis. "feat. Victoria Justice")
    let featuredScore = 0;
    if (requestedFeatured.length > 0) {
        featuredScore = isFeaturedMatch(requestedFeatured, candidate) ? 45 : -40;
    } else if (hasExtraCandidateFeatured(requestedFeatured, candidate)) {
        featuredScore = -25;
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

    // 4. Kurva durasi ketat: selisih besar berarti versi potong/remix/tempo beda
    let durationScore = 0;
    if (durationSec > 0 && typeof candidate.duration === "number" && candidate.duration > 0) {
        const diff = Math.abs(candidate.duration - durationSec);
        if (diff <= 3) durationScore = 35;
        else if (diff <= 7) durationScore = 25;
        else if (diff <= SYNC_DURATION_TOLERANCE_SEC) durationScore = 12;
        else if (diff <= 20) durationScore = -10;
        else if (diff <= 35) durationScore = -35;
        else durationScore = -60;
    }

    // Synced lyrics jadi bonus hanya jika varian, qualifier edisi, dan durasi bisa dipercaya
    const syncedBonus =
        candidate.syncedLyrics &&
        isSyncTrusted(candidate, requestedVariants, requestedQualifierTokens, durationSec)
            ? 10
            : 0;

    return bestTitleScore + variantScore + qualifierScore + featuredScore + artistScore + durationScore + syncedBonus;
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

    // Deteksi varian (remix, sped up, dll.), qualifier edisi (mis. "Merry Christmas"),
    // dan featured artist (mis. "feat. Victoria Justice") sebelum tanda kurung/feat dibersihkan
    const requestedVariants = detectVariants(rawTitle);
    const variantCredits = extractVariantCredits(rawTitle);
    const requestedFeatured = extractFeaturedArtists(rawTitle);
    const requestedQualifiers = extractQualifiers(rawTitle);
    const requestedQualifierTokens = qualifierTokens(requestedQualifiers);

    const cleanedChannelArtist = cleanArtist(rawArtist);
    const cleanedNoNoise = stripNoiseTags(rawTitle) || rawTitle;
    const cleanedNoFeat = cleanedNoNoise.replace(FEAT_REGEX, " ").replace(/\s{2,}/g, " ").trim();

    // Pisahkan berdasarkan pipe `|` tanpa membuang sisi kanan
    const pipeParts = cleanedNoFeat
        .split(/\s*\|\s*/)
        .map((p) => p.trim())
        .filter((p) => p.length > 0 && !NOISE_ONLY_SEGMENT_REGEX.test(stripParens(p)));

    const highConfidenceTitles: string[] = [];
    const regularTitles: string[] = [];
    const descriptorTitles: string[] = [];
    const extractedArtists: string[] = [...variantCredits];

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

    const partsToInspect = pipeParts.length > 0 ? pipeParts : [cleanedNoFeat];

    for (const part of partsToInspect) {
        // 1. Pecah segmen hyphen (` - ` / ` – ` / ` — `) lebih dulu agar prefix artist
        //    (mis. "SayMaxWell - Afton Family (Remix/Cover)") tidak menempel di judul kandidat
        const rawSegments = part
            .split(/\s+[-–—]\s+/)
            .map((s) => s.trim())
            .filter(Boolean);

        const pushQualifiedSegment = (seg: string, target: "high" | "regular") => {
            if (requestedQualifierTokens.length > 0) {
                const withParensCleaned = stripQuotes(seg.replace(/\(\s*\)|\[\s*\]/g, " ").replace(/\s{2,}/g, " ").trim());
                if (withParensCleaned && !NOISE_ONLY_SEGMENT_REGEX.test(withParensCleaned)) {
                    highConfidenceTitles.push(withParensCleaned);
                    highConfidenceTitles.push(
                        stripQuotes(withParensCleaned.replace(/[()\[\]]/g, " ").replace(/\s{2,}/g, " ").trim())
                    );
                }
            }
            if (requestedVariants.size > 0) {
                const withVariant = stripQuotes(seg.replace(/[()\[\]]/g, " ").replace(/\s{2,}/g, " ").trim());
                if (withVariant && detectVariants(withVariant).size > 0) {
                    if (target === "high") highConfidenceTitles.push(withVariant);
                    else regularTitles.push(withVariant);
                }
            }
        };

        // 2. Cek pola `"Judul" by Artis` atau `Judul Remix by Artis`
        const byParsed = extractByPattern(part);
        if (byParsed.title && byParsed.artist) {
            classifyTitle(byParsed.title, requestedQualifierTokens.length > 0 ? "regular" : "high");
            extractedArtists.push(byParsed.artist);
        }

        // 3. Cek judul di dalam tanda kutip (mis. `"You Can't Hide"`)
        const quoted = extractQuotedTitle(part);
        if (quoted) {
            classifyTitle(quoted, "high");
        }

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
                for (const seg of [...pool.slice(1), pool[0]]) {
                    pushQualifiedSegment(seg, "high");
                    classifyTitle(seg);
                }
            } else if (pool.length === 2) {
                // "Artist - Title" -> utamakan segmen kanan sebagai judul, kiri sebagai artis
                pushQualifiedSegment(pool[1], "high");
                classifyTitle(pool[1], "high");
                pushQualifiedSegment(pool[0], "regular");
                classifyTitle(pool[0]);
                extractedArtists.push(cleanArtist(stripQuotes(stripParens(pool[0]))));
                extractedArtists.push(cleanArtist(stripQuotes(stripParens(pool[1]))));
            } else {
                for (const seg of pool) {
                    pushQualifiedSegment(seg, "high");
                    classifyTitle(seg);
                }
            }
        } else {
            pushQualifiedSegment(part, "high");
            classifyTitle(part);
        }
    }

    const rawTitleCandidates =
        highConfidenceTitles.length > 0
            ? [...highConfidenceTitles, ...regularTitles]
            : [...regularTitles, ...descriptorTitles];

    const titleCandidates = dedupeStrings(rawTitleCandidates);
    const artistCandidates = dedupeStrings([
        ...extractedArtists,
        ...(cleanedChannelArtist ? [cleanedChannelArtist] : [])
    ]);

    const primaryTitle = titleCandidates[0] || stripQuotes(stripParens(cleanedNoFeat));
    const primaryArtist = artistCandidates[0] || "";

    // 1. Coba exact match /api/get — HANYA langsung terima jika varian, qualifier edisi, & durasi cocok
    for (const candidateTitle of titleCandidates.slice(0, 4)) {
        for (const candidateArtist of artistCandidates.slice(0, 2)) {
            if (normalize(candidateTitle) === normalize(candidateArtist)) continue;
            const exact = await tryExactGet(candidateTitle, candidateArtist, durationSec);
            if (exact && isSyncTrusted(exact, requestedVariants, requestedQualifierTokens, durationSec)) {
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

    // 2. Kumpulkan hasil /api/search (terstruktur track_name + artist_name & bebas q termasuk feat.)
    const searchPromises: Promise<LrcLibTrack[]>[] = [];
    const usedQueries = new Set<string>();

    const pushSearch = (params: { q?: string; trackName?: string; artistName?: string }) => {
        const key = `${normalize(params.trackName || "")}|${normalize(params.artistName || "")}|${normalize(params.q || "")}`;
        if (usedQueries.has(key)) return;
        usedQueries.add(key);
        searchPromises.push(fetchSearchCandidates(params));
    };

    for (const tc of titleCandidates.slice(0, 4)) {
        if (primaryArtist) {
            pushSearch({ trackName: tc, artistName: primaryArtist });
        }
        pushSearch({ trackName: tc });
        pushSearch({ q: primaryArtist ? `${primaryArtist} ${tc}` : tc });
        if (requestedFeatured.length > 0) {
            const featStr = requestedFeatured.join(" ");
            pushSearch({ q: `${primaryArtist} ${tc} ${featStr}`.trim() });
        }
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
            score: scoreCandidate(
                candidate,
                titleCandidates,
                artistCandidates,
                requestedVariants,
                requestedQualifierTokens,
                requestedFeatured,
                durationSec
            )
        }))
        .sort((a, b) => b.score - a.score);

    const best = scored[0];
    if (!best || best.score < 20) {
        return NextResponse.json({ found: false, syncedLyrics: null, plainLyrics: null });
    }

    // Hard reject hanya jika edisi non-varian (mis. "Merry Christmas" vs original) bertabrakan.
    // Perbedaan format feat. artist atau label varian garis miring (mis. Remix/Cover) tetap lolos
    // selama skor, artis, dan durasinya paling cocok.
    const editionMatches =
        isQualifierMatch(requestedQualifierTokens, best.candidate) &&
        !hasExtraCandidateQualifier(requestedQualifierTokens, best.candidate);

    if (!editionMatches) {
        return NextResponse.json({ found: false, syncedLyrics: null, plainLyrics: null });
    }

    // Jika edisi sudah cocok tapi varian atau durasi berbeda jauh,
    // turunkan ke plainLyrics supaya tidak menampilkan timestamp yang meleset/ketinggalan
    const trustedSync = isSyncTrusted(best.candidate, requestedVariants, requestedQualifierTokens, durationSec);
    const syncedLyrics = trustedSync ? best.candidate.syncedLyrics || null : null;
    const plainLyrics =
        best.candidate.plainLyrics ||
        (best.candidate.syncedLyrics ? lrcToPlain(best.candidate.syncedLyrics) : null);

    if (!syncedLyrics && !plainLyrics) {
        return NextResponse.json({ found: false, syncedLyrics: null, plainLyrics: null });
    }

    return NextResponse.json({
        found: true,
        syncedLyrics,
        plainLyrics,
        trackName: best.candidate.trackName || primaryTitle,
        artistName: best.candidate.artistName || primaryArtist
    });
}
