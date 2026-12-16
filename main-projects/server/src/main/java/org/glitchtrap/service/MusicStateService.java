package org.glitchtrap.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

/**
 * Baca status playback musik LIVE dari Redis - kunci & bentuk JSON-nya
 * ditulis oleh bot Discord (lihat discord/src/utils/musicState.js:
 * broadcastState()), bukan oleh backend. Backend di sini murni CONSUMER,
 * bukan pemilik data ini - dipakai buat 1 hal doang: mencegah admin
 * mematikan fitur Music Entity selagi ada yang lagi dengerin lagu.
 *
 * Key `music:state:last:{guildId}` selalu punya TTL pendek (180 detik) dan
 * DI-REFRESH ulang setiap ada event player (termasuk playerDestroy yang
 * langsung menulis isPlaying:false) - jadi kalau key ini tidak ada sama
 * sekali, aman diasumsikan "tidak sedang ada yang main" (bukan cuma soal
 * TTL kedaluwarsa wajar, tapi juga fail-safe kalau bot lagi down).
 */
@Service
public class MusicStateService {

    private static final Logger log = LoggerFactory.getLogger(MusicStateService.class);
    private static final String STATE_KEY_PREFIX = "music:state:last:";

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;

    public MusicStateService(StringRedisTemplate redisTemplate, ObjectMapper objectMapper) {
        this.redisTemplate = redisTemplate;
        this.objectMapper = objectMapper;
    }

    /** true kalau Glitchtrap SEKARANG lagi memutar lagu (bukan cuma tersambung ke voice channel) di guild ini. */
    public boolean isPlaying(String guildId) {
        try {
            String json = redisTemplate.opsForValue().get(STATE_KEY_PREFIX + guildId);
            if (json == null) return false;

            JsonNode node = objectMapper.readTree(json);
            return node.path("isPlaying").asBoolean(false);
        } catch (Exception e) {
            // Fail-open: kalau Redis lagi bermasalah, jangan sampai admin
            // KETERKUNCI nggak bisa ubah config sama sekali gara-gara itu -
            // lebih baik izinkan (kasus ini jarang & bukan hal fatal).
            log.warn("Gagal membaca status musik guild {}, anggap TIDAK sedang memutar (fail-open)", guildId, e);
            return false;
        }
    }
}
