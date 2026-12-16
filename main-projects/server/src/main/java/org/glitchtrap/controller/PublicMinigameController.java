package org.glitchtrap.controller;

import org.glitchtrap.dto.MinigameConfigResponse;
import org.glitchtrap.service.MinigameService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Endpoint PUBLIK - dipakai halaman /minigames/:id/:gameId (bisa diakses
 * siapapun, bahkan yang belum login, sama seperti PublicLevelingController),
 * cuma buat ngecek "apakah game X di-disable admin server ini atau nggak"
 * sebelum halaman itu ngizinin orang mulai main.
 *
 * Sengaja TIDAK panggil DiscordService.getGuild() (beda dari
 * PublicLevelingController) - itu request berat ke Discord API buat ambil
 * channel/role/dst yang sama sekali nggak dibutuhkan di sini, dan
 * `disabledGames` sendiri bukan data sensitif (nggak membocorkan apapun
 * soal isi guild) - jadi ceknya cukup ringan, langsung ke DB/cache.
 */
@RestController
@RequestMapping("api/v1/public/minigames")
public class PublicMinigameController {

    private final MinigameService minigameService;

    public PublicMinigameController(MinigameService minigameService) {
        this.minigameService = minigameService;
    }

    @GetMapping("{id}")
    public ResponseEntity<?> getPublicMinigameStatus(@PathVariable("id") String guildId) {
        List<String> disabledGames = minigameService.getDisabledGames(guildId);
        return ResponseEntity.ok(new MinigameConfigResponse(guildId, disabledGames));
    }
}
