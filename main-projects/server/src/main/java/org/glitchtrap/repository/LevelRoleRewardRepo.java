package org.glitchtrap.repository;

import org.glitchtrap.model.LevelRoleReward;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LevelRoleRewardRepo extends JpaRepository<LevelRoleReward, Long> {
    List<LevelRoleReward> findByGuildIdOrderByLevelAsc(String guildId);
    Optional<LevelRoleReward> findByGuildIdAndLevel(String guildId, Integer level);
    boolean existsByGuildIdAndLevel(String guildId, Integer level);
    void deleteByGuildIdAndLevel(String guildId, Integer level);
    void deleteByGuildId(String guildId);
}
