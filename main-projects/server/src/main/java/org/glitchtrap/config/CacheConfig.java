package org.glitchtrap.config;

import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.cache.RedisCacheManager;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.serializer.GenericJackson2JsonRedisSerializer;
import org.springframework.data.redis.serializer.RedisSerializationContext;

import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

@Configuration
@EnableCaching
public class CacheConfig {

    @Bean
    public CacheManager cacheManager(RedisConnectionFactory connectionFactory)
    {
        RedisCacheConfiguration defaultConfig = RedisCacheConfiguration.defaultCacheConfig()
                .entryTtl(Duration.ofMinutes(30))
                .serializeValuesWith(
                        RedisSerializationContext.SerializationPair.fromSerializer(
                                new GenericJackson2JsonRedisSerializer()
                        )
                )
                .disableCachingNullValues();

        // Avatar (bot Glitchtrap sendiri & channel YouTube) dipakai buat embed
        // notifikasi - jarang banget berubah, dan dipanggil di HOT PATH scheduler
        // notifikasi (tiap kali ada video/live baru terdeteksi). TTL lebih panjang
        // dari default supaya nggak nge-hit Discord API/scrape halaman YouTube
        // berulang-ulang cuma buat data yang praktis statis.
        RedisCacheConfiguration longLivedAvatarConfig = defaultConfig.entryTtl(Duration.ofHours(12));

        Map<String, RedisCacheConfiguration> perCacheConfig = new HashMap<>();
        // Menentukan siapa yang boleh mengatur sebuah server: admin yang dicabut
        // haknya tidak boleh tetap punya akses terlalu lama.
        perCacheConfig.put("discord_guilds", defaultConfig.entryTtl(Duration.ofMinutes(5)));
        perCacheConfig.put("discord_user_guilds", defaultConfig.entryTtl(Duration.ofMinutes(5)));
        perCacheConfig.put("discord_users", defaultConfig);
        perCacheConfig.put("discord_guild", defaultConfig);
        perCacheConfig.put("discord_bot_user", longLivedAvatarConfig);
        perCacheConfig.put("youtube_channel_avatar", longLivedAvatarConfig);

        return RedisCacheManager.builder(connectionFactory)
                .cacheDefaults(defaultConfig)
                .withInitialCacheConfigurations(perCacheConfig)
                .build();
    }


}
