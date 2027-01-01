package org.glitchtrap.controller;

import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.service.TriviaRoomService;
import org.glitchtrap.service.TriviaService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("api/v1/public/trivia")
public class PublicTriviaController {

    private final TriviaService triviaService;
    private final TriviaRoomService roomService;

    public PublicTriviaController(TriviaService triviaService, TriviaRoomService roomService) {
        this.triviaService = triviaService;
        this.roomService = roomService;
    }

    @GetMapping("questions")
    public ResponseEntity<?> getQuestions(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String difficulty,
            @RequestParam(defaultValue = "5") int amount,
            @RequestParam(defaultValue = "en") String lang) {
        return ResponseEntity.ok(Map.of(
                "questions", triviaService.getRandomQuestions(category, difficulty, amount, lang, false)
        ));
    }

    @PostMapping("answer")
    public ResponseEntity<?> submitAnswer(@RequestBody Map<String, Object> body) {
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

    @GetMapping("stats")
    public ResponseEntity<?> getStats() {
        return ResponseEntity.ok(triviaService.getStats());
    }

    // ---- Multiplayer Rooms (Temporary Per-Room Leaderboards, NO Global Leaderboard) ----

    @PostMapping("rooms")
    public ResponseEntity<?> createRoom(@RequestBody Map<String, Object> body) {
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
    public ResponseEntity<?> listPublicRooms(@RequestParam(defaultValue = "") String guildId) {
        return ResponseEntity.ok(Map.of("rooms", roomService.listPublicRooms(guildId)));
    }

    @GetMapping("rooms/hosted")
    public ResponseEntity<?> getHostedRoom(@RequestParam String userId,
                                           @RequestParam(defaultValue = "en") String lang) {
        Map<String, Object> room = roomService.getHostedRoom(userId, lang);
        return ResponseEntity.ok(Map.of("room", room != null ? room : Map.of()));
    }

    @PostMapping("rooms/random")
    public ResponseEntity<?> joinRandomRoom(@RequestBody Map<String, Object> body) {
        String lang = body.get("lang") != null ? body.get("lang").toString() : "en";
        try {
            return ResponseEntity.ok(roomService.joinRandomRoom(body, lang));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        }
    }

    @GetMapping("rooms/{code}")
    public ResponseEntity<?> getRoom(@PathVariable String code,
                                     @RequestParam(defaultValue = "en") String lang) {
        try {
            return ResponseEntity.ok(roomService.getRoomStateByCode(code, lang));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new FailureResponse(HttpStatus.NOT_FOUND, e.getMessage()));
        }
    }

    @PostMapping("rooms/{code}/join")
    public ResponseEntity<?> joinRoom(@PathVariable String code, @RequestBody Map<String, Object> body) {
        String lang = body.get("lang") != null ? body.get("lang").toString() : "en";
        try {
            return ResponseEntity.ok(roomService.joinRoom(code, body, lang));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        }
    }

    @PostMapping("rooms/{code}/start")
    public ResponseEntity<?> startRoom(@PathVariable String code, @RequestBody Map<String, Object> body) {
        String userId = body.get("userId") != null ? body.get("userId").toString() : "";
        String lang = body.get("lang") != null ? body.get("lang").toString() : "en";
        try {
            return ResponseEntity.ok(roomService.startRoom(code, userId, lang));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        }
    }

    @PostMapping("rooms/{code}/answer")
    public ResponseEntity<?> submitRoomAnswer(@PathVariable String code, @RequestBody Map<String, Object> body) {
        String userId = body.get("userId") != null ? body.get("userId").toString() : "";
        Integer selectedIndex = body.get("selectedIndex") instanceof Number s ? s.intValue() : -1;
        String lang = body.get("lang") != null ? body.get("lang").toString() : "en";
        try {
            return ResponseEntity.ok(roomService.submitRoomAnswer(code, userId, selectedIndex, lang));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        }
    }

    @PostMapping("rooms/{code}/next")
    public ResponseEntity<?> nextQuestion(@PathVariable String code, @RequestBody Map<String, Object> body) {
        String userId = body.get("userId") != null ? body.get("userId").toString() : "";
        String lang = body.get("lang") != null ? body.get("lang").toString() : "en";
        try {
            return ResponseEntity.ok(roomService.advanceQuestion(code, userId, lang));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        }
    }

    @PostMapping("rooms/{code}/leave")
    public ResponseEntity<?> leaveRoom(@PathVariable String code, @RequestBody Map<String, Object> body) {
        String userId = body.get("userId") != null ? body.get("userId").toString() : "";
        try {
            return ResponseEntity.ok(roomService.leaveOrCloseRoom(code, userId));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new FailureResponse(HttpStatus.BAD_REQUEST, e.getMessage()));
        }
    }
}
