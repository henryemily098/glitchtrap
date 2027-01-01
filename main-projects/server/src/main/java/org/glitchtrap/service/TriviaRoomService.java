package org.glitchtrap.service;

import org.glitchtrap.model.TriviaQuestion;
import org.glitchtrap.model.TriviaRoom;
import org.glitchtrap.model.TriviaRoomPlayer;
import org.glitchtrap.repository.TriviaQuestionRepository;
import org.glitchtrap.repository.TriviaRoomPlayerRepository;
import org.glitchtrap.repository.TriviaRoomRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class TriviaRoomService {

    public static final int ROOM_RESULTS_TTL_HOURS = 24;
    public static final int ACTIVE_ROOM_TTL_HOURS = 6;
    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final TriviaRoomRepository roomRepository;
    private final TriviaRoomPlayerRepository playerRepository;
    private final TriviaQuestionRepository questionRepository;

    public TriviaRoomService(TriviaRoomRepository roomRepository,
                             TriviaRoomPlayerRepository playerRepository,
                             TriviaQuestionRepository questionRepository) {
        this.roomRepository = roomRepository;
        this.playerRepository = playerRepository;
        this.questionRepository = questionRepository;
    }

    public static class HostConflictException extends RuntimeException {
        private final String existingCode;
        private final String existingGuildId;
        public HostConflictException(String message, String existingCode, String existingGuildId) {
            super(message);
            this.existingCode = existingCode;
            this.existingGuildId = existingGuildId;
        }
        public String getExistingCode() { return existingCode; }
        public String getExistingGuildId() { return existingGuildId; }
    }

    @Transactional
    public void cleanupExpired() {
        roomRepository.deleteExpiredOrClosed(LocalDateTime.now());
    }

    @Transactional
    public Map<String, Object> createRoom(Map<String, Object> body, String lang) {
        cleanupExpired();

        String hostUserId = str(body, "hostUserId", null);
        String hostUsername = str(body, "hostUsername", "Host");
        String hostAvatar = str(body, "hostAvatar", null);
        String guildId = str(body, "guildId", null);

        if (isBlank(hostUserId) || isBlank(guildId)) {
            throw new IllegalArgumentException("hostUserId and guildId are required.");
        }

        // STRICT GLOBAL RULE: 1 user can only host 1 active room across ALL servers & platforms
        Optional<TriviaRoom> existingHostRoom = roomRepository.findFirstByHostUserIdAndStatusIn(
                hostUserId, List.of("WAITING", "ACTIVE")
        );
        if (existingHostRoom.isPresent()) {
            TriviaRoom ex = existingHostRoom.get();
            throw new HostConflictException(
                    "You are already hosting an active room (" + ex.getCode() + "). Close it first before hosting another.",
                    ex.getCode(),
                    ex.getGuildId()
            );
        }

        String visibility = str(body, "visibility", "PUBLIC_LOCAL").toUpperCase(Locale.ROOT);
        if (!List.of("PRIVATE", "PUBLIC_LOCAL", "PUBLIC_GLOBAL").contains(visibility)) {
            visibility = "PUBLIC_LOCAL";
        }

        int maxPlayers = clamp(intVal(body, "maxPlayers", 10), 2, 10);
        int rawTime = intVal(body, "timePerQuestion", 20);
        int timePerQuestion = rawTime == 0 ? 0 : clamp(rawTime, 10, 60);
        int amount = clamp(intVal(body, "amount", 5), 1, 20);
        String category = normalizeFilter(str(body, "category", "all"));
        String difficulty = normalizeFilter(str(body, "difficulty", "all"));

        List<TriviaQuestion> pool = new ArrayList<>(questionRepository.findApprovedByFilter(category, difficulty));
        if (pool.isEmpty()) {
            throw new IllegalArgumentException("No approved questions match the selected category/difficulty.");
        }
        Collections.shuffle(pool);
        if (pool.size() > amount) {
            pool = pool.subList(0, amount);
        }

        List<Long> qIds = pool.stream().map(TriviaQuestion::getId).toList();

        TriviaRoom room = new TriviaRoom();
        room.setCode(generateUniqueCode());
        room.setGuildId(guildId);
        room.setHostUserId(hostUserId);
        room.setHostUsername(truncate(hostUsername, 100));
        room.setVisibility(visibility);
        room.setStatus("WAITING");
        room.setMaxPlayers(maxPlayers);
        room.setTimePerQuestion(timePerQuestion);
        room.setCategory(category == null ? "all" : category);
        room.setDifficulty(difficulty == null ? "all" : difficulty);
        room.setQuestionIds(qIds);
        room.setCurrentQuestionIndex(0);
        room.setCreatedAt(LocalDateTime.now());
        room.setExpiresAt(LocalDateTime.now().plusHours(ACTIVE_ROOM_TTL_HOURS));
        roomRepository.save(room);

        TriviaRoomPlayer hostPlayer = new TriviaRoomPlayer();
        hostPlayer.setRoomCode(room.getCode());
        hostPlayer.setUserId(hostUserId);
        hostPlayer.setUsername(truncate(hostUsername, 100));
        hostPlayer.setAvatar(isBlank(hostAvatar) ? null : truncate(hostAvatar, 255));
        hostPlayer.setGuildId(guildId);
        playerRepository.save(hostPlayer);

        return buildRoomState(room, lang);
    }

    @Transactional
    public List<Map<String, Object>> listPublicRooms(String guildId) {
        cleanupExpired();
        String safeGuild = guildId == null ? "" : guildId;
        List<TriviaRoom> rooms = roomRepository.findJoinablePublicRooms(safeGuild, LocalDateTime.now());
        List<Map<String, Object>> out = new ArrayList<>();
        for (TriviaRoom r : rooms) {
            long count = playerRepository.countByRoomCode(r.getCode());
            if (count >= r.getMaxPlayers()) continue;
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("code", r.getCode());
            item.put("guildId", r.getGuildId());
            item.put("hostUsername", r.getHostUsername());
            item.put("visibility", r.getVisibility());
            item.put("category", r.getCategory());
            item.put("difficulty", r.getDifficulty());
            item.put("timePerQuestion", r.getTimePerQuestion());
            item.put("questionCount", r.getQuestionIds().size());
            item.put("playerCount", count);
            item.put("maxPlayers", r.getMaxPlayers());
            item.put("sameGuild", safeGuild.equals(r.getGuildId()));
            out.add(item);
        }
        return out;
    }

    @Transactional
    public Map<String, Object> joinRandomRoom(Map<String, Object> body, String lang) {
        cleanupExpired();
        String guildId = str(body, "guildId", "");
        List<TriviaRoom> rooms = roomRepository.findJoinablePublicRooms(guildId, LocalDateTime.now());
        for (TriviaRoom r : rooms) {
            long count = playerRepository.countByRoomCode(r.getCode());
            if (count < r.getMaxPlayers()) {
                return joinRoom(r.getCode(), body, lang);
            }
        }
        throw new IllegalArgumentException("No open public rooms available right now. Create one!");
    }

    @Transactional
    public Map<String, Object> joinRoom(String code, Map<String, Object> body, String lang) {
        cleanupExpired();
        String normalizedCode = code.trim().toUpperCase(Locale.ROOT);
        TriviaRoom room = roomRepository.findById(normalizedCode)
                .orElseThrow(() -> new IllegalArgumentException("Room not found or expired."));

        if (!"WAITING".equals(room.getStatus())) {
            // Allow already-joined players to re-fetch/rejoin mid-game or view finished results
            String userId = str(body, "userId", null);
            if (userId != null && playerRepository.findByRoomCodeAndUserId(normalizedCode, userId).isPresent()) {
                return buildRoomState(room, lang);
            }
            throw new IllegalArgumentException("This room has already started or finished.");
        }

        String userId = str(body, "userId", null);
        String username = str(body, "username", "Player");
        String avatar = str(body, "avatar", null);
        String guildId = str(body, "guildId", null);

        if (isBlank(userId)) {
            throw new IllegalArgumentException("userId is required to join a room.");
        }

        if ("PUBLIC_LOCAL".equals(room.getVisibility()) && !room.getGuildId().equals(guildId)) {
            throw new IllegalArgumentException("This room is limited to members of its host server.");
        }

        Optional<TriviaRoomPlayer> existing = playerRepository.findByRoomCodeAndUserId(normalizedCode, userId);
        if (existing.isEmpty()) {
            long count = playerRepository.countByRoomCode(normalizedCode);
            if (count >= room.getMaxPlayers()) {
                throw new IllegalArgumentException("Room is full (" + room.getMaxPlayers() + "/" + room.getMaxPlayers() + ").");
            }
            TriviaRoomPlayer p = new TriviaRoomPlayer();
            p.setRoomCode(normalizedCode);
            p.setUserId(userId);
            p.setUsername(truncate(username, 100));
            p.setAvatar(isBlank(avatar) ? null : truncate(avatar, 255));
            p.setGuildId(guildId);
            playerRepository.save(p);
        }

        return buildRoomState(room, lang);
    }

    @Transactional
    public Map<String, Object> startRoom(String code, String userId, String lang) {
        TriviaRoom room = requireRoom(code);
        if (!room.getHostUserId().equals(userId)) {
            throw new IllegalArgumentException("Only the host can start the room.");
        }
        if (!"WAITING".equals(room.getStatus())) {
            throw new IllegalArgumentException("Room is not in WAITING state.");
        }
        room.setStatus("ACTIVE");
        room.setCurrentQuestionIndex(0);
        room.setQuestionStartedAt(LocalDateTime.now());
        room.setExpiresAt(LocalDateTime.now().plusHours(ACTIVE_ROOM_TTL_HOURS));
        roomRepository.save(room);
        return buildRoomState(room, lang);
    }

    @Transactional
    public Map<String, Object> submitRoomAnswer(String code, String userId, Integer selectedIndex, String lang) {
        TriviaRoom room = requireRoom(code);
        if (!"ACTIVE".equals(room.getStatus())) {
            throw new IllegalArgumentException("Room is not active.");
        }
        TriviaRoomPlayer player = playerRepository.findByRoomCodeAndUserId(room.getCode(), userId)
                .orElseThrow(() -> new IllegalArgumentException("You are not a member of this room."));

        int qIdx = room.getCurrentQuestionIndex();
        if (player.getLastAnsweredIndex() >= qIdx) {
            throw new IllegalArgumentException("You have already answered this question.");
        }

        Long qId = room.getQuestionIds().get(qIdx);
        TriviaQuestion q = questionRepository.findById(qId)
                .orElseThrow(() -> new IllegalArgumentException("Question not found."));

        // Enforce per-question timer (+2s network grace); 0 means unlimited
        boolean timedOut = false;
        long elapsedSec = 0;
        if (room.getQuestionStartedAt() != null) {
            elapsedSec = Duration.between(room.getQuestionStartedAt(), LocalDateTime.now()).getSeconds();
            if (room.getTimePerQuestion() > 0 && elapsedSec > room.getTimePerQuestion() + 2) {
                timedOut = true;
            }
        }

        int safeSelected = selectedIndex != null ? selectedIndex : -1;
        boolean correct = !timedOut && safeSelected == q.getAnswerIndex();

        q.setTimesPlayed(q.getTimesPlayed() + 1);
        if (correct) q.setTimesCorrect(q.getTimesCorrect() + 1);
        q.setUpdatedAt(LocalDateTime.now());
        questionRepository.save(q);

        int pointsEarned = 0;
        player.setAnsweredCount(player.getAnsweredCount() + 1);
        player.setLastAnsweredIndex(qIdx);
        if (correct) {
            player.setCorrectCount(player.getCorrectCount() + 1);
            int nextStreak = player.getCurrentStreak() + 1;
            player.setCurrentStreak(nextStreak);
            if (nextStreak > player.getBestStreak()) player.setBestStreak(nextStreak);
            int base = switch (q.getDifficulty()) {
                case "easy" -> 10;
                case "hard" -> 35;
                default -> 20;
            };
            int streakBonus = Math.min(Math.max(0, nextStreak - 1) * 5, 25);
            int speedBonus = 0;
            if (room.getTimePerQuestion() > 0) {
                long remaining = Math.max(0, room.getTimePerQuestion() - elapsedSec);
                speedBonus = (int) Math.round((remaining * 10.0) / Math.max(1, room.getTimePerQuestion()));
            }
            pointsEarned = base + streakBonus + speedBonus;
            player.setScore(player.getScore() + pointsEarned);
        } else {
            player.setCurrentStreak(0);
        }
        playerRepository.save(player);

        boolean useId = "id".equalsIgnoreCase(lang);
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("correct", correct);
        resp.put("timedOut", timedOut);
        resp.put("answerIndex", q.getAnswerIndex());
        resp.put("explanation", pickText(q.getExplanationId(), q.getExplanationEn(), useId));
        resp.put("pointsEarned", pointsEarned);
        resp.put("room", buildRoomState(room, lang));
        return resp;
    }

    @Transactional
    public Map<String, Object> advanceQuestion(String code, String userId, String lang) {
        TriviaRoom room = requireRoom(code);
        if (!room.getHostUserId().equals(userId)) {
            throw new IllegalArgumentException("Only the host can advance the room.");
        }
        if (!"ACTIVE".equals(room.getStatus())) {
            throw new IllegalArgumentException("Room is not active.");
        }

        int nextIdx = room.getCurrentQuestionIndex() + 1;
        if (nextIdx >= room.getQuestionIds().size()) {
            room.setStatus("FINISHED");
            room.setFinishedAt(LocalDateTime.now());
            room.setExpiresAt(LocalDateTime.now().plusHours(ROOM_RESULTS_TTL_HOURS));
        } else {
            room.setCurrentQuestionIndex(nextIdx);
            room.setQuestionStartedAt(LocalDateTime.now());
        }
        roomRepository.save(room);
        return buildRoomState(room, lang);
    }

    @Transactional
    public Map<String, Object> leaveOrCloseRoom(String code, String userId) {
        TriviaRoom room = requireRoom(code);
        if (room.getHostUserId().equals(userId)) {
            // Closing frees the host slot globally immediately!
            room.setStatus("CLOSED");
            room.setExpiresAt(LocalDateTime.now());
            roomRepository.save(room);
            return Map.of("closed", true, "code", room.getCode());
        }
        playerRepository.deleteByRoomCodeAndUserId(room.getCode(), userId);
        return Map.of("left", true, "code", room.getCode());
    }

    @Transactional
    public Map<String, Object> getHostedRoom(String userId, String lang) {
        cleanupExpired();
        if (isBlank(userId)) return null;
        return roomRepository.findFirstByHostUserIdAndStatusIn(userId, List.of("WAITING", "ACTIVE"))
                .map(r -> buildRoomState(r, lang))
                .orElse(null);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getRoomStateByCode(String code, String lang) {
        TriviaRoom room = requireRoom(code);
        return buildRoomState(room, lang);
    }

    private TriviaRoom requireRoom(String code) {
        String normalizedCode = code.trim().toUpperCase(Locale.ROOT);
        TriviaRoom room = roomRepository.findById(normalizedCode)
                .orElseThrow(() -> new IllegalArgumentException("Room not found or expired."));
        if (room.getExpiresAt().isBefore(LocalDateTime.now()) || "CLOSED".equals(room.getStatus())) {
            throw new IllegalArgumentException("This room has expired or been closed.");
        }
        return room;
    }

    private Map<String, Object> buildRoomState(TriviaRoom room, String lang) {
        boolean useId = "id".equalsIgnoreCase(lang);
        List<TriviaRoomPlayer> players = playerRepository
                .findByRoomCodeOrderByScoreDescBestStreakDescJoinedAtAsc(room.getCode());

        List<Map<String, Object>> playerList = new ArrayList<>(players.size());
        int rank = 1;
        for (TriviaRoomPlayer p : players) {
            Map<String, Object> pm = new LinkedHashMap<>();
            pm.put("rank", rank++);
            pm.put("userId", p.getUserId());
            pm.put("username", p.getUsername());
            pm.put("avatar", p.getAvatar());
            pm.put("guildId", p.getGuildId());
            pm.put("score", p.getScore());
            pm.put("correctCount", p.getCorrectCount());
            pm.put("answeredCount", p.getAnsweredCount());
            pm.put("currentStreak", p.getCurrentStreak());
            pm.put("bestStreak", p.getBestStreak());
            pm.put("hasAnsweredCurrent", p.getLastAnsweredIndex() >= room.getCurrentQuestionIndex());
            pm.put("isHost", p.getUserId().equals(room.getHostUserId()));
            playerList.add(pm);
        }

        Map<String, Object> currentQuestion = null;
        long remainingSeconds = room.getTimePerQuestion();
        if ("ACTIVE".equals(room.getStatus()) && room.getCurrentQuestionIndex() < room.getQuestionIds().size()) {
            Long qId = room.getQuestionIds().get(room.getCurrentQuestionIndex());
            TriviaQuestion q = questionRepository.findById(qId).orElse(null);
            if (q != null) {
                currentQuestion = new LinkedHashMap<>();
                currentQuestion.put("id", q.getId());
                currentQuestion.put("category", q.getCategory());
                currentQuestion.put("topic", q.getTopic());
                currentQuestion.put("difficulty", q.getDifficulty());
                currentQuestion.put("question", pickText(q.getQuestionId(), q.getQuestionEn(), useId));
                currentQuestion.put("options", pickOptions(q.getOptionsId(), q.getOptionsEn(), useId));
                currentQuestion.put("submittedByName", q.getSubmittedByName() != null ? q.getSubmittedByName() : "Glitchtrap Core");
            }
            if (room.getTimePerQuestion() > 0 && room.getQuestionStartedAt() != null) {
                long elapsed = Duration.between(room.getQuestionStartedAt(), LocalDateTime.now()).getSeconds();
                remainingSeconds = Math.max(0, room.getTimePerQuestion() - elapsed);
            }
        }

        Map<String, Object> state = new LinkedHashMap<>();
        state.put("code", room.getCode());
        state.put("guildId", room.getGuildId());
        state.put("hostUserId", room.getHostUserId());
        state.put("hostUsername", room.getHostUsername());
        state.put("visibility", room.getVisibility());
        state.put("status", room.getStatus());
        state.put("maxPlayers", room.getMaxPlayers());
        state.put("timePerQuestion", room.getTimePerQuestion());
        state.put("remainingSeconds", remainingSeconds);
        state.put("category", room.getCategory());
        state.put("difficulty", room.getDifficulty());
        state.put("totalQuestions", room.getQuestionIds().size());
        state.put("currentQuestionIndex", room.getCurrentQuestionIndex());
        state.put("currentQuestion", currentQuestion);
        state.put("players", playerList);
        state.put("expiresAt", room.getExpiresAt().toString());
        state.put("finishedAt", room.getFinishedAt() != null ? room.getFinishedAt().toString() : null);
        return state;
    }

    private String generateUniqueCode() {
        for (int attempt = 0; attempt < 15; attempt++) {
            StringBuilder sb = new StringBuilder(6);
            for (int i = 0; i < 6; i++) {
                sb.append(CODE_CHARS.charAt(RANDOM.nextInt(CODE_CHARS.length())));
            }
            String candidate = sb.toString();
            if (!roomRepository.existsById(candidate)) return candidate;
        }
        return UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT);
    }

    private String normalizeFilter(String value) {
        if (value == null || value.isBlank() || "all".equalsIgnoreCase(value)) return null;
        return value.trim().toLowerCase(Locale.ROOT);
    }

    private String pickText(String idText, String enText, boolean useId) {
        if (useId && idText != null && !idText.isBlank()) return idText;
        return enText != null ? enText : (idText != null ? idText : "");
    }

    private List<String> pickOptions(List<String> idOpts, List<String> enOpts, boolean useId) {
        if (useId && idOpts != null && idOpts.size() == 4) return idOpts;
        return enOpts != null ? enOpts : List.of();
    }

    private String str(Map<String, Object> body, String key, String fallback) {
        Object val = body.get(key);
        if (val == null) return fallback;
        String s = val.toString().trim();
        return s.isEmpty() ? fallback : s;
    }

    private int intVal(Map<String, Object> body, String key, int fallback) {
        Object val = body.get(key);
        if (val instanceof Number n) return n.intValue();
        if (val instanceof String s) {
            try { return Integer.parseInt(s.trim()); } catch (NumberFormatException ignored) {}
        }
        return fallback;
    }

    private int clamp(int val, int min, int max) {
        return Math.max(min, Math.min(max, val));
    }

    private boolean isBlank(String s) {
        return s == null || s.trim().isEmpty();
    }

    private String truncate(String s, int maxLen) {
        return s.length() <= maxLen ? s : s.substring(0, maxLen);
    }
}
