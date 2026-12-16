const { Redis } = require("ioredis");

/**
 * Kenapa 2 koneksi terpisah (publisher & subscriber)?
 * ioredis (dan Redis pada umumnya) tidak mengizinkan satu koneksi yang sedang
 * dalam mode SUBSCRIBE untuk menjalankan perintah lain (PUBLISH/SET/dll).
 * Jadi kita pisah: 1 koneksi khusus publish+cache, 1 koneksi khusus subscribe.
 * Ini pattern standar Redis pub/sub, bukan pemborosan resource.
 */

const REDIS_URL = process.env.REDIS_URL || "redis://127.0.0.1:6379";

const redisOptions = {
    // Reconnect otomatis dengan backoff, supaya kalau Redis restart sebentar
    // bot tidak mati total - cukup penting karena Redis di sini jadi tulang
    // punggung realtime pipeline (state + command).
    retryStrategy(times) {
        return Math.min(times * 200, 5000);
    },
    maxRetriesPerRequest: 3,
    lazyConnect: false
};

const publisher = new Redis(REDIS_URL, redisOptions);
const subscriber = new Redis(REDIS_URL, redisOptions);

publisher.on("error", (err) => console.log("[REDIS] Publisher error:", err.message));
subscriber.on("error", (err) => console.log("[REDIS] Subscriber error:", err.message));

publisher.on("connect", () => console.log("[REDIS] Publisher terhubung"));
subscriber.on("connect", () => console.log("[REDIS] Subscriber terhubung"));

module.exports = { publisher, subscriber };
