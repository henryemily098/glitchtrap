package org.glitchtrap.repository;

import org.glitchtrap.model.TriviaRoomPlayer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TriviaRoomPlayerRepository extends JpaRepository<TriviaRoomPlayer, Long> {

    List<TriviaRoomPlayer> findByRoomCodeOrderByScoreDescBestStreakDescJoinedAtAsc(String roomCode);

    Optional<TriviaRoomPlayer> findByRoomCodeAndUserId(String roomCode, String userId);

    long countByRoomCode(String roomCode);

    void deleteByRoomCodeAndUserId(String roomCode, String userId);
}
