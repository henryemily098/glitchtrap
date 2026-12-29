package org.glitchtrap.service;

import org.glitchtrap.dto.LevelRoleRewardDto;
import org.glitchtrap.dto.UserLevelDto;
import org.glitchtrap.model.LevelRoleReward;
import org.glitchtrap.model.LevelingConfig;
import org.glitchtrap.model.UserLevel;
import org.glitchtrap.repository.LevelRoleRewardRepo;
import org.glitchtrap.repository.LevelingConfigRepo;
import org.glitchtrap.repository.UserLevelRepo;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class LevelingService {

    private final LevelingConfigRepo levelingConfigRepo;
    private final LevelRoleRewardRepo levelRoleRewardRepo;
    private final UserLevelRepo userLevelRepo;
    private final GuildCacheService guildCacheService;

    public LevelingService(LevelingConfigRepo levelingConfigRepo, LevelRoleRewardRepo levelRoleRewardRepo,
                            UserLevelRepo userLevelRepo, GuildCacheService guildCacheService) {
        this.levelingConfigRepo = levelingConfigRepo;
        this.levelRoleRewardRepo = levelRoleRewardRepo;
        this.userLevelRepo = userLevelRepo;
        this.guildCacheService = guildCacheService;
    }

    // ---------------------------------------------------------------
    // KURVA XP -> LEVEL
    // ---------------------------------------------------------------
    // XP yang dibutuhkan buat naik DARI `level` KE `level + 1`. Formula umum
    // dipakai bot leveling populer (progresif, makin tinggi level makin
    // banyak XP dibutuhkan) - tidak dipengaruhi xp_rate (xp_rate cuma
    // mengalikan XP yang didapat PER PESAN, bukan mengubah kurva levelnya,
    // supaya rasio antar level tetap konsisten berapapun xp_rate-nya).
    private static long xpRequiredForLevel(int level) {
        return 5L * level * level + 50L * level + 100L;
    }

    /** Total XP kumulatif yang dibutuhkan buat MENCAPAI `level` dari 0. */
    public static long totalXpForLevel(int level) {
        long total = 0;
        for (int i = 0; i < level; i++) total += xpRequiredForLevel(i);
        return total;
    }

    /** Level saat ini berdasarkan total XP yang dipunya. */
    public static int levelFromXp(long totalXp) {
        int level = 0;
        long remaining = totalXp;
        while (remaining >= xpRequiredForLevel(level)) {
            remaining -= xpRequiredForLevel(level);
            level++;
            if (level > 100000) break; // pengaman, harusnya tidak akan pernah kena
        }
        return level;
    }

    // ---------------------------------------------------------------
    // CONFIG (settings)
    // ---------------------------------------------------------------
    public LevelingConfig getOrCreateConfig(String guildId) {
        return levelingConfigRepo.findByGuildId(guildId).orElseGet(() -> {
            Map<String, Object> defaultSettings = new HashMap<>();
            defaultSettings.put("xp_rate", 1.0);
            defaultSettings.put("cooldown", 60);
            defaultSettings.put("announcement_channel", "");
            defaultSettings.put("level_up_message", "");
            defaultSettings.put("stack_roles", true);
            defaultSettings.put("blacklisted_channels", List.of());
            defaultSettings.put("blacklisted_roles", List.of());

            LevelingConfig newConfig = new LevelingConfig(guildId, defaultSettings);
            LevelingConfig saved = levelingConfigRepo.save(newConfig);
            guildCacheService.put(GuildCacheService.LEVELING_PREFIX, guildId, saved.getSettings());
            return saved;
        });
    }

    @Transactional
    public LevelingConfig saveConfig(String guildId, Map<String, Object> newSettings) {
        // Pastikan tipe angka konsisten (dashboard bisa kirim Integer/Double
        // campur tergantung JSON.stringify JS) - dinormalisasi di sini
        // supaya nilai yang dibaca bot dari cache selalu bertipe jelas.
        Map<String, Object> normalized = new HashMap<>(newSettings != null ? newSettings : Map.of());
        normalized.putIfAbsent("xp_rate", 1.0);
        normalized.putIfAbsent("cooldown", 60);
        normalized.putIfAbsent("announcement_channel", "");
        normalized.putIfAbsent("level_up_message", "");
        normalized.putIfAbsent("stack_roles", true);
        normalized.putIfAbsent("blacklisted_channels", List.of());
        normalized.putIfAbsent("blacklisted_roles", List.of());

        // PENTING: pakai entity yang sudah ke-load (bukan `new LevelingConfig(...)`
        // lalu di-save langsung). Kalau bikin instance baru dengan guildId yang
        // sudah ada di DB, save() akan jalan sebagai merge() - dan karena
        // instance baru itu field roleRewards-nya kosong/null, Hibernate akan
        // menganggap koleksi reward yang sudah ada "dilepas" dari entity ini,
        // padahal cascade-nya orphanRemoval=true - ini yang bikin exception
        // "collection ... was no longer referenced by the owning entity".
        // Dengan modifikasi entity yang sudah managed ini, roleRewards sama
        // sekali tidak tersentuh.
        LevelingConfig config = getOrCreateConfig(guildId);
        config.setSettings(normalized);
        LevelingConfig saved = levelingConfigRepo.save(config);
        guildCacheService.put(GuildCacheService.LEVELING_PREFIX, guildId, saved.getSettings());
        return saved;
    }

    // ---------------------------------------------------------------
    // ROLE REWARDS (level -> role)
    // ---------------------------------------------------------------
    @Transactional(readOnly = true)
    public List<LevelRoleReward> getRoleRewards(String guildId) {
        return levelRoleRewardRepo.findByGuildIdOrderByLevelAsc(guildId);
    }

    @Transactional
    public List<LevelRoleReward> saveRoleRewards(String guildId, List<Map<String, Object>> rawRewards) {
        // Baris leveling_config wajib ada dulu (FK), sama seperti pola
        // moderation_config -> guild_warnings/guild_punishments.
        getOrCreateConfig(guildId);
        if (rawRewards != null && rawRewards.stream().map(r -> ((Number) r.get("level")).intValue()).distinct().count() != rawRewards.size()) {
            throw new IllegalArgumentException("Setiap level hanya boleh punya satu role reward.");
        }

        levelRoleRewardRepo.deleteByGuildId(guildId);
        if (rawRewards != null && !rawRewards.isEmpty()) {
            List<LevelRoleReward> entities = rawRewards.stream()
                    .map(r -> {
                        Number levelNum = (Number) r.get("level");
                        String roleId = String.valueOf(r.get("roleId"));
                        return new LevelRoleReward(guildId, levelNum.intValue(), roleId);
                    })
                    .collect(Collectors.toList());
            levelRoleRewardRepo.saveAll(entities);
        }

        List<LevelRoleReward> result = getRoleRewards(guildId);
        refreshRewardCache(guildId);
        return result;
    }

    /** Dipakai command Discord /level-rewards-add - insert satu reward saja (bukan replace semua seperti dashboard). */
    @Transactional
    public LevelRoleReward addRoleReward(String guildId, int level, String roleId) {
        getOrCreateConfig(guildId);
        if (levelRoleRewardRepo.existsByGuildIdAndLevel(guildId, level)) return null;

        LevelRoleReward saved = levelRoleRewardRepo.save(new LevelRoleReward(guildId, level, roleId));
        refreshRewardCache(guildId);
        return saved;
    }

    /** Dipakai command Discord /level-rewards-remove. Return false kalau memang tidak ada baris buat level itu. */
    @Transactional
    public boolean removeRoleReward(String guildId, int level) {
        boolean existed = levelRoleRewardRepo.existsByGuildIdAndLevel(guildId, level);
        if (!existed) return false;

        levelRoleRewardRepo.deleteByGuildIdAndLevel(guildId, level);
        refreshRewardCache(guildId);
        return true;
    }

    public void refreshRewardCache(String guildId) {
        List<Map<String, Object>> cachePayload = getRoleRewards(guildId).stream().map(r -> {
            Map<String, Object> m = new HashMap<>();
            m.put("level", r.getLevel());
            m.put("roleId", r.getRoleId());
            return m;
        }).collect(Collectors.toList());
        guildCacheService.put(GuildCacheService.LEVEL_REWARDS_PREFIX, guildId, cachePayload);
    }

    /**
     * Resolve role apa yang harus ditambah/dicabut ketika level user berubah
     * dari oldLevel -> newLevel (bisa naik lewat gainXp, atau lompat bebas
     * lewat command admin /level-set /level-reset).
     *
     * stack_roles = true  -> role "diakumulasi": role reward manapun yang
     *   levelnya <= level user harus dipunya semua.
     * stack_roles = false -> hanya role reward TERTINGGI yang levelnya <=
     *   level user yang boleh dipunya (role tier sebelumnya dicabut).
     */
    @Transactional(readOnly = true)
    public RoleDiff resolveRoleDiff(String guildId, int oldLevel, int newLevel, boolean stackRoles) {
        List<LevelRoleReward> rewards = getRoleRewards(guildId);
        if (rewards.isEmpty() || oldLevel == newLevel) return new RoleDiff(List.of(), List.of());

        Set<String> previousDesired = desiredRoles(rewards, oldLevel, stackRoles);
        Set<String> newDesired = desiredRoles(rewards, newLevel, stackRoles);

        List<String> toAdd = newDesired.stream().filter(r -> !previousDesired.contains(r)).collect(Collectors.toList());
        List<String> toRemove = previousDesired.stream().filter(r -> !newDesired.contains(r)).collect(Collectors.toList());
        return new RoleDiff(toAdd, toRemove);
    }

    private Set<String> desiredRoles(List<LevelRoleReward> rewards, int atLevel, boolean stackRoles) {
        if (stackRoles) {
            return rewards.stream()
                    .filter(r -> r.getLevel() <= atLevel)
                    .map(LevelRoleReward::getRoleId)
                    .collect(Collectors.toCollection(HashSet::new));
        }
        // Non-stack: hanya tier tertinggi yang levelnya <= atLevel.
        return rewards.stream()
                .filter(r -> r.getLevel() <= atLevel)
                .max((a, b) -> Integer.compare(a.getLevel(), b.getLevel()))
                .map(r -> {
                    Set<String> single = new HashSet<>();
                    single.add(r.getRoleId());
                    return single;
                })
                .orElseGet(HashSet::new);
    }

    public record RoleDiff(List<String> rolesToAdd, List<String> rolesToRemove) {}

    // ---------------------------------------------------------------
    // USER XP / LEVEL
    // ---------------------------------------------------------------
    @Transactional(readOnly = true)
    public Page<UserLevel> getLeaderboardPage(String guildId, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(Sort.Direction.DESC, "xp"));
        return userLevelRepo.findByGuildIdOrderByXpDesc(guildId, pageable);
    }

    @Transactional(readOnly = true)
    public long countTrackedMembers(String guildId) {
        return userLevelRepo.countByGuildId(guildId);
    }

    @Transactional(readOnly = true)
    public UserLevelDto getUserLevelDto(String guildId, String userId) {
        return userLevelRepo.findByGuildIdAndUserId(guildId, userId)
                .map(u -> UserLevelDto.from(u, userLevelRepo.countHigherXp(guildId, u.getXp())))
                .orElse(null);
    }

    public static List<UserLevelDto> toDtoList(Page<UserLevel> page) {
        List<UserLevelDto> result = new ArrayList<>();
        long startRank = (long) page.getNumber() * page.getSize() + 1;
        List<UserLevel> content = page.getContent();
        for (int i = 0; i < content.size(); i++) {
            result.add(UserLevelDto.from(content.get(i), startRank + i));
        }
        return result;
    }

    public static List<LevelRoleRewardDto> toRewardDtoList(List<LevelRoleReward> rewards) {
        return rewards.stream().map(LevelRoleRewardDto::from).collect(Collectors.toList());
    }

    /**
     * Dipanggil bot tiap ada pesan valid (lolos cooldown & blacklist check
     * di sisi bot). xpToAdd sudah final (base xp acak * xp_rate) - dihitung
     * bot, bukan di sini, supaya nilai acaknya tidak perlu round-trip HTTP
     * ekstra buat di-generate backend.
     */
    @Transactional
    public GainXpResult gainXp(String guildId, String userId, String username, String avatarUrl, long xpToAdd) {
        LevelingConfig config = getOrCreateConfig(guildId);
        boolean stackRoles = Boolean.TRUE.equals(config.getSettings().get("stack_roles"));

        UserLevel userLevel = userLevelRepo.findForUpdate(guildId, userId)
                .orElseGet(() -> new UserLevel(guildId, userId));

        int oldLevel = userLevel.getLevel();
        long newXp = userLevel.getXp() + Math.max(xpToAdd, 0);
        int newLevel = levelFromXp(newXp);

        userLevel.setXp(newXp);
        userLevel.setLevel(newLevel);
        if (username != null) userLevel.setUsername(username);
        if (avatarUrl != null) userLevel.setAvatarUrl(avatarUrl);
        userLevelRepo.save(userLevel);

        RoleDiff roleDiff = newLevel != oldLevel
                ? resolveRoleDiff(guildId, oldLevel, newLevel, stackRoles)
                : new RoleDiff(List.of(), List.of());

        return new GainXpResult(newXp, oldLevel, newLevel, newLevel > oldLevel, roleDiff);
    }

    /** Admin: paksa set level user ke nilai tertentu (XP disamakan ke ambang minimum level itu). */
    @Transactional
    public GainXpResult setLevel(String guildId, String userId, String username, String avatarUrl, int targetLevel) {
        LevelingConfig config = getOrCreateConfig(guildId);
        boolean stackRoles = Boolean.TRUE.equals(config.getSettings().get("stack_roles"));

        UserLevel userLevel = userLevelRepo.findForUpdate(guildId, userId)
                .orElseGet(() -> new UserLevel(guildId, userId));

        int oldLevel = userLevel.getLevel();
        int clampedLevel = Math.max(targetLevel, 0);
        long newXp = totalXpForLevel(clampedLevel);

        userLevel.setXp(newXp);
        userLevel.setLevel(clampedLevel);
        if (username != null) userLevel.setUsername(username);
        if (avatarUrl != null) userLevel.setAvatarUrl(avatarUrl);
        userLevelRepo.save(userLevel);

        RoleDiff roleDiff = resolveRoleDiff(guildId, oldLevel, clampedLevel, stackRoles);
        return new GainXpResult(newXp, oldLevel, clampedLevel, clampedLevel > oldLevel, roleDiff);
    }

    /** Admin: reset total XP & level user itu ke 0. */
    @Transactional
    public GainXpResult resetLevel(String guildId, String userId) {
        return setLevel(guildId, userId, null, null, 0);
    }

    public record GainXpResult(long xp, int oldLevel, int newLevel, boolean leveledUp, RoleDiff roleDiff) {}
}
