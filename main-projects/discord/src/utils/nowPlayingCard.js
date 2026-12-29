const { createCanvas, loadImage } = require("@napi-rs/canvas");
const { isPublicHttpUrl } = require("./urlGuard");

const CARD_WIDTH = 1000;
const CARD_HEIGHT = 380;
const CORNER_RADIUS = 24;
const ART_LOAD_TIMEOUT_MS = 2500;
const MAX_ART_BYTES = 3 * 1024 * 1024;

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

function drawBadge(ctx, x, y, label, { bg, border, textColor, font = "bold 12px monospace", height = 26, padX = 12 }) {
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
    if (!url || typeof url !== "string") return null;
    try {
        const signal = AbortSignal.timeout(ART_LOAD_TIMEOUT_MS);
        let current = url;
        for (let hop = 0; hop < 4; hop++) {
            if (!(await isPublicHttpUrl(current))) return null;
            const res = await fetch(current, { redirect: "manual", signal });
            if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
                current = new URL(res.headers.get("location"), current).toString();
                continue;
            }
            if (!res.ok) return null;
            const chunks = [];
            let size = 0;
            for await (const chunk of res.body) {
                size += chunk.length;
                if (size > MAX_ART_BYTES) return null;
                chunks.push(chunk);
            }
            return await loadImage(Buffer.concat(chunks));
        }
        return null;
    } catch {
        return null;
    }
}

/**
 * Render kartu PNG "Now Playing" mengikuti style gelap frontend (MusicPlayer.tsx).
 * Menampilkan info lagu yang sedang diputar + footer lagu berikutnya & jumlah queue.
 */
