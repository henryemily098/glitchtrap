package org.glitchtrap.repository;

import org.glitchtrap.model.NotificationFeed;
import org.glitchtrap.model.NotificationPlatform;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface NotificationFeedRepo extends JpaRepository<NotificationFeed, Long> {

    List<NotificationFeed> findByGuildIdOrderByCreatedAtDesc(String guildId);

    Optional<NotificationFeed> findByIdAndGuildId(Long id, String guildId);

    int countByGuildIdAndPlatform(String guildId, NotificationPlatform platform);

    boolean existsByGuildIdAndPlatformAndChannelId(String guildId, NotificationPlatform platform, String channelId);

    /**
     * "Claim lease" ala job-queue: `FOR UPDATE SKIP LOCKED` bikin instance
     * lain yang jalanin query ini di waktu bersamaan otomatis LEWATIN baris
     * yang lagi dipegang (bukan nunggu) - jadi kalau backend suatu saat
     * di-scale >1 instance, dua instance nggak akan pernah ke-assign feed
     * yang sama secara bersamaan. locked_until sebagai jaring pengaman kalau
     * instance yang klaim sebelumnya crash di tengah proses (lease basi
     * dianggap boleh diambil alih lagi).
     *
     * SENGAJA TIDAK pakai @Modifying: UPDATE ... RETURNING butuh dieksekusi
     * lewat getResultList() (bukan executeUpdate() yang dipakai @Modifying,
     * yang nggak bisa mengembalikan baris). Method ini tetap benar-benar
     * menulis ke database - caller WAJIB bungkus dengan @Transactional biasa
     * (bukan readOnly) supaya perubahannya ke-commit.
     */
    @Query(value = """
            UPDATE notification_feeds
            SET status = 'PROCESSING', locked_until = :lockedUntil
            WHERE id IN (
                SELECT id FROM notification_feeds
                WHERE (status = 'IDLE' AND next_check_at <= now())
                   OR (status = 'PROCESSING' AND locked_until < now())
                ORDER BY next_check_at
                FOR UPDATE SKIP LOCKED
                LIMIT :batchSize
            )
            RETURNING id
            """, nativeQuery = true)
    List<Number> claimDueFeeds(@Param("batchSize") int batchSize, @Param("lockedUntil") java.time.LocalDateTime lockedUntil);
}
