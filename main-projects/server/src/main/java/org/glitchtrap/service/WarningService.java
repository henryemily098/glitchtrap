package org.glitchtrap.service;

import org.glitchtrap.model.Warning;
import org.glitchtrap.repository.WarningRepo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class WarningService {

    private final WarningRepo warningRepo;
    private final ModerationService moderationService;

    public WarningService(WarningRepo warningRepo, ModerationService moderationService) {
        this.warningRepo = warningRepo;
        this.moderationService = moderationService;
    }

    @Transactional
    public List<Warning> addWarning(String guildId, String userId, String moderatorId, String reason) {
        // guild_warnings.guild_id FK -> moderation_config.guild_id, jadi baris
        // moderation_config-nya harus ada dulu - kalau guild ini belum pernah
        // buka tab moderasi di dashboard sama sekali, baris itu belum ada.
        moderationService.getOrCreateConfig(guildId);

        Warning warning = new Warning(guildId, userId, moderatorId, reason);
        warningRepo.save(warning);
        return getWarnings(guildId, userId);
    }

    @Transactional(readOnly = true)
    public List<Warning> getWarnings(String guildId, String userId) {
        return warningRepo.findByGuildIdAndUserIdOrderByCreatedAtAsc(guildId, userId);
    }

    @Transactional
    public Warning removeWarning(String guildId, String userId, Long warningId) {
        Warning warning = warningRepo.findByIdAndGuildIdAndUserId(warningId, guildId, userId).orElse(null);
        if (warning == null) return null;
        warningRepo.delete(warning);
        return warning;
    }

    @Transactional
    public void clearWarnings(String guildId, String userId) {
        warningRepo.deleteByGuildIdAndUserId(guildId, userId);
    }
}
