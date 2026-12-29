package org.glitchtrap.repository;

import org.glitchtrap.model.Punishment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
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
    // @Modifying: DELETE dijalankan saat itu juga. Delete turunan biasa baru di-flush
    // SETELAH insert baru, sehingga simpan ulang gagal "duplicate key".
    @Modifying(flushAutomatically = true)
    @Query("delete from Punishment e where e.guildId = :guildId")
    void deleteByGuildId(@Param("guildId") String guildId);
}