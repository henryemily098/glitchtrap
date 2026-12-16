package org.glitchtrap.repository;

import org.glitchtrap.model.MinigameConfig;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface MinigameConfigRepo extends JpaRepository<MinigameConfig, String> {
    Optional<MinigameConfig> findByGuildId(String guildId);
}
