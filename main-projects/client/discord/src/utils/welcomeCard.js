const { createCanvas, loadImage } = require("@napi-rs/canvas");
const { isPublicHttpUrl } = require("./urlGuard");

/**
 * Generator gambar Welcome/Goodbye "Card" mode - SEBELUMNYA (bug) mode ini
 * malah dirender sebagai Discord Embed (lihat welcomeHandler.js versi lama).
 * Padahal "Attachment Image Card" itu maksudnya benar-benar attachment
 * gambar (di-generate lewat Canvas, ditulisin teks di atasnya), BUKAN embed -
 * dua konsep yang beda total di Discord. Modul ini gantiin bagian itu: render
 * background (atau warna solid #313338 kalau nggak ada background) + overlay
 * gelap + Main Text (bold) + Subtext (mono) di tengah, PERSIS niat visual
 * dari live preview dashboard (lihat Component.tsx bagian
 * `messageType === "card"`), lalu di-export jadi PNG buffer buat di-attach.
 */

const CARD_WIDTH = 1000;
const CARD_HEIGHT = 300;
const CORNER_RADIUS = 32;
const FALLBACK_BG_COLOR = "#313338"; // sama persis kayak bg-[#313338] di preview dashboard kalau nggak ada background
const BG_LOAD_TIMEOUT_MS = 8000;

/**
 * loadImage() dari @napi-rs/canvas TIDAK punya timeout bawaan sama sekali
 * buat sumber http(s) (lihat source-nya: cuma pasang `.on('error', reject)`,
 * nggak ada handling `timeout` di request-nya) - kalau host CDN-nya nggak
 * bisa dijangkau SAMA SEKALI dari container bot ini (misal beda
 * network/firewall/DNS gagal resolve), request bisa nge-hang lama sebelum
 * akhirnya reject (atau malah nggak reject-reject, tergantung Node & OS
 * punya TCP timeout default berapa) - bikin proses generate card ketahan.
 * Wrapper ini maksa timeout sendiri biar fallback ke warna solid TETAP
 * cepat & pasti jalan, bukan nge-hang nunggu network yang nggak bakal
 * pernah connect.
 */
const MAX_BG_BYTES = 5 * 1024 * 1024;

/**
 * Unduh sendiri (bukan loadImage(url)) supaya URL luar bisa dicek: tidak boleh
 * ke jaringan internal (termasuk lewat redirect) dan ukurannya dibatasi.
 */
async function loadBackground({ url, internal }, timeoutMs = BG_LOAD_TIMEOUT_MS) {
    const signal = AbortSignal.timeout(timeoutMs);
    let current = url;
    for (let hop = 0; hop < 4; hop++) {
        if (!internal && !(await isPublicHttpUrl(current))) throw new Error("URL tidak diizinkan");
        const response = await fetch(current, { redirect: "manual", signal });
        if (response.status >= 300 && response.status < 400 && response.headers.get("location")) {
            current = new URL(response.headers.get("location"), current).toString();
            continue;
        }
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const chunks = [];
        let size = 0;
        for await (const chunk of response.body) {
            size += chunk.length;
            if (size > MAX_BG_BYTES) throw new Error("Gambar terlalu besar");
            chunks.push(chunk);
        }
        return loadImage(Buffer.concat(chunks));
    }
    throw new Error("Terlalu banyak redirect");
}

function tracePath(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + width, y, x + width, y + height, radius);
    ctx.arcTo(x + width, y + height, x, y + height, radius);
    ctx.arcTo(x, y + height, x, y, radius);
    ctx.arcTo(x, y, x + width, y, radius);
    ctx.closePath();
}

/** Gambar image dengan fit "cover" (isi penuh, crop tengah) - mimic CSS `bg-cover bg-center`. */
function drawImageCover(ctx, img, x, y, width, height) {
    const imgRatio = img.width / img.height;
    const boxRatio = width / height;

    let sx, sy, sWidth, sHeight;
    if (imgRatio > boxRatio) {
        sHeight = img.height;
        sWidth = sHeight * boxRatio;
        sx = (img.width - sWidth) / 2;
        sy = 0;
    } else {
        sWidth = img.width;
        sHeight = sWidth / boxRatio;
        sx = 0;
        sy = (img.height - sHeight) / 2;
    }
    ctx.drawImage(img, sx, sy, sWidth, sHeight, x, y, width, height);
}

/** Potong teks + tambah "…" kalau kepanjangan - mimic class `truncate` di preview. */
function truncateToWidth(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;

    let truncated = text;
    while (truncated.length > 0 && ctx.measureText(truncated + "…").width > maxWidth) {
        truncated = truncated.slice(0, -1);
    }
    return truncated.length > 0 ? truncated + "…" : "";
}

/**
 * @param {object} options
 * @param {{url: string, internal: boolean}|null} options.background  Hasil resolveImageSource(); null = warna solid.
 * @param {string} options.mainText        Teks utama (bold, di atas).
 * @param {string} options.subtext         Subteks (monospace, di bawah main text).
 * @param {string} options.textColor       Warna Main Text (hex).
 * @param {string} options.subtextColor    Warna Subtext (hex).
 * @returns {Promise<Buffer>} PNG buffer siap di-attach.
 */
