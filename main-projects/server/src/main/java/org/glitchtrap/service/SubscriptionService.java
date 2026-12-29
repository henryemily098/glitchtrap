package org.glitchtrap.service;

import org.glitchtrap.dto.CreateSubscriptionRequest;
import org.glitchtrap.dto.SubscriptionDto;
import org.glitchtrap.dto.UpdateSubscriptionRequest;
import org.glitchtrap.model.Subscription;
import org.glitchtrap.repository.SubscriptionRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class SubscriptionService {

    public static final Set<String> VALID_TARGET_TYPES = Set.of("GUILD", "USER");
    public static final Set<String> VALID_STATUSES = Set.of("active", "revoked", "expired");
    public static final Set<String> VALID_PLANS = Set.of("pro", "premium", "enterprise");
    public static final Set<String> VALID_SOURCES = Set.of("manual", "giveaway", "promo", "payment");

    private final SubscriptionRepository subscriptionRepository;

    public SubscriptionService(SubscriptionRepository subscriptionRepository) {
        this.subscriptionRepository = subscriptionRepository;
    }

    public List<SubscriptionDto> listAll(String statusFilter, String targetTypeFilter, String search) {
        String normalizedStatus = normalizeNullable(statusFilter);
        String normalizedType = targetTypeFilter != null && !targetTypeFilter.isBlank()
                ? targetTypeFilter.trim().toUpperCase(Locale.ROOT) : null;
        String q = search != null && !search.isBlank() ? search.trim().toLowerCase(Locale.ROOT) : null;

        return subscriptionRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(SubscriptionDto::from)
                .filter(dto -> normalizedStatus == null || "all".equals(normalizedStatus) || normalizedStatus.equalsIgnoreCase(dto.effectiveStatus()))
                .filter(dto -> normalizedType == null || "ALL".equals(normalizedType) || normalizedType.equalsIgnoreCase(dto.targetType()))
                .filter(dto -> {
                    if (q == null) return true;
                    return (dto.targetId() != null && dto.targetId().toLowerCase(Locale.ROOT).contains(q))
                            || (dto.plan() != null && dto.plan().toLowerCase(Locale.ROOT).contains(q))
                            || (dto.source() != null && dto.source().toLowerCase(Locale.ROOT).contains(q))
                            || (dto.note() != null && dto.note().toLowerCase(Locale.ROOT).contains(q));
                })
                .collect(Collectors.toList());
    }

    public Map<String, Long> getSummary() {
        List<SubscriptionDto> all = subscriptionRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(SubscriptionDto::from)
                .toList();

        long active = all.stream().filter(s -> "active".equalsIgnoreCase(s.effectiveStatus())).count();
        long lifetime = all.stream().filter(s -> "active".equalsIgnoreCase(s.effectiveStatus()) && s.lifetime()).count();
        long expired = all.stream().filter(s -> "expired".equalsIgnoreCase(s.effectiveStatus())).count();
        long revoked = all.stream().filter(s -> "revoked".equalsIgnoreCase(s.effectiveStatus())).count();

        Map<String, Long> map = new LinkedHashMap<>();
        map.put("total", (long) all.size());
        map.put("active", active);
        map.put("lifetime", lifetime);
        map.put("expired", expired);
        map.put("revoked", revoked);
        return map;
    }

    public SubscriptionDto giveSubscription(CreateSubscriptionRequest req, String actorDiscordId) {
        if (req == null) throw new IllegalArgumentException("Payload tidak boleh kosong.");

        String targetType = req.targetType() != null ? req.targetType().trim().toUpperCase(Locale.ROOT) : "";
        if (!VALID_TARGET_TYPES.contains(targetType)) {
            throw new IllegalArgumentException("Target type harus GUILD atau USER.");
        }

        String targetId = req.targetId() != null ? req.targetId().trim() : "";
        if (targetId.isEmpty() || !targetId.matches("^\\d{5,30}$")) {
            throw new IllegalArgumentException("Discord ID target tidak valid (hanya angka).");
        }

        String plan = req.plan() != null ? req.plan().trim().toLowerCase(Locale.ROOT) : "";
        if (!VALID_PLANS.contains(plan)) {
            throw new IllegalArgumentException("Plan tidak valid. Pilihan: pro, premium, enterprise.");
        }

        String source = req.source() != null && !req.source().isBlank()
                ? req.source().trim().toLowerCase(Locale.ROOT) : "manual";
        if (!VALID_SOURCES.contains(source)) {
            source = "manual";
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime expiresAt;
        if (Boolean.TRUE.equals(req.lifetime())) {
            expiresAt = null;
        } else if (req.expiresAt() != null && !req.expiresAt().isBlank()) {
            expiresAt = parseExpiry(req.expiresAt().trim());
        } else if (req.durationDays() != null && req.durationDays() > 0) {
            expiresAt = now.plusDays(req.durationDays());
        } else {
            expiresAt = now.plusDays(30);
        }

        Subscription sub = new Subscription();
        sub.setTargetType(targetType);
        sub.setTargetId(targetId);
        sub.setPlan(plan);
        sub.setStatus("active");
        sub.setSource(source);
        sub.setStartsAt(now);
        sub.setExpiresAt(expiresAt);
        sub.setGrantedBy(actorDiscordId);
        sub.setNote(req.note() != null && !req.note().isBlank() ? req.note().trim() : null);

        return SubscriptionDto.from(subscriptionRepository.save(sub));
    }

    public Optional<SubscriptionDto> updateSubscription(Long id, UpdateSubscriptionRequest req) {
        if (req == null) throw new IllegalArgumentException("Payload tidak boleh kosong.");
        Optional<Subscription> opt = subscriptionRepository.findById(id);
        if (opt.isEmpty()) return Optional.empty();

        Subscription sub = opt.get();

        if (req.plan() != null && !req.plan().isBlank()) {
            String plan = req.plan().trim().toLowerCase(Locale.ROOT);
            if (!VALID_PLANS.contains(plan)) {
                throw new IllegalArgumentException("Plan tidak valid. Pilihan: pro, premium, enterprise.");
            }
            sub.setPlan(plan);
        }

        if (req.status() != null && !req.status().isBlank()) {
            String status = req.status().trim().toLowerCase(Locale.ROOT);
            if (!VALID_STATUSES.contains(status)) {
                throw new IllegalArgumentException("Status tidak valid. Pilihan: active, revoked, expired.");
            }
            sub.setStatus(status);
        }

        if (req.source() != null && !req.source().isBlank()) {
            String source = req.source().trim().toLowerCase(Locale.ROOT);
            if (VALID_SOURCES.contains(source)) {
                sub.setSource(source);
            }
        }

        if (Boolean.TRUE.equals(req.lifetime())) {
            sub.setExpiresAt(null);
        } else if (req.expiresAt() != null && !req.expiresAt().isBlank()) {
            sub.setExpiresAt(parseExpiry(req.expiresAt().trim()));
        } else if (req.extendDays() != null && req.extendDays() > 0) {
            LocalDateTime now = LocalDateTime.now();
            LocalDateTime base = (sub.getExpiresAt() != null && sub.getExpiresAt().isAfter(now))
                    ? sub.getExpiresAt() : now;
            sub.setExpiresAt(base.plusDays(req.extendDays()));
            if ("expired".equalsIgnoreCase(sub.getStatus())) {
                sub.setStatus("active");
            }
        }

        if (req.note() != null) {
            sub.setNote(req.note().isBlank() ? null : req.note().trim());
        }

        return Optional.of(SubscriptionDto.from(subscriptionRepository.save(sub)));
    }

    public boolean deleteSubscription(Long id) {
        if (!subscriptionRepository.existsById(id)) return false;
        subscriptionRepository.deleteById(id);
        return true;
    }

    /**
     * Helper siap pakai untuk pengecekan entitlement nanti ketika fitur
     * berbayar sudah ditentukan. Saat ini belum dipanggil oleh fitur mana pun.
     */
    public Optional<SubscriptionDto> getActiveSubscription(String targetType, String targetId) {
        if (targetType == null || targetId == null) return Optional.empty();
        String normalizedType = targetType.trim().toUpperCase(Locale.ROOT);
        LocalDateTime now = LocalDateTime.now();
        return subscriptionRepository.findByTargetTypeAndTargetIdOrderByCreatedAtDesc(normalizedType, targetId.trim())
                .stream()
                .filter(s -> "active".equalsIgnoreCase(s.getStatus()))
                .filter(s -> s.getExpiresAt() == null || s.getExpiresAt().isAfter(now))
                .findFirst()
                .map(SubscriptionDto::from);
    }

    public boolean hasActivePlan(String targetType, String targetId, String requiredPlan) {
        Optional<SubscriptionDto> active = getActiveSubscription(targetType, targetId);
        if (active.isEmpty()) return false;
        if (requiredPlan == null || requiredPlan.isBlank()) return true;
        return planRank(active.get().plan()) >= planRank(requiredPlan);
    }

    private int planRank(String plan) {
        if (plan == null) return 0;
        return switch (plan.toLowerCase(Locale.ROOT)) {
            case "pro" -> 1;
            case "premium" -> 2;
            case "enterprise" -> 3;
            default -> 0;
        };
    }

    private LocalDateTime parseExpiry(String raw) {
        try {
            return LocalDateTime.parse(raw);
        } catch (DateTimeParseException ignored) {
            try {
                return LocalDate.parse(raw).atTime(23, 59, 59);
            } catch (DateTimeParseException e) {
                throw new IllegalArgumentException("Format tanggal kedaluwarsa tidak valid.");
            }
        }
    }

    private String normalizeNullable(String value) {
        return (value == null || value.isBlank()) ? null : value.trim().toLowerCase(Locale.ROOT);
    }
}
