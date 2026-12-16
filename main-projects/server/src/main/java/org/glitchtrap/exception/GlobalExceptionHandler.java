package org.glitchtrap.exception;

import org.glitchtrap.model.FailureResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<FailureResponse> handleBadRequest(IllegalArgumentException ex) {
        log.warn("Bad request: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(new FailureResponse(HttpStatus.BAD_REQUEST, ex.getMessage()));
    }

    @ExceptionHandler(DiscordApiException.class)
    public ResponseEntity<FailureResponse> handleDiscordApiException(DiscordApiException ex) {
        log.error("Discord API error: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                .body(new FailureResponse(HttpStatus.BAD_GATEWAY, "Gagal menghubungi Discord API, coba lagi nanti."));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<FailureResponse> handleUnexpected(Exception ex) {
        log.error("Unhandled exception", ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new FailureResponse(HttpStatus.INTERNAL_SERVER_ERROR, "Terjadi kesalahan pada server."));
    }
}
