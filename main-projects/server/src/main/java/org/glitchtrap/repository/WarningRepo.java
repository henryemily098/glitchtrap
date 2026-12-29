package org.glitchtrap.repository;

import org.glitchtrap.model.Warning;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WarningRepo extends JpaRepository<Warning, Long> {
    List<Warning> findByGuildIdAndUserIdOrderByCreatedAtAsc(String guildId, String userId);
    List<Warning> findByGuildIdOrderByCreatedAtDesc(String guildId);
    Optional<Warning> findByIdAndGuildIdAndUserId(Long id, String guildId, String userId);
    Optional<Warning> findByIdAndGuildId(Long id, String guildId);
    long countByGuildIdAndUserId(String guildId, String userId);
    void deleteByGuildIdAndUserId(String guildId, String userId);
}
