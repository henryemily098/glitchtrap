package org.glitchtrap.repository;

import org.glitchtrap.model.WelcomeConfig;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface WelcomeConfigRepo extends JpaRepository<WelcomeConfig, String> {
    Optional<WelcomeConfig> findByGuildId(String guildId);
}
