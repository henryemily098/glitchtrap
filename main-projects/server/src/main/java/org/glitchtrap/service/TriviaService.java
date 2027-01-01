package org.glitchtrap.service;

import org.glitchtrap.model.TriviaQuestion;
import org.glitchtrap.repository.TriviaQuestionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class TriviaService {

    public static final List<String> VALID_CATEGORIES = List.of(
            "fnaf1", "fnaf2", "fnaf3", "fnaf4", "sl", "ffps", "ucn", "hw", "sb", "quote", "books", "movie", "general"
    );

    public static final List<String> VALID_TOPICS = List.of(
            "lore", "character", "gameplay", "easter_egg", "quote", "timeline", "other"
    );

    public static final List<String> VALID_DIFFICULTIES = List.of("easy", "medium", "hard");

    public static final int MAX_PENDING_PER_24H = 5;

    private final TriviaQuestionRepository questionRepository;

    public TriviaService(TriviaQuestionRepository questionRepository) {
        this.questionRepository = questionRepository;
    }

    public List<Map<String, Object>> getRandomQuestions(String category, String difficulty, int amount, String lang, boolean includeAnswer) {
        String catFilter = normalizeFilter(category);
        String diffFilter = normalizeFilter(difficulty);
        int limit = Math.max(1, Math.min(amount, 20));

        List<TriviaQuestion> pool = new ArrayList<>(questionRepository.findApprovedByFilter(catFilter, diffFilter));
        Collections.shuffle(pool);
        if (pool.size() > limit) {
            pool = pool.subList(0, limit);
        }

        boolean useId = "id".equalsIgnoreCase(lang);
        List<Map<String, Object>> result = new ArrayList<>(pool.size());
        for (TriviaQuestion q : pool) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", q.getId());
            item.put("category", q.getCategory());
            item.put("topic", q.getTopic());
            item.put("difficulty", q.getDifficulty());
            item.put("question", pickText(q.getQuestionId(), q.getQuestionEn(), useId));
            item.put("options", pickOptions(q.getOptionsId(), q.getOptionsEn(), useId));
            item.put("source", q.getSource());
            item.put("submittedByName", q.getSubmittedByName() != null ? q.getSubmittedByName() : "Glitchtrap Core");
            if (includeAnswer) {
                item.put("answerIndex", q.getAnswerIndex());
                item.put("explanation", pickText(q.getExplanationId(), q.getExplanationEn(), useId));
            }
            result.add(item);
        }
        return result;
    }

    @Transactional
    public Map<String, Object> submitAnswer(Long questionId, Integer selectedIndex, String lang) {
        TriviaQuestion q = questionRepository.findById(questionId)
                .orElseThrow(() -> new IllegalArgumentException("Question not found."));
        if (!"APPROVED".equals(q.getStatus())) {
            throw new IllegalArgumentException("Question is not active.");
        }

        int safeSelected = selectedIndex != null ? selectedIndex : -1;
        boolean correct = safeSelected == q.getAnswerIndex();

        q.setTimesPlayed(q.getTimesPlayed() + 1);
        if (correct) {
            q.setTimesCorrect(q.getTimesCorrect() + 1);
        }
        q.setUpdatedAt(LocalDateTime.now());
        questionRepository.save(q);

        int basePoints = switch (q.getDifficulty()) {
            case "easy" -> 10;
            case "hard" -> 35;
            default -> 20;
        };

        boolean useId = "id".equalsIgnoreCase(lang);
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("correct", correct);
        resp.put("answerIndex", q.getAnswerIndex());
        resp.put("explanation", pickText(q.getExplanationId(), q.getExplanationEn(), useId));
        resp.put("basePoints", correct ? basePoints : 0);
        return resp;
    }

    @Transactional
    public TriviaQuestion submitCommunityQuestion(Map<String, Object> body, String userId, String username) {
        if (userId == null || userId.isBlank()) {
            throw new IllegalArgumentException("User identity is required.");
        }

        LocalDateTime since = LocalDateTime.now().minusHours(24);
        long pendingRecent = questionRepository.countBySubmittedByIdAndStatusAndCreatedAtAfter(userId, "PENDING", since);
        if (pendingRecent >= MAX_PENDING_PER_24H) {
            throw new IllegalStateException("You have reached the limit of " + MAX_PENDING_PER_24H + " pending submissions in 24 hours.");
        }

        TriviaQuestion q = new TriviaQuestion();
        applyPayload(q, body, false);
        q.setStatus("PENDING");
        q.setSource("community");
        q.setSubmittedById(userId);
        q.setSubmittedByName(username != null && !username.isBlank() ? truncate(username.trim(), 100) : "Community");
        q.setCreatedAt(LocalDateTime.now());
        q.setUpdatedAt(LocalDateTime.now());
        return questionRepository.save(q);
    }

    public List<TriviaQuestion> getMySubmissions(String userId) {
        return questionRepository.findBySubmittedByIdOrderByCreatedAtDesc(userId);
    }

    public List<TriviaQuestion> listAdminQuestions(String status) {
        if (status == null || status.isBlank() || "ALL".equalsIgnoreCase(status)) {
            return questionRepository.findAllByOrderByCreatedAtDesc();
        }
        return questionRepository.findByStatusOrderByCreatedAtDesc(status.toUpperCase(Locale.ROOT));
    }

    @Transactional
    public TriviaQuestion createAdminQuestion(Map<String, Object> body, String adminId, String adminName) {
        TriviaQuestion q = new TriviaQuestion();
        applyPayload(q, body, true);
        q.setStatus("APPROVED");
        q.setSource("official");
        q.setSubmittedById(adminId);
        q.setSubmittedByName(adminName != null && !adminName.isBlank() ? truncate(adminName.trim(), 100) : "Glitchtrap Core");
        q.setReviewedById(adminId);
        q.setReviewedByName(adminName);
        q.setReviewedAt(LocalDateTime.now());
        q.setCreatedAt(LocalDateTime.now());
        q.setUpdatedAt(LocalDateTime.now());
        return questionRepository.save(q);
    }

    @Transactional
    public TriviaQuestion updateAdminQuestion(Long id, Map<String, Object> body) {
        TriviaQuestion q = questionRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Question not found."));
        applyPayload(q, body, true);
        q.setUpdatedAt(LocalDateTime.now());
        return questionRepository.save(q);
    }

    @Transactional
    public TriviaQuestion reviewQuestion(Long id, String newStatus, String adminId, String adminName) {
        TriviaQuestion q = questionRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Question not found."));
        q.setStatus(newStatus);
        q.setReviewedById(adminId);
        q.setReviewedByName(adminName);
        q.setReviewedAt(LocalDateTime.now());
        q.setUpdatedAt(LocalDateTime.now());
        return questionRepository.save(q);
    }

    @Transactional
    public void deleteQuestion(Long id) {
        if (!questionRepository.existsById(id)) {
            throw new IllegalArgumentException("Question not found.");
        }
        questionRepository.deleteById(id);
    }

    public Map<String, Object> getStats() {
        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("approvedCount", questionRepository.countByStatus("APPROVED"));
        stats.put("pendingCount", questionRepository.countByStatus("PENDING"));
        stats.put("rejectedCount", questionRepository.countByStatus("REJECTED"));
        stats.put("categories", VALID_CATEGORIES);
        stats.put("topics", VALID_TOPICS);
        stats.put("difficulties", VALID_DIFFICULTIES);
        return stats;
    }

    private void applyPayload(TriviaQuestion q, Map<String, Object> body, boolean allowStatusOverride) {
        String category = getString(body, "category", "general").toLowerCase(Locale.ROOT);
        if (!VALID_CATEGORIES.contains(category)) {
            throw new IllegalArgumentException("Invalid category: " + category);
        }
        String topic = getString(body, "topic", "lore").toLowerCase(Locale.ROOT);
        if (!VALID_TOPICS.contains(topic)) {
            topic = "other";
        }
        String difficulty = getString(body, "difficulty", "medium").toLowerCase(Locale.ROOT);
        if (!VALID_DIFFICULTIES.contains(difficulty)) {
            difficulty = "medium";
        }

        String questionEn = getString(body, "questionEn", null);
        String questionId = getString(body, "questionId", null);
        if (isBlank(questionEn) && isBlank(questionId)) {
            throw new IllegalArgumentException("Question text is required.");
        }
        if (isBlank(questionEn)) {
            questionEn = questionId;
        }

        List<String> optionsEn = parseOptions(body.get("optionsEn"));
        List<String> optionsId = parseOptions(body.get("optionsId"));
        if (optionsEn.size() != 4 && optionsId.size() == 4) {
            optionsEn = optionsId;
        }
        if (optionsEn.size() != 4) {
            throw new IllegalArgumentException("Exactly 4 answer options are required.");
        }
        if (optionsId.size() != 4) {
            optionsId = null;
        }

        int answerIndex;
        Object rawAnswer = body.get("answerIndex");
        if (rawAnswer instanceof Number num) {
            answerIndex = num.intValue();
        } else if (rawAnswer instanceof String str && !str.isBlank()) {
            answerIndex = Integer.parseInt(str.trim());
        } else {
            throw new IllegalArgumentException("Answer index (0-3) is required.");
        }
        if (answerIndex < 0 || answerIndex > 3) {
            throw new IllegalArgumentException("Answer index must be between 0 and 3.");
        }

        q.setCategory(category);
        q.setTopic(topic);
        q.setDifficulty(difficulty);
        q.setQuestionEn(questionEn.trim());
        q.setQuestionId(isBlank(questionId) ? null : questionId.trim());
        q.setOptionsEn(optionsEn);
        q.setOptionsId(optionsId);
        q.setAnswerIndex(answerIndex);

        String expEn = getString(body, "explanationEn", null);
        String expId = getString(body, "explanationId", null);
        q.setExplanationEn(isBlank(expEn) ? null : expEn.trim());
        q.setExplanationId(isBlank(expId) ? null : expId.trim());

        if (allowStatusOverride && body.containsKey("status")) {
            String status = getString(body, "status", "APPROVED").toUpperCase(Locale.ROOT);
            if (List.of("PENDING", "APPROVED", "REJECTED").contains(status)) {
                q.setStatus(status);
            }
        }
    }

    private List<String> parseOptions(Object raw) {
        if (!(raw instanceof List<?> list)) return List.of();
        List<String> out = new ArrayList<>();
        for (Object o : list) {
            if (o != null && !o.toString().trim().isEmpty()) {
                out.add(truncate(o.toString().trim(), 200));
            }
        }
        return out;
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

    private String getString(Map<String, Object> body, String key, String fallback) {
        Object val = body.get(key);
        if (val == null) return fallback;
        String s = val.toString().trim();
        return s.isEmpty() ? fallback : s;
    }

    private boolean isBlank(String s) {
        return s == null || s.trim().isEmpty();
    }

    private String truncate(String s, int maxLen) {
        return s.length() <= maxLen ? s : s.substring(0, maxLen);
    }
}
