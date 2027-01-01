package org.glitchtrap.controller;

import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.security.DiscordAuthenticationToken;
import org.glitchtrap.service.TriviaService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("api/v1/trivia")
public class TriviaController {

    private final TriviaService triviaService;

    public TriviaController(TriviaService triviaService) {
        this.triviaService = triviaService;
    }

    @PostMapping("submit")
    public ResponseEntity<?> submitQuestion(@RequestBody Map<String, Object> body, Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        String userId = auth.getDiscordUserId();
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

    @GetMapping("mine")
    public ResponseEntity<?> getMySubmissions(Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        return ResponseEntity.ok(Map.of("submissions", triviaService.getMySubmissions(auth.getDiscordUserId())));
    }
}
