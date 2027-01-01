package org.glitchtrap.repository;

import org.glitchtrap.model.TriviaRoom;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface TriviaRoomRepository extends JpaRepository<TriviaRoom, String> {

    Optional<TriviaRoom> findFirstByHostUserIdAndStatusIn(String hostUserId, List<String> statuses);

    @Query("SELECT r FROM TriviaRoom r WHERE r.status = 'WAITING' AND r.expiresAt > :now " +
            "AND (r.visibility = 'PUBLIC_GLOBAL' OR (r.visibility = 'PUBLIC_LOCAL' AND r.guildId = :guildId)) " +
            "ORDER BY CASE WHEN r.guildId = :guildId THEN 0 ELSE 1 END, r.createdAt DESC")
    List<TriviaRoom> findJoinablePublicRooms(@Param("guildId") String guildId, @Param("now") LocalDateTime now);

    @Modifying
    @Query("DELETE FROM TriviaRoom r WHERE r.expiresAt <= :now OR r.status = 'CLOSED'")
    void deleteExpiredOrClosed(@Param("now") LocalDateTime now);
}
