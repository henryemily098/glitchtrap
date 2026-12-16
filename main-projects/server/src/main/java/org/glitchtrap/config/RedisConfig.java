package org.glitchtrap.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.glitchtrap.redis.MusicStateSubscriber;
import org.springframework.data.redis.listener.PatternTopic;
import org.springframework.data.redis.listener.RedisMessageListenerContainer;

@Configuration
public class RedisConfig {

    /**
     * Dipakai untuk publish command (SET_VOLUME, PAUSE, dll) ke channel
     * "music:command:{guildId}" dan (kalau perlu) baca cache
     * "music:state:last:{guildId}" yang ditulis bot. String-based karena
     * payload sudah berupa JSON siap pakai dari kedua sisi (Java & Node.js),
     * jadi tidak perlu serializer Java-spesifik yang justru bikin ribet
     * interop lintas bahasa.
     */
    @Bean
    public StringRedisTemplate stringRedisTemplate(RedisConnectionFactory connectionFactory) {
        return new StringRedisTemplate(connectionFactory);
    }

    /**
     * Listener container terpisah dari koneksi utama - Redis pub/sub subscribe
     * memblok koneksi untuk perintah lain, jadi Spring Data Redis otomatis
     * memakai koneksi khusus di belakang layar untuk container ini.
     */
    @Bean
    public RedisMessageListenerContainer redisMessageListenerContainer(
            RedisConnectionFactory connectionFactory,
            MusicStateSubscriber musicStateSubscriber
    ) {
        RedisMessageListenerContainer container = new RedisMessageListenerContainer();
        container.setConnectionFactory(connectionFactory);
        // Pattern subscribe: satu listener menangkap state SEMUA guild
        // ("music:state:123", "music:state:456", ...) daripada subscribe
        // per-guild secara dinamis - jauh lebih murah untuk banyak guild aktif.
        container.addMessageListener(musicStateSubscriber, new PatternTopic("music:state:*"));
        return container;
    }
}
