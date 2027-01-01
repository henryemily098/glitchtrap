package org.glitchtrap.model;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "trivia_rooms")
public class TriviaRoom {

    @Id
    @Column(length = 8)
    private String code;

    @Column(name = "guild_id", nullable = false, length = 50)
    private String guildId;

    @Column(name = "host_user_id", nullable = false, length = 50)
    private String hostUserId;

    @Column(name = "host_username", nullable = false, length = 100)
    private String hostUsername;

    @Column(nullable = false, length = 16)
    private String visibility = "PUBLIC_LOCAL";

    @Column(nullable = false, length = 16)
    private String status = "WAITING";

    @Column(name = "max_players", nullable = false)
    private int maxPlayers = 10;

    @Column(name = "time_per_question", nullable = false)
    private int timePerQuestion = 20;

    @Column(nullable = false, length = 32)
    private String category = "all";

    @Column(nullable = false, length = 16)
    private String difficulty = "all";

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "question_ids", nullable = false, columnDefinition = "jsonb")
    private List<Long> questionIds;

    @Column(name = "current_question_index", nullable = false)
    private int currentQuestionIndex = 0;

    @Column(name = "question_started_at")
    private LocalDateTime questionStartedAt;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "finished_at")
    private LocalDateTime finishedAt;

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt = LocalDateTime.now().plusHours(6);

    public TriviaRoom() {}

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getGuildId() { return guildId; }
    public void setGuildId(String guildId) { this.guildId = guildId; }

    public String getHostUserId() { return hostUserId; }
    public void setHostUserId(String hostUserId) { this.hostUserId = hostUserId; }

    public String getHostUsername() { return hostUsername; }
    public void setHostUsername(String hostUsername) { this.hostUsername = hostUsername; }

    public String getVisibility() { return visibility; }
    public void setVisibility(String visibility) { this.visibility = visibility; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public int getMaxPlayers() { return maxPlayers; }
    public void setMaxPlayers(int maxPlayers) { this.maxPlayers = maxPlayers; }

    public int getTimePerQuestion() { return timePerQuestion; }
    public void setTimePerQuestion(int timePerQuestion) { this.timePerQuestion = timePerQuestion; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getDifficulty() { return difficulty; }
    public void setDifficulty(String difficulty) { this.difficulty = difficulty; }

    public List<Long> getQuestionIds() { return questionIds; }
    public void setQuestionIds(List<Long> questionIds) { this.questionIds = questionIds; }

    public int getCurrentQuestionIndex() { return currentQuestionIndex; }
    public void setCurrentQuestionIndex(int currentQuestionIndex) { this.currentQuestionIndex = currentQuestionIndex; }

    public LocalDateTime getQuestionStartedAt() { return questionStartedAt; }
    public void setQuestionStartedAt(LocalDateTime questionStartedAt) { this.questionStartedAt = questionStartedAt; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getFinishedAt() { return finishedAt; }
    public void setFinishedAt(LocalDateTime finishedAt) { this.finishedAt = finishedAt; }

    public LocalDateTime getExpiresAt() { return expiresAt; }
    public void setExpiresAt(LocalDateTime expiresAt) { this.expiresAt = expiresAt; }
}
