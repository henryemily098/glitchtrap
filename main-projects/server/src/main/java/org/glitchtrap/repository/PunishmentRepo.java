package org.glitchtrap.repository;

import org.glitchtrap.model.Punishment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PunishmentRepo extends JpaRepository<Punishment, Long> {
    List<Punishment> findByGuildIdOrderByWarningCountAsc(String guildId);
    Optional<Punishment> findFirstByGuildIdAndWarningCountLessThanEqualOrderByWarningCountDesc(
            String guildId,
            Integer warningCount
    );
    boolean existsByGuildIdAndWarningCount(String guildId, Integer warningCount);
    void deleteByGuildIdAndWarningCount(String guildId, Integer warningCount);
    void deleteByGuildId(String guildId);
}