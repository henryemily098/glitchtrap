package org.glitchtrap.repository;

import org.glitchtrap.model.LevelingConfig;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface LevelingConfigRepo extends JpaRepository<LevelingConfig, String> {
    Optional<LevelingConfig> findByGuildId(String guildId);
}
