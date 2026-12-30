package org.glitchtrap.repository;

import org.glitchtrap.model.AiModerationAlert;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.Optional;

public interface AiModerationAlertRepository extends JpaRepository<AiModerationAlert, Long> {
    Page<AiModerationAlert> findByGuildIdOrderByCreatedAtDesc(String guildId, Pageable pageable);
    Page<AiModerationAlert> findByGuildIdAndStatusOrderByCreatedAtDesc(String guildId, String status, Pageable pageable);
    Optional<AiModerationAlert> findByIdAndGuildId(Long id, String guildId);
    Optional<AiModerationAlert> findFirstByGuildIdAndTargetUserIdAndCreatedAtAfterOrderByCreatedAtDesc(
            String guildId, String targetUserId, LocalDateTime after);
}
