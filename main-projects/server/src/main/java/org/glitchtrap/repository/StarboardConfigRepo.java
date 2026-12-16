package org.glitchtrap.repository;

import org.glitchtrap.model.StarboardConfig;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface StarboardConfigRepo extends JpaRepository<StarboardConfig, String> {
    Optional<StarboardConfig> findByGuildId(String guildId);
}
