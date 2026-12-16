"use server"

import { api, getSessionToken } from "@/lib/api";

/**
 * Simpan daftar minigame yang di-NONAKTIFKAN untuk 1 guild ini.
 *
 * Sengaja cuma kirim `disabledGameIds` (bukan seluruh array HardcodedGame),
 * karena katalog minigame (nama/deskripsi/icon/banner/tipe) itu hardcode di
 * frontend & bot Discord - backend cuma perlu tahu SATU hal per guild: game
 * mana yang di-off-kan admin server itu. Ini juga bikin data di Postgres
 * nggak perlu ikut berubah tiap kali katalog hardcode di-update (nambah
 * game baru / ganti deskripsi, dst).
 */
export async function saveMiniGamesConfiguration(guildId: string, disabledGameIds: string[]) {
    const token = await getSessionToken();
    if (!token) throw new Error("Sesi tidak ditemukan, silakan login ulang.");
    await api.saveMinigames(token, guildId, { disabledGames: disabledGameIds });
}
