package org.glitchtrap.exception;

public class DiscordApiException extends RuntimeException {
    public DiscordApiException(String message, Throwable cause) {
        super(message, cause);
    }

    public DiscordApiException(String message) {
        super(message);
    }
}
