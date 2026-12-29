package org.glitchtrap.repository;

import org.glitchtrap.model.Subscription;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {
    List<Subscription> findAllByOrderByCreatedAtDesc();
    List<Subscription> findByTargetTypeAndTargetIdOrderByCreatedAtDesc(String targetType, String targetId);
}
