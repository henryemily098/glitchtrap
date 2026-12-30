const { createCanvas, loadImage } = require("@napi-rs/canvas");
const { isPublicHttpUrl } = require("./urlGuard");

const CARD_WIDTH = 1000;
const HEADER_HEIGHT = 175;
const ROW_HEIGHT = 64;
const ROW_GAP = 10;
const FOOTER_HEIGHT = 60;
const PADDING_X = 36;
const CORNER_RADIUS = 24;
const ART_LOAD_TIMEOUT_MS = 2200;
const MAX_ART_BYTES = 3 * 1024 * 1024;
const MAX_ROWS = 5;

function formatMs(ms) {
    if (!ms || ms < 0) return "0:00";
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (hours > 0) {
        return `${hours}:${minutes < 10 ? "0" : ""}${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
    }
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
}

function traceRoundedRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + width, y, x + width, y + height, radius);
    ctx.arcTo(x + width, y + height, x, y + height, radius);
    ctx.arcTo(x, y + height, x, y, radius);
    ctx.arcTo(x, y, x + width, y, radius);
    ctx.closePath();
}

function drawImageCover(ctx, img, x, y, width, height) {
    const imgRatio = img.width / img.height;
    const boxRatio = width / height;
    let sx, sy, sWidth, sHeight;
    if (imgRatio > boxRatio) {
        sHeight = img.height;
        sWidth = img.height * boxRatio;
        sx = (img.width - sWidth) / 2;
        sy = 0;
    } else {
        sWidth = img.width;
        sHeight = img.width / boxRatio;
        sx = 0;
        sy = (img.height - sHeight) / 2;
    }
    ctx.drawImage(img, sx, sy, sWidth, sHeight, x, y, width, height);
}

function truncateText(ctx, text, maxWidth) {
    if (!text) return "";
    if (ctx.measureText(text).width <= maxWidth) return text;
    let trimmed = text;
    while (trimmed.length > 0 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
        trimmed = trimmed.slice(0, -1);
    }
    return `${trimmed.trimEnd()}…`;
}

function drawBadge(ctx, x, y, label, { bg, border, textColor, font = "bold 11px monospace", height = 24, padX = 10 }) {
    ctx.font = font;
    const textWidth = ctx.measureText(label).width;
    const width = textWidth + padX * 2;
    traceRoundedRect(ctx, x, y, width, height, 6);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.textBaseline = "middle";
    ctx.fillText(label, x + padX, y + height / 2 + 0.5);
    return width;
}

async function fetchArtwork(url) {
    if (!url || typeof url !== "string" || !isPublicHttpUrl(url)) return null;
    try {
        const res = await fetch(url, { signal: AbortSignal.timeout(ART_LOAD_TIMEOUT_MS) });
        if (!res.ok) return null;
        const arr = new Uint8Array(await res.arrayBuffer());
        if (arr.byteLength === 0 || arr.byteLength > MAX_ART_BYTES) return null;
        return await loadImage(Buffer.from(arr));
    } catch {
        return null;
    }
}

async function generateQueueCard({ currentTrack, tracks = [], loopMode = "off", totalCount = 0, lang = "id" }) {
    const visibleTracks = tracks.slice(0, MAX_ROWS);
    const bodyHeight = visibleTracks.length > 0
        ? visibleTracks.length * ROW_HEIGHT + (visibleTracks.length - 1) * ROW_GAP + 28
        : 92;
    const CARD_HEIGHT = HEADER_HEIGHT + bodyHeight + FOOTER_HEIGHT;

    const canvas = createCanvas(CARD_WIDTH, CARD_HEIGHT);
    const ctx = canvas.getContext("2d");

    // Fetch thumbnail secara paralel
    const [currentArt, ...rowArts] = await Promise.all([
        fetchArtwork(currentTrack?.artworkUrl),
        ...visibleTracks.map((tr) => fetchArtwork(tr.artworkUrl))
    ]);

    // Outer card background
    ctx.save();
    traceRoundedRect(ctx, 0, 0, CARD_WIDTH, CARD_HEIGHT, CORNER_RADIUS);
    ctx.clip();

    const bgGrad = ctx.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT);
    bgGrad.addColorStop(0, "#0c0a0f");
    bgGrad.addColorStop(0.55, "#09070c");
    bgGrad.addColorStop(1, "#120c18");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

    // Subtle ambient glow
    const redGlow = ctx.createRadialGradient(140, 80, 10, 140, 80, 320);
    redGlow.addColorStop(0, "rgba(239, 68, 68, 0.16)");
    redGlow.addColorStop(1, "rgba(239, 68, 68, 0)");
    ctx.fillStyle = redGlow;
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

    const purpleGlow = ctx.createRadialGradient(CARD_WIDTH - 120, CARD_HEIGHT - 80, 10, CARD_WIDTH - 120, CARD_HEIGHT - 80, 360);
    purpleGlow.addColorStop(0, "rgba(168, 85, 247, 0.12)");
    purpleGlow.addColorStop(1, "rgba(168, 85, 247, 0)");
    ctx.fillStyle = purpleGlow;
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

    // Border
    traceRoundedRect(ctx, 1, 1, CARD_WIDTH - 2, CARD_HEIGHT - 2, CORNER_RADIUS);
    ctx.strokeStyle = "rgba(38, 38, 45, 1)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Header: NOW PLAYING section
    const topLabel = lang === "id" ? "ANTREAN MUSIK" : "MUSIC QUEUE";
    const nowLabel = lang === "id" ? "SEDANG DIPUTAR" : "NOW PLAYING";
    const queueLabel = lang === "id" ? `${totalCount} DI ANTREAN` : `${totalCount} IN QUEUE`;

    const badgeW = drawBadge(ctx, PADDING_X, 24, topLabel, {
        bg: "rgba(168, 85, 247, 0.16)",
        border: "rgba(168, 85, 247, 0.45)",
        textColor: "#d8b4fe"
    });

    const countBadgeX = PADDING_X + badgeW + 10;
    const countW = drawBadge(ctx, countBadgeX, 24, queueLabel, {
        bg: "rgba(239, 68, 68, 0.14)",
        border: "rgba(239, 68, 68, 0.4)",
        textColor: "#fca5a5"
    });

    const loopColors = loopMode === "track"
        ? { bg: "rgba(245, 158, 11, 0.16)", border: "rgba(245, 158, 11, 0.5)", textColor: "#fcd34d", label: "LOOP: TRACK" }
        : loopMode === "queue"
        ? { bg: "rgba(239, 68, 68, 0.16)", border: "rgba(239, 68, 68, 0.5)", textColor: "#fca5a5", label: "LOOP: QUEUE" }
        : { bg: "rgba(23, 23, 28, 0.9)", border: "rgba(63, 63, 70, 0.7)", textColor: "#a1a1aa", label: "LOOP: OFF" };

    drawBadge(ctx, countBadgeX + countW + 10, 24, loopColors.label, loopColors);

    // Current track card box
    const npY = 62;
    const npH = 92;
    traceRoundedRect(ctx, PADDING_X, npY, CARD_WIDTH - PADDING_X * 2, npH, 14);
    ctx.fillStyle = "rgba(18, 16, 24, 0.85)";
    ctx.fill();
    ctx.strokeStyle = "rgba(239, 68, 68, 0.3)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Artwork current track
    const artSize = 68;
    const artX = PADDING_X + 12;
    const artY = npY + 12;
    ctx.save();
    traceRoundedRect(ctx, artX, artY, artSize, artSize, 10);
    ctx.clip();
    if (currentArt) {
        drawImageCover(ctx, currentArt, artX, artY, artSize, artSize);
    } else {
        ctx.fillStyle = "#18151f";
        ctx.fillRect(artX, artY, artSize, artSize);
        ctx.fillStyle = "#ef4444";
        ctx.font = "bold 24px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("♪", artX + artSize / 2, artY + artSize / 2 + 1);
        ctx.textAlign = "left";
    }
    ctx.restore();

    const textX = artX + artSize + 18;
    const rightDurX = CARD_WIDTH - PADDING_X - 18;
    const maxTitleW = rightDurX - textX - 120;

    ctx.fillStyle = "#f87171";
    ctx.font = "bold 11px monospace";
    ctx.textBaseline = "top";
    ctx.fillText(nowLabel, textX, npY + 16);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 21px sans-serif";
    ctx.fillText(truncateText(ctx, currentTrack?.title || "-", maxTitleW), textX, npY + 34);

    ctx.fillStyle = "#9ca3af";
    ctx.font = "14px sans-serif";
    const meta = currentTrack
        ? `${currentTrack.artist || "Unknown"} • ${currentTrack.requestedBy || "Unknown"}`
        : "-";
    ctx.fillText(truncateText(ctx, meta, maxTitleW), textX, npY + 62);

    if (currentTrack?.duration) {
        ctx.fillStyle = "#d1d5db";
        ctx.font = "bold 14px monospace";
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(
            `${formatMs(currentTrack.position || 0)} / ${formatMs(currentTrack.duration)}`,
            rightDurX,
            npY + npH / 2
        );
        ctx.textAlign = "left";
    }

    // Divider label
    const listStartY = HEADER_HEIGHT + 16;
    if (visibleTracks.length === 0) {
        ctx.fillStyle = "#71717a";
        ctx.font = "italic 16px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(
            lang === "id" ? "Tidak ada lagu lain di dalam antrean." : "No more tracks waiting in the queue.",
            CARD_WIDTH / 2,
            HEADER_HEIGHT + bodyHeight / 2
        );
        ctx.textAlign = "left";
    } else {
        visibleTracks.forEach((tr, idx) => {
            const ry = listStartY + idx * (ROW_HEIGHT + ROW_GAP);
            traceRoundedRect(ctx, PADDING_X, ry, CARD_WIDTH - PADDING_X * 2, ROW_HEIGHT, 12);
            ctx.fillStyle = idx % 2 === 0 ? "rgba(255, 255, 255, 0.035)" : "rgba(255, 255, 255, 0.018)";
            ctx.fill();
            ctx.strokeStyle = "rgba(38, 38, 45, 0.7)";
            ctx.lineWidth = 1;
            ctx.stroke();

            // Index badge
            ctx.fillStyle = "#a78bfa";
            ctx.font = "bold 15px monospace";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(String(idx + 1).padStart(2, "0"), PADDING_X + 28, ry + ROW_HEIGHT / 2);
            ctx.textAlign = "left";

            // Thumbnail
            const rArtSize = 44;
            const rArtX = PADDING_X + 54;
            const rArtY = ry + (ROW_HEIGHT - rArtSize) / 2;
            ctx.save();
            traceRoundedRect(ctx, rArtX, rArtY, rArtSize, rArtSize, 8);
            ctx.clip();
            const art = rowArts[idx];
            if (art) {
                drawImageCover(ctx, art, rArtX, rArtY, rArtSize, rArtSize);
            } else {
                ctx.fillStyle = "#18151f";
                ctx.fillRect(rArtX, rArtY, rArtSize, rArtSize);
                ctx.fillStyle = "#6b7280";
                ctx.font = "bold 16px sans-serif";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText("♪", rArtX + rArtSize / 2, rArtY + rArtSize / 2 + 1);
                ctx.textAlign = "left";
            }
            ctx.restore();

            const rTextX = rArtX + rArtSize + 14;
            const rMaxW = rightDurX - rTextX - 78;

            ctx.fillStyle = "#f3f4f6";
            ctx.font = "bold 16px sans-serif";
            ctx.textBaseline = "top";
            ctx.fillText(truncateText(ctx, tr.title || "Unknown", rMaxW), rTextX, ry + 13);

            ctx.fillStyle = "#9ca3af";
            ctx.font = "13px sans-serif";
            ctx.fillText(
                truncateText(ctx, `${tr.artist || "Unknown"} • ${tr.requestedBy || "Unknown"}`, rMaxW),
                rTextX,
                ry + 36
            );

            ctx.fillStyle = "#9ca3af";
            ctx.font = "13px monospace";
            ctx.textAlign = "right";
            ctx.textBaseline = "middle";
            ctx.fillText(formatMs(tr.duration || 0), rightDurX, ry + ROW_HEIGHT / 2);
            ctx.textAlign = "left";
        });
    }

    // Footer
    const footerY = CARD_HEIGHT - FOOTER_HEIGHT;
    ctx.strokeStyle = "rgba(38, 38, 45, 0.8)";
    ctx.beginPath();
    ctx.moveTo(PADDING_X, footerY);
    ctx.lineTo(CARD_WIDTH - PADDING_X, footerY);
    ctx.stroke();

    const remaining = Math.max(0, totalCount - visibleTracks.length);
    const footerLeft = remaining > 0
        ? (lang === "id" ? `+${remaining} lagu lainnya di antrean` : `+${remaining} more tracks in queue`)
        : (lang === "id" ? "Semua lagu di antrean ditampilkan" : "Showing all queued tracks");

    ctx.fillStyle = remaining > 0 ? "#c4b5fd" : "#71717a";
    ctx.font = "bold 13px sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillText(footerLeft, PADDING_X, footerY + FOOTER_HEIGHT / 2);

    ctx.fillStyle = "#52525b";
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "right";
    ctx.fillText("GLITCHTRAP AUDIO ENGINE", CARD_WIDTH - PADDING_X, footerY + FOOTER_HEIGHT / 2);
    ctx.textAlign = "left";

    ctx.restore();
    return canvas.toBuffer("image/png");
}

module.exports = { generateQueueCard };
