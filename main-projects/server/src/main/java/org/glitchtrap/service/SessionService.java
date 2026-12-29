package org.glitchtrap.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Duration;
import java.util.Base64;
import java.util.Optional;

/**
 * Sesi login dashboard. Access/refresh token Discord disimpan DI SINI (Redis),
 * bukan di dalam JWT - JWT hanya ditandatangani, isinya bisa dibaca siapa pun.
 * Juga menerbitkan tiket sekali pakai untuk WebSocket, supaya JWT tidak perlu
 * diberikan ke JavaScript browser atau ditaruh di URL.
 */
@Service
public class SessionService {

    public static final Duration SESSION_TTL = Duration.ofHours(24);
    private static final Duration TICKET_TTL = Duration.ofSeconds(30);
    private static final String SESSION_PREFIX = "session:";
    private static final String TICKET_PREFIX = "ws-ticket:";

    public record DiscordSession(String userId, String accessToken, String refreshToken) {}
    public record WsTicket(String userId, String guildId) {}

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;
    private final SecureRandom random = new SecureRandom();

    public SessionService(StringRedisTemplate redisTemplate, ObjectMapper objectMapper) {
        this.redisTemplate = redisTemplate;
        this.objectMapper = objectMapper;
    }

    public String createSession(String userId, String accessToken, String refreshToken) {
        String sessionId = randomId();
        write(SESSION_PREFIX + sessionId, new DiscordSession(userId, accessToken, refreshToken), SESSION_TTL);
        return sessionId;
    }

    public Optional<DiscordSession> findSession(String sessionId) {
        if (sessionId == null || sessionId.isBlank()) return Optional.empty();
        return read(redisTemplate.opsForValue().get(SESSION_PREFIX + sessionId), DiscordSession.class);
    }

    public void deleteSession(String sessionId) {
        redisTemplate.delete(SESSION_PREFIX + sessionId);
    }

    public String createWsTicket(String userId, String guildId) {
        String ticket = randomId();
        write(TICKET_PREFIX + ticket, new WsTicket(userId, guildId), TICKET_TTL);
        return ticket;
    }

    /** Sekali pakai: tiket langsung dihapus saat dibaca. */
    public Optional<WsTicket> consumeWsTicket(String ticket) {
        if (ticket == null || ticket.isBlank()) return Optional.empty();
        return read(redisTemplate.opsForValue().getAndDelete(TICKET_PREFIX + ticket), WsTicket.class);
    }

    private String randomId() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private void write(String key, Object value, Duration ttl) {
        try {
            redisTemplate.opsForValue().set(key, objectMapper.writeValueAsString(value), ttl);
        } catch (Exception e) {
            throw new IllegalStateException("Gagal menyimpan sesi ke Redis", e);
        }
    }

    private <T> Optional<T> read(String json, Class<T> type) {
        if (json == null) return Optional.empty();
        try {
            return Optional.of(objectMapper.readValue(json, type));
        } catch (Exception e) {
            return Optional.empty();
        }
    }
}
