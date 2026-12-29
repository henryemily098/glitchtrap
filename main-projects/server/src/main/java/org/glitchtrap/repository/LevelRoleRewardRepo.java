package org.glitchtrap.repository;

import org.glitchtrap.model.LevelRoleReward;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LevelRoleRewardRepo extends JpaRepository<LevelRoleReward, Long> {
    List<LevelRoleReward> findByGuildIdOrderByLevelAsc(String guildId);
    Optional<LevelRoleReward> findByGuildIdAndLevel(String guildId, Integer level);
    boolean existsByGuildIdAndLevel(String guildId, Integer level);
    void deleteByGuildIdAndLevel(String guildId, Integer level);
    // @Modifying: DELETE dijalankan saat itu juga. Delete turunan biasa baru di-flush
    // SETELAH insert baru, sehingga simpan ulang gagal "duplicate key".
    @Modifying(flushAutomatically = true)
    @Query("delete from LevelRoleReward e where e.guildId = :guildId")
    void deleteByGuildId(@Param("guildId") String guildId);
}
