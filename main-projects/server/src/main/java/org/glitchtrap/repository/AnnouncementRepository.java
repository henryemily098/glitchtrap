package org.glitchtrap.repository;

import org.glitchtrap.model.Announcement;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AnnouncementRepository extends JpaRepository<Announcement, Long> {
    Page<Announcement> findByGuildIdOrderBySentAtDesc(String guildId, Pageable pageable);
    Optional<Announcement> findByIdAndGuildId(Long id, String guildId);
}
