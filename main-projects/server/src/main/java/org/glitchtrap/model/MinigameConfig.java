package org.glitchtrap.model;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.Map;

/**
 * Konfigurasi minigame PER-GUILD.
 *
 * PENTING: katalog minigame (nama, deskripsi, tipe, icon, banner) TETAP
 * hardcode di client/data/minigames.ts & discord/src/data/minigames.js -
 * TIDAK disimpan di sini. Tabel ini cuma nyimpen 1 hal: game mana yang
 * di-nonaktifkan admin untuk guild tertentu. Kalau ke depan nambah/ubah
 * minigame di katalog hardcode, tabel ini SAMA SEKALI tidak perlu disentuh.
 *
 * Bentuk `settings`: { "disabled_games": ["game-id-1", "game-id-2"] }
 * (dibungkus dalam map, bukan kolom array langsung, biar konsisten sama
 * pola Configuration/ModerationConfig/LevelingConfig yang sudah ada -
 * kemungkinan nambah setting minigame lain ke depan jadi lebih gampang
 * tanpa migration baru).
 */
@Entity
@Table(name = "minigame_config")
public class MinigameConfig {
    @Id
    @Column(name = "guild_id", unique = true, nullable = false, length = 50)
    private String guildId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "settings", columnDefinition = "jsonb")
    private Map<String, Object> settings;

    public MinigameConfig() {}

    public MinigameConfig(String guildId, Map<String, Object> settings) {
        this.guildId = guildId;
        this.settings = settings;
    }

    public String getGuildId() {
        return guildId;
    }

    public void setGuildId(String guildId) {
        this.guildId = guildId;
    }

    public Map<String, Object> getSettings() {
        return settings;
    }

    public void setSettings(Map<String, Object> settings) {
        this.settings = settings;
    }
}