async function generateCardImage({ background, mainText, subtext, textColor, subtextColor }) {
    let canvas, ctx;
    try {
        canvas = createCanvas(CARD_WIDTH, CARD_HEIGHT);
        ctx = canvas.getContext("2d");
    } catch (error) {
        // Kalau createCanvas() sendiri yang gagal, hampir pasti native
        // binding @napi-rs/canvas nggak ke-load dengan benar (platform/arch
        // container nggak cocok sama binary yang ke-install, atau optional
        // dependency-nya nggak ke-resolve pas npm install/ci) - BUKAN
        // masalah di logic generate gambar. Re-throw dengan konteks jelas
        // biar log-nya langsung ngasih tau ini tahap mana yang gagal.
        error.message = `[createCanvas] ${error.message}`;
        throw error;
    }

    // Clip rounded-rect dulu SEBELUM gambar apa pun - biar background/overlay
    // ikut kepotong sudutnya, bukan cuma border doang.
    tracePath(ctx, 0, 0, CARD_WIDTH, CARD_HEIGHT, CORNER_RADIUS);
    ctx.clip();

    // Background: gambar (cover-fit) kalau ada, kalau nggak/gagal dimuat -> solid color (SESUAI PERMINTAAN).
    let bgDrawn = false;
    if (background) {
        try {
            const img = await loadBackground(background);
            drawImageCover(ctx, img, 0, 0, CARD_WIDTH, CARD_HEIGHT);
            bgDrawn = true;
        } catch (error) {
            // Log SELENGKAP mungkin (URL yang dicoba + detail error asli, bukan
            // cuma .message) - kalau ini masih kejadian, penyebab paling umum:
            // (1) CDN_DOMAIN (env discord bot) nunjuk ke host yang TIDAK BISA
            //     dijangkau dari container bot ini (mis. "localhost" - di
            //     dalam container itu nunjuk ke container itu sendiri, BUKAN
            //     host CDN/MinIO-nya - lihat mediaUrl.js), beda dari
            //     CDN_DOMAIN yang browser user pakai (yang jalan di mesin
            //     lain/luar container).
            // (2) Bucket/object belum public-read di MinIO (403).
            // (3) Container bot ini memang sengaja dibatasi TANPA akses
            //     internet umum (lihat proxy-gateway-discord yang dipakai
            //     lavalink-discord buat egress terbatas) - kalau CDN_DOMAIN
            //     itu domain publik di internet (bukan service internal di
            //     docker network yang sama), request ini bisa nggak pernah
            //     nyampe.
            console.log(`[WELCOME][CARD] Gagal load background image dari "${background.url}", fallback ke warna solid:`, error.message);
        }
    }
    if (!bgDrawn) {
        ctx.fillStyle = FALLBACK_BG_COLOR;
        ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
    }

    // Overlay gelap - mimic `bg-black/60` di preview (biar teks tetap kebaca
    // di atas background apa pun, terutama background terang/ramai).
    ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

    const centerX = CARD_WIDTH / 2;
    const maxTextWidth = CARD_WIDTH - 120; // padding kiri-kanan, mimic `p-4` + biar nggak mepet tepi

    const hasMain = !!(mainText && mainText.trim());
    const hasSub = !!(subtext && subtext.trim());

    // Drop shadow tipis di teks - mimic `drop-shadow-md` / `drop-shadow` di preview.
    ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;

    // Posisi vertikal: kalau dua-duanya ada, di-stack & center bareng
    // (mimic `items-center justify-center` di container preview).
    let mainY = CARD_HEIGHT / 2;
    if (hasMain && hasSub) {
        mainY = CARD_HEIGHT / 2 - 18;
    }

    if (hasMain) {
        try {
            ctx.font = "bold 44px 'DejaVu Sans'"; // mimic font-extrabold (sans, bold)
            ctx.fillStyle = textColor || "#ffffff";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            const rendered = truncateToWidth(ctx, mainText.trim(), maxTextWidth);
            ctx.fillText(rendered, centerX, mainY);
        } catch (error) {
            error.message = `[drawMainText] ${error.message}`;
            throw error;
        }
    }

    if (hasSub) {
        try {
            ctx.font = "24px 'DejaVu Sans Mono'"; // mimic font-mono
            ctx.fillStyle = subtextColor || "#c084fc";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            const subY = hasMain ? mainY + 52 : CARD_HEIGHT / 2;
            const rendered = truncateToWidth(ctx, subtext.trim(), maxTextWidth);
            ctx.fillText(rendered, centerX, subY);
        } catch (error) {
            error.message = `[drawSubtext] ${error.message}`;
            throw error;
        }
    }

    try {
        return await canvas.encode("png");
    } catch (error) {
        error.message = `[encodePNG] ${error.message}`;
        throw error;
    }
}

module.exports = { generateCardImage };
