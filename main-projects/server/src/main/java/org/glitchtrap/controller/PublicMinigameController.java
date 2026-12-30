package org.glitchtrap.controller;

import org.glitchtrap.model.Configuration;
import org.glitchtrap.service.ConfigurationService;
import org.glitchtrap.service.MinigameService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Endpoint PUBLIK - dipakai halaman /minigames/:id/:gameId (bisa diakses
 * siapapun, bahkan yang belum login), untuk mengecek status aktif modul
 * minigames_enabled di Core Settings serta daftar game yang di-disable per guild.
 */
@RestController
@RequestMapping("api/v1/public/minigames")
public class PublicMinigameController {

    private final MinigameService minigameService;
    private final ConfigurationService configurationService;

    public PublicMinigameController(MinigameService minigameService, ConfigurationService configurationService) {
        this.minigameService = minigameService;
        this.configurationService = configurationService;
    }

    @GetMapping("{id}")
    public ResponseEntity<?> getPublicMinigameStatus(@PathVariable("id") String guildId) {
        List<String> disabledGames = minigameService.getDisabledGames(guildId);
        Configuration config = configurationService.getOrCreateConfig(guildId);
        boolean minigamesEnabled = config != null && config.getSettings() != null
                && Boolean.TRUE.equals(config.getSettings().get("minigames_enabled"));

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("guildId", guildId);
        response.put("minigamesEnabled", minigamesEnabled);
        response.put("disabledGames", disabledGames);
        return ResponseEntity.ok(response);
    }
}
