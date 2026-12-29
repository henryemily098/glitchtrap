package org.glitchtrap.controller;

import org.glitchtrap.model.Announcement;
import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.repository.AnnouncementRepository;
import org.glitchtrap.security.DiscordAuthenticationToken;
import org.glitchtrap.service.DiscordService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("api/v1/announcement")
public class AnnouncementController {

    private static final Logger log = LoggerFactory.getLogger(AnnouncementController.class);

    // Batas default saat ini = 2 gambar (siap dinaikkan nanti saat sistem subscription diberlakukan)
    private static final int MAX_IMAGES = 2;
    private static final long MAX_IMAGE_SIZE_BYTES = 8L * 1024 * 1024;
    private static final int MAX_CONTENT_LENGTH = 2000;
    private static final Set<String> ALLOWED_IMAGE_TYPES = Set.of(
            "image/png", "image/jpeg", "image/webp", "image/gif"
    );

    private final DiscordService discordService;
    private final AnnouncementRepository announcementRepository;

    public AnnouncementController(DiscordService discordService, AnnouncementRepository announcementRepository) {
        this.discordService = discordService;
        this.announcementRepository = announcementRepository;
    }

    private boolean isEligible(DiscordAuthenticationToken auth, String guildId) {
        return discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken());
    }

    @SuppressWarnings("unchecked")
    @PostMapping(value = "{id}/send", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> sendAnnouncement(
            @PathVariable("id") String guildId,
            @RequestParam("channelId") String channelId,
            @RequestParam(value = "content", required = false, defaultValue = "") String content,
            @RequestParam(value = "mentionType", required = false, defaultValue = "none") String mentionType,
            @RequestParam(value = "mentionRoleId", required = false, defaultValue = "") String mentionRoleId,
            @RequestParam(value = "images", required = false) List<MultipartFile> images,
            Authentication authentication
    ) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!isEligible(auth, guildId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        if (channelId == null || !channelId.matches("\\d{5,30}")) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new FailureResponse(HttpStatus.BAD_REQUEST, "Channel tujuan tidak valid."));
        }

        // Pastikan channel benar-benar milik guild yang diminta
        Map<String, Object> guild = discordService.getGuild(guildId);
        if (guild == null || guild.get("channels") == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new FailureResponse(HttpStatus.NOT_FOUND, "Server tidak ditemukan."));
        }
        List<Map<String, Object>> channels = (List<Map<String, Object>>) guild.get("channels");
        boolean channelInGuild = channels.stream()
                .anyMatch(c -> channelId.equals(String.valueOf(c.get("id"))));
        if (!channelInGuild) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new FailureResponse(HttpStatus.BAD_REQUEST, "Channel tujuan bukan bagian dari server ini."));
        }

        // Filter & validasi gambar (maksimal MAX_IMAGES)
        List<MultipartFile> validImages = new ArrayList<>();
        if (images != null) {
            for (MultipartFile file : images) {
                if (file != null && !file.isEmpty()) {
                    validImages.add(file);
                }
            }
        }
        if (validImages.size() > MAX_IMAGES) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new FailureResponse(HttpStatus.BAD_REQUEST, "Maksimal " + MAX_IMAGES + " gambar yang dapat dikirim."));
        }
        for (MultipartFile file : validImages) {
            String mime = file.getContentType();
            if (mime == null || !ALLOWED_IMAGE_TYPES.contains(mime.toLowerCase(Locale.ROOT))) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(new FailureResponse(HttpStatus.BAD_REQUEST, "Format gambar tidak didukung. Gunakan PNG, JPG, WEBP, atau GIF."));
            }
            if (file.getSize() > MAX_IMAGE_SIZE_BYTES) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(new FailureResponse(HttpStatus.BAD_REQUEST, "Ukuran gambar maksimal 8 MB per file."));
            }
        }

        // Susun prefix mention tanpa mengecek izin @everyone sesuai aturan dashboard
        String trimmedContent = content == null ? "" : content.trim();
        String mentionPrefix = "";
        boolean allowEveryone = false;
        List<String> allowedRoleIds = new ArrayList<>();

        switch (mentionType == null ? "none" : mentionType.toLowerCase(Locale.ROOT)) {
            case "everyone" -> {
                allowEveryone = true;
                if (!trimmedContent.startsWith("@everyone")) {
                    mentionPrefix = "@everyone";
                }
            }
            case "here" -> {
                allowEveryone = true;
                if (!trimmedContent.startsWith("@here")) {
                    mentionPrefix = "@here";
                }
            }
            case "role" -> {
                if (mentionRoleId != null && mentionRoleId.matches("\\d{5,30}")) {
                    allowedRoleIds.add(mentionRoleId);
                    String roleTag = "<@&" + mentionRoleId + ">";
                    if (!trimmedContent.startsWith(roleTag)) {
                        mentionPrefix = roleTag;
                    }
                }
            }
            default -> {
                // tanpa mention
            }
        }

        String finalMessage;
        if (!mentionPrefix.isEmpty() && !trimmedContent.isEmpty()) {
            finalMessage = mentionPrefix + "\n" + trimmedContent;
        } else if (!mentionPrefix.isEmpty()) {
            finalMessage = mentionPrefix;
        } else {
            finalMessage = trimmedContent;
        }

        if (finalMessage.isEmpty() && validImages.isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new FailureResponse(HttpStatus.BAD_REQUEST, "Isi pesan atau lampirkan minimal 1 gambar."));
        }
        if (finalMessage.length() > MAX_CONTENT_LENGTH) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new FailureResponse(HttpStatus.BAD_REQUEST, "Panjang pesan maksimal " + MAX_CONTENT_LENGTH + " karakter (termasuk mention)."));
        }

        try {
            Map<String, Object> result = discordService.sendChannelMessage(
                    channelId,
                    finalMessage,
                    validImages,
                    allowEveryone,
                    allowedRoleIds
            );

            String messageId = result != null && result.get("id") != null ? String.valueOf(result.get("id")) : null;
            Long recordId = null;
            if (messageId != null) {
                String sentById = auth.getDiscordUserId();
                String sentByName = sentById;
                try {
                    Map<String, Object> sender = discordService.getUserById(sentById);
                    if (sender != null && sender.get("username") != null) {
                        sentByName = String.valueOf(sender.get("username"));
                    }
                } catch (Exception ignored) {
                    // Fallback ke ID jika gagal ambil username
                }
                Announcement saved = announcementRepository.save(
                        new Announcement(guildId, channelId, messageId, sentById, sentByName)
                );
                recordId = saved.getId();
            }

            Map<String, Object> response = new LinkedHashMap<>();
            response.put("id", recordId);
            response.put("messageId", messageId);
            response.put("channelId", channelId);
            response.put("sentAt", Instant.now().toString());
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (Exception e) {
            log.error("[Announcement/{}] Gagal mengirim pengumuman ke channel {}: {}", guildId, channelId, e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(new FailureResponse(HttpStatus.BAD_GATEWAY, "Gagal mengirim pengumuman ke Discord. Pastikan bot memiliki izin Send Messages & Attach Files di channel tersebut."));
        }
    }

    /** Daftar riwayat pengumuman (pointer ringan dari DB, urut terbaru). */
    @SuppressWarnings("unchecked")
    @GetMapping("{id}/history")
    public ResponseEntity<?> getHistory(
            @PathVariable("id") String guildId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            Authentication authentication
    ) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!isEligible(auth, guildId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 50);

        Map<String, String> channelNames = new HashMap<>();
        try {
            Map<String, Object> guild = discordService.getGuild(guildId);
            if (guild != null && guild.get("channels") instanceof List<?> list) {
                for (Object item : list) {
                    if (item instanceof Map<?, ?> ch) {
                        Object chId = ch.get("id");
                        Object chName = ch.get("name");
                        if (chId != null && chName != null) {
                            channelNames.put(String.valueOf(chId), String.valueOf(chName));
                        }
                    }
                }
            }
        } catch (Exception ignored) {
            // Biarkan channelNames kosong jika guild info tidak tersedia sementara
        }

        Page<Announcement> resultPage = announcementRepository.findByGuildIdOrderBySentAtDesc(
                guildId, PageRequest.of(safePage, safeSize)
        );

        // Verifikasi apakah pesan di halaman ini masih ada di Discord.
        // Hapus otomatis dari database HANYA bila Discord mengembalikan 404 (msg == null).
        List<Announcement> staleRecords = new ArrayList<>();
        for (Announcement a : resultPage.getContent()) {
            try {
                Map<String, Object> msg = discordService.getChannelMessage(a.getChannelId(), a.getMessageId());
                if (msg == null) {
                    staleRecords.add(a);
                }
            } catch (Exception e) {
                log.warn("[Announcement/{}] Lewati verifikasi pesan {}: {}", guildId, a.getMessageId(), e.getMessage());
            }
        }

        if (!staleRecords.isEmpty()) {
            announcementRepository.deleteAll(staleRecords);
            log.info("[Announcement/{}] Menghapus {} riwayat pengumuman yang sudah tidak ada di Discord.", guildId, staleRecords.size());
            resultPage = announcementRepository.findByGuildIdOrderBySentAtDesc(
                    guildId, PageRequest.of(safePage, safeSize)
            );
            if (resultPage.isEmpty() && safePage > 0 && resultPage.getTotalPages() > 0) {
                int adjustedPage = resultPage.getTotalPages() - 1;
                resultPage = announcementRepository.findByGuildIdOrderBySentAtDesc(
                        guildId, PageRequest.of(adjustedPage, safeSize)
                );
            }
        }

        List<Map<String, Object>> items = new ArrayList<>();
        for (Announcement a : resultPage.getContent()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", a.getId());
            row.put("guildId", a.getGuildId());
            row.put("channelId", a.getChannelId());
            row.put("channelName", channelNames.getOrDefault(a.getChannelId(), a.getChannelId()));
            row.put("messageId", a.getMessageId());
            row.put("sentBy", a.getSentBy());
            row.put("sentByName", a.getSentByName() != null ? a.getSentByName() : a.getSentBy());
            row.put("sentAt", a.getSentAt() != null ? a.getSentAt().toString() : null);
            row.put("messageUrl", "https://discord.com/channels/" + a.getGuildId() + "/" + a.getChannelId() + "/" + a.getMessageId());
            items.add(row);
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("items", items);
        response.put("page", resultPage.getNumber());
        response.put("size", resultPage.getSize());
        response.put("totalElements", resultPage.getTotalElements());
        response.put("totalPages", resultPage.getTotalPages());
        response.put("prunedCount", staleRecords.size());
        return ResponseEntity.ok(response);
    }

    /** Lazy-fetch isi pesan asli dari Discord untuk 1 riwayat pengumuman. */
    @SuppressWarnings("unchecked")
    @GetMapping("{id}/{announcementId}/message")
    public ResponseEntity<?> getAnnouncementMessage(
            @PathVariable("id") String guildId,
            @PathVariable("announcementId") Long announcementId,
            Authentication authentication
    ) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!isEligible(auth, guildId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        Optional<Announcement> opt = announcementRepository.findByIdAndGuildId(announcementId, guildId);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new FailureResponse(HttpStatus.NOT_FOUND, "Riwayat pengumuman tidak ditemukan."));
        }

        Announcement record = opt.get();
        try {
            Map<String, Object> msg = discordService.getChannelMessage(record.getChannelId(), record.getMessageId());
            if (msg == null) {
                announcementRepository.delete(record);
                log.info("[Announcement/{}] Pesan {} sudah dihapus di Discord, menghapus baris DB.", guildId, record.getMessageId());
                return ResponseEntity.ok(Map.of("deleted", true, "removedFromDb", true, "content", "", "attachments", List.of()));
            }

            String content = msg.get("content") != null ? String.valueOf(msg.get("content")) : "";
            List<Map<String, Object>> attachments = new ArrayList<>();
            if (msg.get("attachments") instanceof List<?> rawAttachments) {
                for (Object att : rawAttachments) {
                    if (att instanceof Map<?, ?> m && m.get("url") != null) {
                        Map<String, Object> cleaned = new LinkedHashMap<>();
                        cleaned.put("filename", m.get("filename") != null ? String.valueOf(m.get("filename")) : "image");
                        cleaned.put("url", String.valueOf(m.get("url")));
                        attachments.add(cleaned);
                    }
                }
            }

            Map<String, Object> res = new LinkedHashMap<>();
            res.put("deleted", false);
            res.put("content", content);
            res.put("attachments", attachments);
            return ResponseEntity.ok(res);
        } catch (Exception e) {
            log.warn("[Announcement/{}] Gagal fetch pesan {}: {}", guildId, record.getMessageId(), e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(new FailureResponse(HttpStatus.BAD_GATEWAY, "Gagal mengambil isi pesan dari Discord."));
        }
    }

    /** Hapus pengumuman di Discord (bila masih ada) sekaligus hapus pointer di DB. */
    @DeleteMapping("{id}/{announcementId}")
    public ResponseEntity<?> deleteAnnouncement(
            @PathVariable("id") String guildId,
            @PathVariable("announcementId") Long announcementId,
            Authentication authentication
    ) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!isEligible(auth, guildId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        Optional<Announcement> opt = announcementRepository.findByIdAndGuildId(announcementId, guildId);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new FailureResponse(HttpStatus.NOT_FOUND, "Riwayat pengumuman tidak ditemukan."));
        }

        Announcement record = opt.get();
        try {
            discordService.deleteChannelMessage(record.getChannelId(), record.getMessageId());
        } catch (Exception e) {
            log.warn("[Announcement/{}] Gagal hapus pesan {} di Discord: {}", guildId, record.getMessageId(), e.getMessage());
        }

        announcementRepository.delete(record);
        return ResponseEntity.noContent().build();
    }
}
