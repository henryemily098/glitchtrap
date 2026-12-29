package org.glitchtrap.service;

import org.glitchtrap.model.Badwords;
import org.glitchtrap.model.ModerationConfig;
import org.glitchtrap.model.Punishment;
import org.glitchtrap.repository.BadwordsRepo;
import org.glitchtrap.repository.ModerationRepo;
import org.glitchtrap.repository.PunishmentRepo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class ModerationService {

    private final ModerationRepo moderationRepo;
    private final BadwordsRepo badwordsRepo;
    private final PunishmentRepo punishmentRepo;
    private final GuildCacheService guildCacheService;

    public ModerationService(ModerationRepo moderationRepo, BadwordsRepo badwordsRepo, PunishmentRepo punishmentRepo, GuildCacheService guildCacheService) {
        this.moderationRepo = moderationRepo;
        this.badwordsRepo = badwordsRepo;
        this.punishmentRepo = punishmentRepo;
        this.guildCacheService = guildCacheService;
    }

    public ModerationConfig getOrCreateConfig(String guildId) {
        return moderationRepo.findByGuildId(guildId).orElseGet(() -> {
            Map<String, Object> defaultSettings = new HashMap<>();
            defaultSettings.put("profanity_filter", false);
            defaultSettings.put("anti_links", false);
            defaultSettings.put("anti_spam", false);
            defaultSettings.put("caps_filter", false);
            defaultSettings.put("max_caps_percentage", 50);
            defaultSettings.put("log_channel_id", "");

            ModerationConfig newConfig = new ModerationConfig(guildId, defaultSettings);
            ModerationConfig saved = moderationRepo.save(newConfig);
            guildCacheService.put(GuildCacheService.MODERATION_PREFIX, guildId, saved.getSettings());
            return saved;
        });
    }

    @Transactional
    public ModerationConfig saveConfig(String guildId, Map<String, Object> newSettings) {
        // PENTING: jangan bikin instance ModerationConfig baru lalu di-save() -
        // repo.save() pada entity yang @Id-nya manual-assigned (bukan
        // GeneratedValue) akan di-merge() oleh Hibernate, bukan persist().
        // Instance baru itu punya field koleksi (punishments/badwords) yang
        // masih null (belum pernah di-load), jadi saat di-merge ke entity
        // yang sudah managed di persistence context, referensi ke koleksi
        // persisten yang lama (yang dikelola Hibernate untuk cascade
        // "all-delete-orphan") jadi lepas -> pas flush, Hibernate nemuin
        // koleksi itu "no longer referenced by the owning entity instance"
        // dan lempar JpaSystemException.
        //
        // Fix: ambil entity yang SUDAH managed (atau baru dibuat dari awal
        // kalau memang belum ada row-nya), lalu UPDATE field yang relevan
        // di entity itu juga - field koleksi punishments/badwords tetap utuh
        // referensinya karena tidak pernah kita timpa/null-kan di sini.
        ModerationConfig config = moderationRepo.findByGuildId(guildId)
                .orElseGet(() -> new ModerationConfig(guildId, newSettings));
        config.setSettings(newSettings);

        ModerationConfig saved = moderationRepo.save(config);
        guildCacheService.put(GuildCacheService.MODERATION_PREFIX, guildId, saved.getSettings());
        return saved;
    }

    @Transactional(readOnly = true)
    public List<String> getBadwordsByGuild(String guildId) {
        return badwordsRepo.findByGuildId(guildId).stream()
                .map(Badwords::getWord)
                .collect(Collectors.toList());
    }

    @Transactional
    public List<String> saveBadwords(String guildId, List<String> rawBadwords) {
        getOrCreateConfig(guildId); // guild_badwords punya FK ke moderation_config
        badwordsRepo.deleteByGuildId(guildId);
        if (rawBadwords != null) {
            Map<String, String> unique = new LinkedHashMap<>();
            for (String raw : rawBadwords) {
                if (raw == null || raw.isBlank()) continue;
                String word = raw.trim();
                if (word.length() > 100) throw new IllegalArgumentException("Kata terlarang maksimal 100 karakter.");
                unique.putIfAbsent(word.toLowerCase(Locale.ROOT), word);
            }
            if (unique.size() > 500) throw new IllegalArgumentException("Maksimal 500 kata terlarang.");
            badwordsRepo.saveAll(unique.values().stream().map(word -> new Badwords(guildId, word)).toList());
        }
        refreshBadwordCache(guildId);
        return getBadwordsByGuild(guildId);
    }

    public void refreshBadwordCache(String guildId) {
        guildCacheService.put(GuildCacheService.BADWORDS_PREFIX, guildId,
                badwordsRepo.findByGuildId(guildId).stream().map(Badwords::getWord).toList());
    }

    @Transactional(readOnly = true)
    public List<Punishment> getPunishmentsByGuild(String guildId) {
        return punishmentRepo.findByGuildIdOrderByWarningCountAsc(guildId);
    }

    // Batas timeout Discord.
    private static final long MAX_TIMEOUT_SECONDS = 28L * 24 * 60 * 60;

    /** Ubah & validasi input dashboard. Durasi dalam DETIK; dipakai TIMEOUT dan BAN sementara. */
    private Punishment toPunishment(String guildId, Map<String, Object> raw) {
        if (!(raw.get("warningCount") instanceof Number count) || count.intValue() < 1
                || !(raw.get("action") instanceof String actionName)) {
            throw new IllegalArgumentException("Aturan hukuman tidak valid.");
        }
        Punishment.PunishAction action = Punishment.PunishAction.valueOf(actionName.toUpperCase(Locale.ROOT));
        Long duration = raw.get("duration") instanceof Number number && number.longValue() > 0 ? number.longValue() : null;
        if (action == Punishment.PunishAction.KICK) duration = null;
        if (action == Punishment.PunishAction.TIMEOUT && (duration == null || duration > MAX_TIMEOUT_SECONDS)) {
            throw new IllegalArgumentException("Durasi timeout harus antara 1 detik dan 28 hari.");
        }
        return new Punishment(guildId, count.intValue(), action, duration);
    }

    @Transactional
    public List<Punishment> savePunishments(String guildId, List<Map<String, Object>> rawPunishments) {
        List<Punishment> parsed = rawPunishments == null ? List.of()
                : rawPunishments.stream().map(p -> toPunishment(guildId, p)).toList();
        if (parsed.stream().map(Punishment::getWarningCount).distinct().count() != parsed.size()) {
            throw new IllegalArgumentException("Setiap jumlah warning hanya boleh punya satu hukuman.");
        }
        punishmentRepo.deleteByGuildId(guildId);
        punishmentRepo.saveAll(parsed);
        refreshPunishmentCache(guildId);
        return getPunishmentsByGuild(guildId);
    }

    public void refreshPunishmentCache(String guildId) {
        List<Map<String, Object>> cachePayload = punishmentRepo.findByGuildIdOrderByWarningCountAsc(guildId).stream().map(p -> {
            Map<String, Object> m = new HashMap<>();
            m.put("warningCount", p.getWarningCount());
            m.put("action", p.getAction().name());
            m.put("duration", p.getDuration());
            return m;
        }).collect(Collectors.toList());
        guildCacheService.put(GuildCacheService.PUNISHMENTS_PREFIX, guildId, cachePayload);
    }
}
