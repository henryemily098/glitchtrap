package org.glitchtrap.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.util.Set;

/**
 * Baca status/latency bot Discord dari Redis - lihat javadoc lengkap di
 * discord/src/utils/botHeartbeat.js buat kenapa lewat Redis (bot itu proses
 * Node.js terpisah total, sharded pula, backend Java nggak punya akses
 * langsung ke instance discord.js Client mana pun).
 * <p>
 * Tiap worker publish heartbeat-nya sendiri dengan TTL 30 detik - kalau
 * SEMUA heartbeat sudah expired/nggak ada (nggak ada worker yang publish
 * dalam 30 detik terakhir), bot dianggap OFFLINE. Kalau ada BEBERAPA
 * worker, ping yang ditampilkan adalah rata-rata dari semua worker yang
 * lagi online.
 */
@Service
public class BotHeartbeatService {

    private static final Logger log = LoggerFactory.getLogger(BotHeartbeatService.class);
    private static final String HEARTBEAT_KEY_PATTERN = "bot:heartbeat:*";

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public BotHeartbeatService(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    public record BotStatus(boolean online, int averagePingMs, int activeWorkers) {}

    public BotStatus getStatus() {
        try {
            Set<String> keys = redisTemplate.keys(HEARTBEAT_KEY_PATTERN);
            if (keys == null || keys.isEmpty()) return new BotStatus(false, 0, 0);

            long totalPing = 0;
            int count = 0;
            for (String key : keys) {
                String raw = redisTemplate.opsForValue().get(key);
                if (raw == null) continue; // race: key sempat kebaca di keys() tapi keburu expired
                JsonNode node = objectMapper.readTree(raw);
                totalPing += node.path("ping").asLong(0);
                count++;
            }

            if (count == 0) return new BotStatus(false, 0, 0);
            return new BotStatus(true, (int) Math.round((double) totalPing / count), count);
        } catch (Exception e) {
            log.warn("Gagal baca status heartbeat bot dari Redis", e);
            return new BotStatus(false, 0, 0);
        }
    }
}
