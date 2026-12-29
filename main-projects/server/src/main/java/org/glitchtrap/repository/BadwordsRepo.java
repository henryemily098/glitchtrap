package org.glitchtrap.repository;

import org.glitchtrap.model.Badwords;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BadwordsRepo extends JpaRepository<Badwords, Long> {
    List<Badwords> findByGuildId(String guildId);
    boolean existsByGuildIdAndWord(String guildId, String word);
    Optional<Badwords> findByGuildIdAndWord(String guildId, String word);
    void deleteByGuildIdAndWord(String guildId, String word);
    // @Modifying: DELETE dijalankan saat itu juga. Delete turunan biasa baru di-flush
    // SETELAH insert baru, sehingga simpan ulang gagal "duplicate key".
    @Modifying(flushAutomatically = true)
    @Query("delete from Badwords e where e.guildId = :guildId")
    void deleteByGuildId(@Param("guildId") String guildId);
}