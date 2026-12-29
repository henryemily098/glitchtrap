package org.glitchtrap.service;

import org.glitchtrap.dto.NotificationFeedDto;
import org.glitchtrap.model.NotificationFeed;
import org.glitchtrap.model.NotificationMessageType;
import org.glitchtrap.model.NotificationPlatform;
import org.glitchtrap.repository.NotificationFeedRepo;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class NotificationFeedService {

    private final NotificationFeedRepo notificationFeedRepo;
    private final YoutubeService youtubeService;
    private final TwitchService twitchService;

    @Value("${notification.max-feeds-per-platform}")
    private int maxFeedsPerPlatform;

    private final DiscordService discordService;

    public NotificationFeedService(NotificationFeedRepo notificationFeedRepo, YoutubeService youtubeService,
                                   TwitchService twitchService, DiscordService discordService) {
        this.discordService = discordService;
        this.notificationFeedRepo = notificationFeedRepo;
        this.youtubeService = youtubeService;
        this.twitchService = twitchService;
    }

    public enum CreateResult { SUCCESS, INVALID_INPUT, CHANNEL_NOT_FOUND, LIMIT_REACHED, DUPLICATE }

    private static final int MAX_CUSTOM_MESSAGE_LENGTH = 1500;
    public record CreateOutcome(CreateResult result, NotificationFeedDto feed) {
        static CreateOutcome of(CreateResult result) { return new CreateOutcome(result, null); }
        static CreateOutcome success(NotificationFeedDto dto) { return new CreateOutcome(CreateResult.SUCCESS, dto); }
    }

    @Transactional(readOnly = true)
    public List<NotificationFeedDto> listFeeds(String guildId) {
        return notificationFeedRepo.findByGuildIdOrderByCreatedAtDesc(guildId).stream()
                .map(NotificationFeedDto::from)
                .collect(Collectors.toList());
    }

    @Transactional
    public CreateOutcome createFeed(String guildId, String platformRaw, String channelInput, String discordChannelId, String customMessage, String messageTypeRaw) {
        if (discordChannelId == null || discordChannelId.isBlank()) return CreateOutcome.of(CreateResult.INVALID_INPUT);

        if (customMessage != null && customMessage.length() > MAX_CUSTOM_MESSAGE_LENGTH) {
            throw new IllegalArgumentException("Pesan custom maksimal " + MAX_CUSTOM_MESSAGE_LENGTH + " karakter.");
        }
        // Tanpa cek ini, admin server A bisa membuat bot mengirim ke channel server B.
        if (discordService.checkGuildChannel(guildId, discordChannelId) != DiscordService.ChannelCheck.VALID) {
            throw new IllegalArgumentException("Channel Discord tujuan tidak ditemukan di server ini.");
        }

        NotificationPlatform platform;
        try {
            platform = NotificationPlatform.valueOf(String.valueOf(platformRaw).toUpperCase());
        } catch (Exception e) {
            return CreateOutcome.of(CreateResult.INVALID_INPUT);
        }

        // Limit 5 feed per platform per guild (jadi maksimal 10 total: 5 YouTube + 5 Twitch).
        if (notificationFeedRepo.countByGuildIdAndPlatform(guildId, platform) >= maxFeedsPerPlatform) {
            return CreateOutcome.of(CreateResult.LIMIT_REACHED);
        }

        NotificationFeed feed = new NotificationFeed();
        feed.setGuildId(guildId);
        feed.setPlatform(platform);
        feed.setDiscordChannelId(discordChannelId);
        feed.setCustomMessage(customMessage);

        // Default ke PLAIN kalau tidak dikirim/nilainya nggak valid - jaga
        // kompatibilitas kalau ada pemanggil lama yang belum kirim field ini.
        NotificationMessageType messageType;
        try {
            messageType = NotificationMessageType.valueOf(String.valueOf(messageTypeRaw).toUpperCase());
        } catch (Exception e) {
            messageType = NotificationMessageType.PLAIN;
        }
        feed.setMessageType(messageType);
        feed.setNextCheckAt(LocalDateTime.now());

        if (platform == NotificationPlatform.YOUTUBE) {
            Optional<YoutubeService.ChannelInfo> info = youtubeService.resolveChannel(channelInput);
            if (info.isEmpty()) return CreateOutcome.of(CreateResult.CHANNEL_NOT_FOUND);

            if (notificationFeedRepo.existsByGuildIdAndPlatformAndChannelId(guildId, platform, info.get().channelId())) {
                return CreateOutcome.of(CreateResult.DUPLICATE);
            }

            feed.setChannelId(info.get().channelId());
            feed.setChannelName(info.get().name());
            feed.setChannelUrl(info.get().url());

            // Video/live yang SUDAH ADA saat feed didaftarkan dianggap "sudah pernah dinotif" -
            // supaya user yang baru daftar nggak langsung kena notif video lama.
            YoutubeService.CheckResult check = youtubeService.checkLatestEntry(info.get().channelId());
            if (check.status() == YoutubeService.CheckStatus.OK && check.latestEntry() != null) {
                feed.setLastNotifiedId(check.latestEntry().videoId());
            }
        } else {
            Optional<TwitchService.ChannelInfo> info = twitchService.resolveChannel(channelInput);
            if (info.isEmpty()) return CreateOutcome.of(CreateResult.CHANNEL_NOT_FOUND);

            if (notificationFeedRepo.existsByGuildIdAndPlatformAndChannelId(guildId, platform, info.get().login())) {
                return CreateOutcome.of(CreateResult.DUPLICATE);
            }

            feed.setChannelId(info.get().login());
            feed.setChannelName(info.get().displayName());
            feed.setChannelUrl(info.get().url());

            // Sama seperti YouTube: kalau pas didaftarkan channel-nya udah live,
            // anggap sudah "pernah dinotif" biar nggak langsung spam alert.
            var streams = twitchService.batchGetStreamsByUserId(List.of(info.get().userId()));
            var liveNow = streams.get(info.get().userId());
            if (liveNow != null) {
                feed.setLastNotifiedId(String.valueOf(liveNow.get("id")));
            }
        }

        NotificationFeed saved = notificationFeedRepo.save(feed);
        return CreateOutcome.success(NotificationFeedDto.from(saved));
    }

    @Transactional
    public boolean deleteFeed(String guildId, Long feedId) {
        return notificationFeedRepo.findByIdAndGuildId(feedId, guildId)
                .map(feed -> { notificationFeedRepo.delete(feed); return true; })
                .orElse(false);
    }
}
