/**
 * Duplikat RINGAN dari kurva XP di LevelingService.java (backend adalah
 * satu-satunya source of truth untuk penyimpanan level) - dipakai di sini
 * MURNI buat tampilan kosmetik (progress bar "X/Y XP menuju level
 * berikutnya" di /rank), bukan buat menghitung level yang disimpan.
 * Kalau formula di backend berubah, sesuaikan juga di sini.
 */

function xpRequiredForLevel(level) {
    return 5 * level * level + 50 * level + 100;
}

function totalXpForLevel(level) {
    let total = 0;
    for (let i = 0; i < level; i++) total += xpRequiredForLevel(i);
    return total;
}

module.exports = { xpRequiredForLevel, totalXpForLevel };
