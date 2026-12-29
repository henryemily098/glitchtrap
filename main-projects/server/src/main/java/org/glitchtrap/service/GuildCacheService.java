package org.glitchtrap.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

@Service
public class GuildCacheService {

    private static final Logger log = LoggerFactory.getLogger(GuildCacheService.class);
    private static final String INVALIDATION_CHANNEL = "guild:cache:invalidate";

    public static final String CONFIG_PREFIX = "guild:config:";
    public static final String MODERATION_PREFIX = "guild:moderation:";
    public static final String PUNISHMENTS_PREFIX = "guild:punishments:";
    public static final String LEVELING_PREFIX = "guild:leveling:";
    public static final String LEVEL_REWARDS_PREFIX = "guild:leveling_rewards:";
    public static final String STARBOARD_PREFIX = "guild:starboard:";
    public static final String WELCOME_PREFIX = "guild:welcome:";
    public static final String MINIGAMES_PREFIX = "guild:minigames:";
    public static final String BADWORDS_PREFIX = "guild:badwords:";

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;

    public GuildCacheService(StringRedisTemplate redisTemplate, ObjectMapper objectMapper) {
        this.redisTemplate = redisTemplate;
        this.objectMapper = objectMapper;
    }

    /**
     * Tulis nilai ke Redis (no expiry - selalu di-refresh tiap kali admin
     * save dari dashboard) lalu broadcast invalidation, supaya in-memory
     * cache di setiap proses bot Discord langsung dibuang dan wajib re-fetch
     * di command berikutnya. Kalau ini gagal, cuma di-log - jangan sampai
     * kegagalan cache bikin gagal simpan config-nya sendiri (Postgres tetap
     * source of truth).
     */
    public void put(String keyPrefix, String guildId, Object value) {
        String key = keyPrefix + guildId;
        try {
            String json = objectMapper.writeValueAsString(value);
            redisTemplate.opsForValue().set(key, json);
            redisTemplate.convertAndSend(INVALIDATION_CHANNEL, key);
        } catch (Exception e) {
            log.error("Gagal cache {} ke Redis buat guild {}", keyPrefix, guildId, e);
        }
    }
}
