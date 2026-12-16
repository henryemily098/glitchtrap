package org.glitchtrap.controller;

import org.glitchtrap.dto.NotificationFeedDto;
import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.security.DiscordAuthenticationToken;
import org.glitchtrap.service.DiscordService;
import org.glitchtrap.service.NotificationFeedService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("api/v1/notification")
public class NotificationController {

    private final DiscordService discordService;
    private final NotificationFeedService notificationFeedService;

    public NotificationController(DiscordService discordService, NotificationFeedService notificationFeedService) {
        this.discordService = discordService;
        this.notificationFeedService = notificationFeedService;
    }

    private boolean isEligible(DiscordAuthenticationToken auth, String guildId) {
        return discordService.isUserEligible(auth.getDiscordUserId(), guildId, auth.getDiscordAccessToken());
    }

    @GetMapping("{id}")
    public ResponseEntity<?> getFeeds(@PathVariable("id") String guildId, Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!isEligible(auth, guildId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        List<NotificationFeedDto> feeds = notificationFeedService.listFeeds(guildId);
        return ResponseEntity.ok(Map.of("feeds", feeds));
    }

    @PostMapping("{id}")
    public ResponseEntity<?> createFeed(@PathVariable("id") String guildId, Authentication authentication, @RequestBody Map<String, Object> body) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!isEligible(auth, guildId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        String platform = (String) body.get("platform");
        String channelInput = (String) body.get("channelInput");
        String discordChannelId = (String) body.get("discordChannelId");
        String customMessage = (String) body.get("customMessage");
        String messageType = (String) body.get("messageType");

        NotificationFeedService.CreateOutcome outcome = notificationFeedService.createFeed(guildId, platform, channelInput, discordChannelId, customMessage, messageType);

        return switch (outcome.result()) {
            case SUCCESS -> ResponseEntity.status(HttpStatus.CREATED).body(outcome.feed());
            case INVALID_INPUT -> ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new FailureResponse(HttpStatus.BAD_REQUEST, "Data yang dikirim tidak valid - pastikan platform, channel, dan Discord channel tujuan sudah diisi."));
            case CHANNEL_NOT_FOUND -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new FailureResponse(HttpStatus.NOT_FOUND, "Channel tidak ditemukan di platform tersebut. Pastikan ID/username-nya benar."));
            case LIMIT_REACHED -> ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(new FailureResponse(HttpStatus.CONFLICT, "Batas maksimal feed untuk platform ini sudah tercapai."));
            case DUPLICATE -> ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(new FailureResponse(HttpStatus.CONFLICT, "Channel ini sudah terdaftar sebagai feed notifikasi."));
        };
    }

    @DeleteMapping("{id}/{feedId}")
    public ResponseEntity<?> deleteFeed(@PathVariable("id") String guildId, @PathVariable Long feedId, Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        if (!isEligible(auth, guildId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
        }

        boolean deleted = notificationFeedService.deleteFeed(guildId, feedId);
        if (!deleted) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new FailureResponse(HttpStatus.NOT_FOUND, "Feed tidak ditemukan."));
        }
        return ResponseEntity.noContent().build();
    }
}
