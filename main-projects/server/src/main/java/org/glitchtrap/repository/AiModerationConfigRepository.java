package org.glitchtrap.repository;

import org.glitchtrap.model.AiModerationConfig;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AiModerationConfigRepository extends JpaRepository<AiModerationConfig, String> {
}
