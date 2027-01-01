package org.glitchtrap.controller;

import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.service.TriviaRoomService;
import org.glitchtrap.service.TriviaService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Map;

@RestController
@RequestMapping("api/v1/internal/trivia")
public class InternalTriviaController {

    private final TriviaService triviaService;
    private final TriviaRoomService roomService;
    private final String internalApiToken;

    public InternalTriviaController(TriviaService triviaService,
                                    TriviaRoomService roomService,
                                    @Value("${internal.api.token}") String internalApiToken) {
        this.triviaService = triviaService;
        this.roomService = roomService;
        this.internalApiToken = internalApiToken;
    }

    private boolean isAuthorized(String token) {
        return token != null && !internalApiToken.isBlank() && MessageDigest.isEqual(
                token.getBytes(StandardCharsets.UTF_8),
                internalApiToken.getBytes(StandardCharsets.UTF_8));
    }

    private ResponseEntity<FailureResponse> unauthorized() {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(new FailureResponse(HttpStatus.UNAUTHORIZED, "Invalid internal service token."));
    }

    @GetMapping("questions")
    public ResponseEntity<?> getQuestions(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String difficulty,
            @RequestParam(defaultValue = "5") int amount,
            @RequestParam(defaultValue = "en") String lang,
            @RequestHeader(value = "X-Internal-Token", required = false) String token) {
        if (!isAuthorized(token)) return unauthorized();
        return ResponseEntity.ok(Map.of(
                "questions", triviaService.getRandomQuestions(category, difficulty, amount, lang, true)
        ));
    }

    @PostMapping("answer")
    public ResponseEntity<?> submitAnswer(@RequestBody Map<String, Object> body,
                                          @RequestHeader(value = "X-Internal-Token", required = false) String token) {
        if (!isAuthorized(token)) return unauthorized();
        try {
            Object rawId = body.get("questionId");
            if (!(rawId instanceof Number num)) {
                return ResponseEntity.badRequest()
                        .body(new FailureResponse(HttpStatus.BAD_REQUEST, "questionId is required."));
            }
            Integer selectedIndex = body.get("selectedIndex") instanceof Number s ? s.intValue() : -1;
            String lang = body.get("lang") != null ? body.get("lang").toString() : "en";
            return ResponseEntity.ok(triviaService.submitAnswer(num.longValue(), selectedIndex, lang));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        }
    }

    @PostMapping("submit")
    public ResponseEntity<?> submitQuestion(@RequestBody Map<String, Object> body,
                                            @RequestHeader(value = "X-Internal-Token", required = false) String token) {
        if (!isAuthorized(token)) return unauthorized();
        String userId = body.get("submittedById") != null ? body.get("submittedById").toString() : null;
        String username = body.get("submittedByName") != null ? body.get("submittedByName").toString() : null;
        try {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(triviaService.submitCommunityQuestion(body, userId, username));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new FailureResponse(HttpStatus.TOO_MANY_REQUESTS, e.getMessage()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        }
    }

    @PostMapping("rooms")
    public ResponseEntity<?> createRoom(@RequestBody Map<String, Object> body,
                                        @RequestHeader(value = "X-Internal-Token", required = false) String token) {
        if (!isAuthorized(token)) return unauthorized();
        String lang = body.get("lang") != null ? body.get("lang").toString() : "en";
        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(roomService.createRoom(body, lang));
        } catch (TriviaRoomService.HostConflictException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                    "error", "HOST_ALREADY_ACTIVE",
                    "message", e.getMessage(),
                    "existingCode", e.getExistingCode(),
                    "existingGuildId", e.getExistingGuildId()
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        }
    }

    @GetMapping("rooms/public")
    public ResponseEntity<?> listPublicRooms(@RequestParam(defaultValue = "") String guildId,
                                             @RequestHeader(value = "X-Internal-Token", required = false) String token) {
        if (!isAuthorized(token)) return unauthorized();
        return ResponseEntity.ok(Map.of("rooms", roomService.listPublicRooms(guildId)));
    }

    @PostMapping("rooms/random")
    public ResponseEntity<?> joinRandomRoom(@RequestBody Map<String, Object> body,
                                            @RequestHeader(value = "X-Internal-Token", required = false) String token) {
        if (!isAuthorized(token)) return unauthorized();
        String lang = body.get("lang") != null ? body.get("lang").toString() : "en";
        try {
            return ResponseEntity.ok(roomService.joinRandomRoom(body, lang));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        }
    }

    @PostMapping("rooms/{code}/join")
    public ResponseEntity<?> joinRoom(@PathVariable String code, @RequestBody Map<String, Object> body,
                                      @RequestHeader(value = "X-Internal-Token", required = false) String token) {
        if (!isAuthorized(token)) return unauthorized();
        String lang = body.get("lang") != null ? body.get("lang").toString() : "en";
        try {
            return ResponseEntity.ok(roomService.joinRoom(code, body, lang));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        }
    }

    @PostMapping("rooms/{code}/leave")
    public ResponseEntity<?> leaveRoom(@PathVariable String code, @RequestBody Map<String, Object> body,
                                       @RequestHeader(value = "X-Internal-Token", required = false) String token) {
        if (!isAuthorized(token)) return unauthorized();
        String userId = body.get("userId") != null ? body.get("userId").toString() : "";
        try {
            return ResponseEntity.ok(roomService.leaveOrCloseRoom(code, userId));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        }
    }
}
