package org.glitchtrap.repository;

import org.glitchtrap.model.Configuration;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ConfigurationRepo extends JpaRepository<Configuration, String> {
    public Optional<Configuration> findByGuildId(String guildId);
}