async function generateNowPlayingCard({
    title,
    artist,
    artworkUrl,
    position = 0,
    duration = 0,
    volume = 100,
    loopMode = "off",
    paused = false,
    requestedBy = "Unknown",
    nextTrack = null,
    queueCount = 0,
    lang = "id"
}) {
    const isId = lang === "id";
    const canvas = createCanvas(CARD_WIDTH, CARD_HEIGHT);
    const ctx = canvas.getContext("2d");

    const artwork = await fetchArtwork(artworkUrl);

    // Clip kartu rounded
    ctx.save();
    traceRoundedRect(ctx, 0, 0, CARD_WIDTH, CARD_HEIGHT, CORNER_RADIUS);
    ctx.clip();

    // Base background (#0c0a0f seperti frontend)
    ctx.fillStyle = "#0c0a0f";
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

    // Ambient tint tipis dari cover lagu di belakang
    if (artwork) {
        ctx.save();
        ctx.globalAlpha = 0.14;
        drawImageCover(ctx, artwork, -40, -40, CARD_WIDTH + 80, CARD_HEIGHT + 80);
        ctx.restore();
    }

    // Gradient gelap + subtle red/purple glow ala dashboard Glitchtrap
    const bgGrad = ctx.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT);
    bgGrad.addColorStop(0, "rgba(12, 10, 15, 0.90)");
    bgGrad.addColorStop(0.55, "rgba(12, 10, 15, 0.93)");
    bgGrad.addColorStop(1, "rgba(9, 7, 12, 0.97)");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

    const redGlow = ctx.createRadialGradient(130, 135, 10, 130, 135, 290);
    redGlow.addColorStop(0, "rgba(220, 38, 38, 0.16)");
    redGlow.addColorStop(1, "rgba(220, 38, 38, 0)");
    ctx.fillStyle = redGlow;
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

    const purpleGlow = ctx.createRadialGradient(890, 90, 10, 890, 90, 260);
    purpleGlow.addColorStop(0, "rgba(147, 51, 234, 0.10)");
    purpleGlow.addColorStop(1, "rgba(147, 51, 234, 0)");
    ctx.fillStyle = purpleGlow;
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

    // Panel dalam subtle (mirip p-6 bg-neutral-900/30)
    const artSize = 176;
    const artX = 44;
    const artY = 44;

    // Thumbnail album art
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    traceRoundedRect(ctx, artX, artY, artSize, artSize, 16);
    ctx.fillStyle = "#17131c";
    ctx.fill();
    ctx.restore();

    ctx.save();
    traceRoundedRect(ctx, artX, artY, artSize, artSize, 16);
    ctx.clip();
    if (artwork) {
        drawImageCover(ctx, artwork, artX, artY, artSize, artSize);
    } else {
        ctx.fillStyle = "#14101a";
        ctx.fillRect(artX, artY, artSize, artSize);
        ctx.fillStyle = "#ef4444";
        ctx.font = "bold 56px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("♪", artX + artSize / 2, artY + artSize / 2 + 2);
        ctx.textAlign = "left";
    }
    ctx.restore();

    traceRoundedRect(ctx, artX, artY, artSize, artSize, 16);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Kolom kanan
    const contentX = artX + artSize + 38;
    const contentWidth = CARD_WIDTH - contentX - 44;

    // Baris badge (NOW PLAYING, Status, VOL, LOOP)
    let badgeX = contentX;
    const badgeY = artY + 2;

    badgeX += drawBadge(ctx, badgeX, badgeY, isId ? "SEDANG DIPUTAR" : "NOW PLAYING", {
        bg: "rgba(69, 10, 10, 0.55)",
        border: "rgba(153, 27, 27, 0.7)",
        textColor: "#f87171"
    }) + 10;

    badgeX += drawBadge(ctx, badgeX, badgeY, paused ? (isId ? "DIJEDA" : "PAUSED") : (isId ? "LIVE" : "PLAYING"), {
        bg: paused ? "rgba(120, 53, 15, 0.45)" : "rgba(6, 78, 59, 0.45)",
        border: paused ? "rgba(245, 158, 11, 0.55)" : "rgba(16, 185, 129, 0.55)",
        textColor: paused ? "#fcd34d" : "#34d399"
    }) + 10;

    badgeX += drawBadge(ctx, badgeX, badgeY, `VOL ${volume}%`, {
        bg: "rgba(23, 23, 23, 0.85)",
        border: "rgba(64, 64, 64, 0.7)",
        textColor: "#d1d5db"
    }) + 10;

    const normalizedLoop = ["off", "queue", "track"].includes(loopMode) ? loopMode : "off";
    const loopLabel =
        normalizedLoop === "track"
            ? (isId ? "LOOP: 1 LAGU" : "LOOP: TRACK")
            : normalizedLoop === "queue"
            ? (isId ? "LOOP: ANTREAN" : "LOOP: QUEUE")
            : (isId ? "LOOP: MATI" : "LOOP: OFF");
    drawBadge(ctx, badgeX, badgeY, loopLabel, {
        bg:
            normalizedLoop === "track"
                ? "rgba(120, 53, 15, 0.50)"
                : normalizedLoop === "queue"
                ? "rgba(69, 10, 10, 0.55)"
                : "rgba(23, 23, 23, 0.85)",
        border:
            normalizedLoop === "track"
                ? "rgba(245, 158, 11, 0.65)"
                : normalizedLoop === "queue"
                ? "rgba(239, 68, 68, 0.65)"
                : "rgba(64, 64, 64, 0.7)",
        textColor:
            normalizedLoop === "track"
                ? "#fcd34d"
                : normalizedLoop === "queue"
                ? "#f87171"
                : "#9ca3af"
    });

    // Judul lagu
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 34px sans-serif";
    ctx.fillText(truncateText(ctx, title || "Unknown Title", contentWidth), contentX, badgeY + 76);

    // Nama artis
    ctx.fillStyle = "#9ca3af";
    ctx.font = "20px sans-serif";
    ctx.fillText(truncateText(ctx, artist || "Unknown Artist", contentWidth), contentX, badgeY + 110);

    // Requested by
    ctx.fillStyle = "#6b7280";
    ctx.font = "14px monospace";
    const reqLabel = isId ? "Diminta oleh: " : "Requested by: ";
    const reqPrefixW = ctx.measureText(reqLabel).width;
    ctx.fillText(reqLabel, contentX, badgeY + 146);
    ctx.fillStyle = "#e5e7eb";
    ctx.fillText(truncateText(ctx, requestedBy || "Unknown", contentWidth - reqPrefixW), contentX + reqPrefixW, badgeY + 146);

    // Progress bar (di bawah area artwork & teks)
    const barX = artX;
    const barWidth = CARD_WIDTH - artX * 2;
    const barY = 262;
    const barHeight = 8;

    const clampedPos = Math.max(0, Math.min(position || 0, duration || 0));
    const ratio = duration > 0 ? clampedPos / duration : 0;

    // Timestamp kiri & kanan
    ctx.fillStyle = "#9ca3af";
    ctx.font = "13px monospace";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(formatMs(clampedPos), barX, barY - 10);
    const totalStr = duration > 0 ? formatMs(duration) : "LIVE";
    const totalW = ctx.measureText(totalStr).width;
    ctx.fillText(totalStr, barX + barWidth - totalW, barY - 10);

    // Track bar background
    traceRoundedRect(ctx, barX, barY, barWidth, barHeight, 4);
    ctx.fillStyle = "#171717";
    ctx.fill();
    ctx.strokeStyle = "#262626";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Progress fill merah dengan glow ala MusicPlayer.tsx
    if (ratio > 0) {
        const fillWidth = Math.max(barHeight, Math.round(barWidth * ratio));
        ctx.save();
        ctx.shadowColor = "rgba(239, 68, 68, 0.7)";
        ctx.shadowBlur = 10;
        const fillGrad = ctx.createLinearGradient(barX, barY, barX + fillWidth, barY);
        fillGrad.addColorStop(0, "#dc2626");
        fillGrad.addColorStop(1, "#ef4444");
        traceRoundedRect(ctx, barX, barY, fillWidth, barHeight, 4);
        ctx.fillStyle = fillGrad;
        ctx.fill();
        ctx.restore();
    }

    // Footer strip (Next Track + Queue Count)
    const footerY = 304;
    ctx.fillStyle = "rgba(10, 8, 13, 0.88)";
    ctx.fillRect(0, footerY, CARD_WIDTH, CARD_HEIGHT - footerY);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, footerY);
    ctx.lineTo(CARD_WIDTH, footerY);
    ctx.stroke();

    const footerCenterY = footerY + (CARD_HEIGHT - footerY) / 2;

    // Kanan: Badge jumlah lagu di queue
    const queueText = isId
        ? `QUEUE: ${queueCount} LAGU`
        : `QUEUE: ${queueCount} ${queueCount === 1 ? "TRACK" : "TRACKS"}`;
    ctx.font = "bold 13px monospace";
    const queueBadgeW = ctx.measureText(queueText).width + 28;
    const queueBadgeX = CARD_WIDTH - 44 - queueBadgeW;
    drawBadge(ctx, queueBadgeX, footerCenterY - 15, queueText, {
        bg: "rgba(23, 23, 23, 0.9)",
        border: "rgba(64, 64, 64, 0.75)",
        textColor: "#e5e7eb",
        font: "bold 13px monospace",
        height: 30,
        padX: 14
    });

    // Kiri: Lagu berikutnya
    const nextBadgeW = drawBadge(ctx, artX, footerCenterY - 13, isId ? "BERIKUTNYA" : "UP NEXT", {
        bg: "rgba(88, 28, 135, 0.45)",
        border: "rgba(168, 85, 247, 0.45)",
        textColor: "#d8b4fe",
        font: "bold 11px monospace",
        height: 26,
        padX: 10
    });

    const nextTextX = artX + nextBadgeW + 14;
    const nextMaxW = queueBadgeX - nextTextX - 20;
    ctx.textBaseline = "middle";
    if (nextTrack && nextTrack.title) {
        const nextDisplay = nextTrack.artist
            ? `${nextTrack.title} — ${nextTrack.artist}`
            : nextTrack.title;
        ctx.fillStyle = "#e5e7eb";
        ctx.font = "600 15px sans-serif";
        ctx.fillText(truncateText(ctx, nextDisplay, nextMaxW), nextTextX, footerCenterY + 0.5);
    } else {
        ctx.fillStyle = "#6b7280";
        ctx.font = "italic 14px sans-serif";
        ctx.fillText(isId ? "Antrean kosong" : "Queue is empty", nextTextX, footerCenterY + 0.5);
    }

    ctx.restore();

    // Border luar kartu
    traceRoundedRect(ctx, 1, 1, CARD_WIDTH - 2, CARD_HEIGHT - 2, CORNER_RADIUS);
    ctx.strokeStyle = "#262626";
    ctx.lineWidth = 2;
    ctx.stroke();

    return canvas.toBuffer("image/png");
}

module.exports = { generateNowPlayingCard };
