package org.glitchtrap.repository;

import jakarta.persistence.LockModeType;
import org.glitchtrap.model.UserLevel;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserLevelRepo extends JpaRepository<UserLevel, Long> {

    Optional<UserLevel> findByGuildIdAndUserId(String guildId, String userId);

    /**
     * PESSIMISTIC_WRITE - gainXp() itu read-modify-write (xp lama + xp baru,
     * lalu hitung ulang level). Kalau 2 pesan dari user yang sama diproses
     * nyaris bersamaan (jarang, tapi mungkin - misal 2 shard proses race
     * atau retry), tanpa row lock ini salah satu update bisa ketimpa
     * (lost update). Guild biasa cuma 1 baris per user jadi lock ini murah.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from UserLevel u where u.guildId = :guildId and u.userId = :userId")
    Optional<UserLevel> findForUpdate(@Param("guildId") String guildId, @Param("userId") String userId);

    Page<UserLevel> findByGuildIdOrderByXpDesc(String guildId, Pageable pageable);

    long countByGuildId(String guildId);

    /**
     * Rank 1-based user tersebut di guild (dipakai buat /rank command &
     * halaman leaderboard publik, biar user yang di luar top-N tetap tau
     * posisinya tanpa harus load seluruh leaderboard di client).
     */
    @Query("select count(u) + 1 from UserLevel u where u.guildId = :guildId and u.xp > :xp")
    long countHigherXp(@Param("guildId") String guildId, @Param("xp") long xp);
}
