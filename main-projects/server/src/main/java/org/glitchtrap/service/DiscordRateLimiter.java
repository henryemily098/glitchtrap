package org.glitchtrap.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.time.Instant;

@Component
public class DiscordRateLimiter {

    private static final Logger log = LoggerFactory.getLogger(DiscordRateLimiter.class);
    private static final int GLOBAL_BOT_LIMIT_PER_SECOND = 45; // limit asli Discord ~50/s, disisakan headroom
    private static final String KEY_PREFIX = "ratelimit:discord:bot:global:";

    private final StringRedisTemplate redisTemplate;

    public DiscordRateLimiter(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    /**
     * Menunggu (non-blocking) sampai ada "slot" tersedia di jendela detik berjalan, dikoordinasikan
     * lewat Redis supaya berlaku across semua instance yang scale horizontal, bukan cuma per-instance.
     */
    public Mono<Void> acquireGlobalBotSlot() {
        return Mono.defer(() -> {
            String key = KEY_PREFIX + Instant.now().getEpochSecond();
            Long count = redisTemplate.opsForValue().increment(key);
            if (count != null && count == 1L) {
                redisTemplate.expire(key, Duration.ofSeconds(2));
            }

            if (count != null && count > GLOBAL_BOT_LIMIT_PER_SECOND) {
                log.warn("Global bot rate limit tercapai ({} request pada detik ini), menunda 250ms", count);
                return Mono.delay(Duration.ofMillis(250)).then(acquireGlobalBotSlot());
            }
            return Mono.empty();
        });
    }
}
