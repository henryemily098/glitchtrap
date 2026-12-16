package org.glitchtrap.service;

import org.glitchtrap.model.FeedStatus;
import org.glitchtrap.model.NotificationFeed;
import org.glitchtrap.repository.NotificationFeedRepo;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Operasi database murni buat pola "claim lease" - SENGAJA dipisah jadi
 * service/bean tersendiri (bukan method private di scheduler) supaya
 * @Transactional-nya benar-benar kepakai lewat proxy Spring (kalau
 * dipanggil via this.method() dalam class yang sama, @Transactional
 * DIABAIKAN - itu keterbatasan proxy AOP Spring). Method di sini transaksinya
 * SENGAJA pendek (murni baca/tulis database, tanpa panggilan API eksternal
 * di dalamnya) - panggilan ke YouTube/Twitch/Discord dilakukan scheduler DI
 * LUAR transaksi ini.
 */
@Service
public class NotificationLeaseService {

    private final NotificationFeedRepo notificationFeedRepo;

    @Value("${notification.check-interval-seconds}")
    private int checkIntervalSeconds;

    private static final int LEASE_MINUTES = 5; // jaring pengaman kalau instance crash di tengah proses
    private static final int NOT_FOUND_THRESHOLD = 3; // baru dihapus setelah gagal ditemukan 3x BERTURUT-TURUT, bukan sekali gagal

    public NotificationLeaseService(NotificationFeedRepo notificationFeedRepo) {
        this.notificationFeedRepo = notificationFeedRepo;
    }

    @Transactional
    public List<NotificationFeed> claimBatch(int batchSize) {
        List<Number> ids = notificationFeedRepo.claimDueFeeds(batchSize, LocalDateTime.now().plusMinutes(LEASE_MINUTES));
        if (ids.isEmpty()) return List.of();

        List<Long> longIds = new ArrayList<>();
        for (Number id : ids) longIds.add(id.longValue());
        return notificationFeedRepo.findAllById(longIds);
    }

    /**
     * Tandai feed selesai diproses DENGAN SUKSES (channel-nya valid,
     * terlepas ada konten baru atau tidak), lepas lease-nya, dan reset
     * `not_found_streak` ke 0 - karena barusan channel ini kebukti masih
     * ada. `newLastNotifiedId` null berarti "tidak ada konten baru yang
     * perlu ditandai" (last_notified_id dibiarkan seperti semula).
     */
    @Transactional
    public void markProcessed(Long feedId, String newLastNotifiedId) {
        notificationFeedRepo.findById(feedId).ifPresent(feed -> {
            if (newLastNotifiedId != null) feed.setLastNotifiedId(newLastNotifiedId);
            feed.setNotFoundStreak(0);
            feed.setStatus(FeedStatus.IDLE);
            feed.setLockedUntil(null);
            feed.setNextCheckAt(LocalDateTime.now().plusSeconds(checkIntervalSeconds));
            notificationFeedRepo.save(feed);
        });
    }

    /**
     * Channel kelihatan "tidak ada" saat dicek - TAPI belum tentu beneran
     * hilang (bisa false-positive: gangguan jaringan sesaat, atau platform
     * sumbernya sempat balikin error keliru). Baru benar-benar dihapus
     * setelah gagal berturut-turut sejumlah NOT_FOUND_THRESHOLD kali -
     * kegagalan tunggal cuma menaikkan counter & feed dicoba lagi di siklus
     * berikutnya seperti biasa.
     *
     * @return true kalau feed ini akhirnya dihapus di pemanggilan ini.
     */
    @Transactional
    public boolean recordNotFoundAndMaybeDelete(Long feedId) {
        return notificationFeedRepo.findById(feedId).map(feed -> {
            int streak = feed.getNotFoundStreak() + 1;

            if (streak >= NOT_FOUND_THRESHOLD) {
                notificationFeedRepo.delete(feed);
                return true;
            }

            feed.setNotFoundStreak(streak);
            feed.setStatus(FeedStatus.IDLE);
            feed.setLockedUntil(null);
            feed.setNextCheckAt(LocalDateTime.now().plusSeconds(checkIntervalSeconds));
            notificationFeedRepo.save(feed);
            return false;
        }).orElse(false);
    }
}
