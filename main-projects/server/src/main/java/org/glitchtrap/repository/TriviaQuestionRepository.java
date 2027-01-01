package org.glitchtrap.repository;

import org.glitchtrap.model.TriviaQuestion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface TriviaQuestionRepository extends JpaRepository<TriviaQuestion, Long> {

    List<TriviaQuestion> findByStatusOrderByCreatedAtDesc(String status);

    List<TriviaQuestion> findAllByOrderByCreatedAtDesc();

    List<TriviaQuestion> findBySubmittedByIdOrderByCreatedAtDesc(String submittedById);

    long countByStatus(String status);

    long countBySubmittedByIdAndStatusAndCreatedAtAfter(String submittedById, String status, LocalDateTime after);

    @Query("SELECT q FROM TriviaQuestion q WHERE q.status = 'APPROVED' " +
            "AND (:category IS NULL OR q.category = :category) " +
            "AND (:difficulty IS NULL OR q.difficulty = :difficulty)")
    List<TriviaQuestion> findApprovedByFilter(@Param("category") String category,
                                              @Param("difficulty") String difficulty);
}
