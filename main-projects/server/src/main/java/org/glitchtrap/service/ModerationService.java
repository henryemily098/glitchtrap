package org.glitchtrap.service;

import org.glitchtrap.model.Badwords;
import org.glitchtrap.model.ModerationConfig;
import org.glitchtrap.model.Punishment;
import org.glitchtrap.repository.BadwordsRepo;
import org.glitchtrap.repository.ModerationRepo;
import org.glitchtrap.repository.PunishmentRepo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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
        badwordsRepo.deleteByGuildId(guildId);
        if (rawBadwords != null && !rawBadwords.isEmpty()) {
            List<Badwords> newBadwordsList = rawBadwords.stream()
                    .map(word -> new Badwords(guildId, word))
                    .collect(Collectors.toList());

            badwordsRepo.saveAll(newBadwordsList);
        }
        return getBadwordsByGuild(guildId);
    }

    @Transactional(readOnly = true)
    public List<Punishment> getPunishmentsByGuild(String guildId) {
        return punishmentRepo.findByGuildIdOrderByWarningCountAsc(guildId);
    }

    @Transactional
    public List<Punishment> savePunishments(String guildId, List<Map<String, Object>> rawPunishments) {
        punishmentRepo.deleteByGuildId(guildId);
        if (rawPunishments != null && !rawPunishments.isEmpty()) {
            List<Punishment> newPunishmentsList = rawPunishments.stream().map(p -> {
                Integer warningCount = (Integer) p.get("warningCount");
                String actionStr = (String) p.get("action");
                Number duration = (Number) p.get("duration");

                Punishment.PunishAction action = Punishment.PunishAction.valueOf(actionStr.toUpperCase());
                Long finalDuration = (action == Punishment.PunishAction.TIMEOUT && duration != null) ? duration.longValue() : null;

                return new Punishment(guildId, warningCount, action, finalDuration);
            }).collect(Collectors.toList());
            punishmentRepo.saveAll(newPunishmentsList);
        }
        List<Punishment> result = getPunishmentsByGuild(guildId);

        // Cache dalam bentuk sederhana (bukan entity JPA) - bot cuma butuh
        // warningCount/action/duration, nggak perlu field lain kayak id/createdAt.
        List<Map<String, Object>> cachePayload = result.stream().map(p -> {
            Map<String, Object> m = new HashMap<>();
            m.put("warningCount", p.getWarningCount());
            m.put("action", p.getAction().name());
            m.put("duration", p.getDuration());
            return m;
        }).collect(Collectors.toList());
        guildCacheService.put(GuildCacheService.PUNISHMENTS_PREFIX, guildId, cachePayload);

        return result;
    }
}
