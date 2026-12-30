package org.glitchtrap.repository;

import org.glitchtrap.model.AiModerationAlertLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AiModerationAlertLogRepository extends JpaRepository<AiModerationAlertLog, Long> {
    List<AiModerationAlertLog> findByAlertIdOrderByCreatedAtAsc(Long alertId);
}
