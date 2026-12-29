package org.glitchtrap.repository;

import org.glitchtrap.model.ModerationConfig;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ModerationRepo extends JpaRepository<ModerationConfig, String> {
    public Optional<ModerationConfig> findByGuildId(String guildId);
}
