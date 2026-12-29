package org.glitchtrap.service;

import org.glitchtrap.model.NotificationFeed;
import org.glitchtrap.model.NotificationMessageType;
import org.glitchtrap.model.NotificationPlatform;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.regex.Pattern;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Jantung Notification System - jalan penuh di BACKEND, TIDAK melibatkan
 * proses bot Discord sama sekali (lihat diskusi arsitektur: pengiriman
 * pesan dilakukan langsung lewat REST API Discord pakai bot token, nggak
 * butuh koneksi gateway/shard).
 *
 * Alur tiap siklus:
 * 1. Klaim batch feed yang jatuh tempo (lease pattern, aman dari duplikasi
 *    kalau backend di-scale >1 instance - lihat NotificationLeaseService)
 * 2. Proses YouTube satu-satu (RSS tidak bisa di-batch per channel)
 * 3. Proses Twitch SEKALIGUS dalam 1-2 panggilan Helix API (batch sampai
 *    100 channel per panggilan) - jauh lebih efisien daripada 1 panggilan
 *    per feed
 * 4. Lepas lease tiap feed selesai diproses (termasuk kalau gagal, supaya
 *    tidak nyangkut selamanya di status PROCESSING)
 */
@Component
public class NotificationCheckScheduler {

    private static final Logger log = LoggerFactory.getLogger(NotificationCheckScheduler.class);

    private static final Pattern ROLE_MENTION = Pattern.compile("<@&(\\d+)>");
    private static final String DEFAULT_MESSAGE_EN = "🔔 **{channel.name}** just went live or posted a new video! Watch here: {link}";
    private static final String DEFAULT_MESSAGE_ID = "🔔 **{channel.name}** baru saja live atau upload video baru! Tonton di sini: {link}";

    private final NotificationLeaseService leaseService;
    private final YoutubeService youtubeService;
    private final TwitchService twitchService;
    private final DiscordService discordService;
    private final ConfigurationService configurationService;

    @Value("${notification.batch-size}")
    private int batchSize;

    public NotificationCheckScheduler(NotificationLeaseService leaseService, YoutubeService youtubeService,
                                       TwitchService twitchService, DiscordService discordService,
                                       ConfigurationService configurationService) {
        this.leaseService = leaseService;
        this.youtubeService = youtubeService;
        this.twitchService = twitchService;
        this.discordService = discordService;
        this.configurationService = configurationService;
    }

    @Scheduled(fixedDelayString = "${notification.scheduler-fixed-delay-ms:10000}")
    public void run() {
        List<NotificationFeed> claimed;
        try {
            claimed = leaseService.claimBatch(batchSize);
        } catch (Exception e) {
            log.error("Gagal klaim batch notification feed", e);
            return;
        }
        if (claimed.isEmpty()) return;

        log.info("Memproses {} notification feed yang jatuh tempo", claimed.size());

        List<NotificationFeed> youtubeFeeds = claimed.stream()
                .filter(f -> f.getPlatform() == NotificationPlatform.YOUTUBE)
                .collect(Collectors.toList());
        List<NotificationFeed> twitchFeeds = claimed.stream()
                .filter(f -> f.getPlatform() == NotificationPlatform.TWITCH)
                .collect(Collectors.toList());

        youtubeFeeds.forEach(this::processYoutubeFeed);
        processTwitchFeeds(twitchFeeds);
    }

    private void processYoutubeFeed(NotificationFeed feed) {
        try {
            YoutubeService.CheckResult check = youtubeService.checkLatestEntry(feed.getChannelId());

            if (check.status() == YoutubeService.CheckStatus.NOT_FOUND) {
                boolean deleted = leaseService.recordNotFoundAndMaybeDelete(feed.getId());
                if (deleted) {
                    log.info("Channel YouTube {} dianggap sudah tidak ada setelah beberapa kali gagal berturut-turut, feed {} dihapus", feed.getChannelId(), feed.getId());
                } else {
                    log.warn("Channel YouTube {} gagal diverifikasi (kemungkinan false-positive/gangguan sesaat), feed {} dicoba lagi di siklus berikutnya", feed.getChannelId(), feed.getId());
                }
                return;
            }

            if (check.status() == YoutubeService.CheckStatus.ERROR || check.latestEntry() == null) {
                leaseService.markProcessed(feed.getId(), null);
                return;
            }

            YoutubeService.LatestEntry entry = check.latestEntry();
            String newLastNotifiedId = null;

            if (!entry.videoId().equals(feed.getLastNotifiedId())) {
                if (isNotificationsEnabled(feed.getGuildId())) {
                    dispatchYoutubeMessage(feed, entry);
                }
                newLastNotifiedId = entry.videoId();
            }

            leaseService.markProcessed(feed.getId(), newLastNotifiedId);
        } catch (Exception e) {
            log.error("Gagal memproses feed YouTube {} (guild {})", feed.getId(), feed.getGuildId(), e);
            leaseService.markProcessed(feed.getId(), null);
        }
    }

    private void processTwitchFeeds(List<NotificationFeed> feeds) {
        if (feeds.isEmpty()) return;

        try {
            List<String> logins = feeds.stream().map(NotificationFeed::getChannelId).collect(Collectors.toList());
            Map<String, Map<String, Object>> users = twitchService.batchGetUsersByLogin(logins);

            List<NotificationFeed> alive = new ArrayList<>();
            for (NotificationFeed feed : feeds) {
                if (!users.containsKey(feed.getChannelId())) {
                    boolean deleted = leaseService.recordNotFoundAndMaybeDelete(feed.getId());
                    if (deleted) {
                        log.info("Channel Twitch {} dianggap sudah tidak ada setelah beberapa kali gagal berturut-turut, feed {} dihapus", feed.getChannelId(), feed.getId());
                    } else {
                        log.warn("Channel Twitch {} gagal diverifikasi (kemungkinan false-positive/gangguan sesaat), feed {} dicoba lagi di siklus berikutnya", feed.getChannelId(), feed.getId());
                    }
                } else {
                    alive.add(feed);
                }
            }
            if (alive.isEmpty()) return;

            List<String> userIds = alive.stream()
                    .map(f -> String.valueOf(users.get(f.getChannelId()).get("id")))
                    .collect(Collectors.toList());
            Map<String, Map<String, Object>> streams = twitchService.batchGetStreamsByUserId(userIds);

            for (NotificationFeed feed : alive) {
                processTwitchSingle(feed, users.get(feed.getChannelId()), streams);
            }
        } catch (Exception e) {
            log.error("Gagal memproses batch Twitch, melepas lease semua feed di batch ini", e);
            feeds.forEach(f -> leaseService.markProcessed(f.getId(), null));
        }
    }

    private void processTwitchSingle(NotificationFeed feed, Map<String, Object> user, Map<String, Map<String, Object>> streams) {
        try {
            String userId = String.valueOf(user.get("id"));
            Map<String, Object> stream = streams.get(userId);
            String newLastNotifiedId = null;

            if (stream != null) {
                String streamId = String.valueOf(stream.get("id"));
                if (!streamId.equals(feed.getLastNotifiedId())) {
                    if (isNotificationsEnabled(feed.getGuildId())) {
                        dispatchTwitchMessage(feed, feed.getChannelUrl());
                    }
                    newLastNotifiedId = streamId;
                }
            }

            leaseService.markProcessed(feed.getId(), newLastNotifiedId);
        } catch (Exception e) {
            log.error("Gagal memproses feed Twitch {} (guild {})", feed.getId(), feed.getGuildId(), e);
            leaseService.markProcessed(feed.getId(), null);
        }
    }

    private boolean isNotificationsEnabled(String guildId) {
        try {
            Object enabled = configurationService.getOrCreateConfig(guildId).getSettings().get("notifications_enabled");
            return !Boolean.FALSE.equals(enabled);
        } catch (Exception e) {
            log.warn("Gagal membaca notifications_enabled untuk guild {}, anggap aktif", guildId, e);
            return true;
        }
    }

    /**
     * Kirim notifikasi video YouTube baru. `content` SELALU diisi pesan
     * custom user (renderMessage) di KEDUA mode, PLAIN maupun EMBED -
     * beda mode cuma soal apakah ada embed tambahan yang dilampirkan atau
     * tidak (lihat renderMessage: khusus mode EMBED, {link}/{channel.url}
     * di dalam pesan dibungkus <...> biar auto-embed link preview Discord
     * MATI, supaya nggak numpuk/tabrakan sama embed custom Glitchtrap yang
     * kita lampirkan sendiri). Embed-nya sendiri (buildYoutubeEmbed) TIDAK
     * punya `description` - dia cuma "kartu info" tambahan (author/thumbnail/
     * fields/image/footer/timestamp), teks pesannya tetap sepenuhnya di
     * `content`.
     */
    private void dispatchYoutubeMessage(NotificationFeed feed, YoutubeService.LatestEntry entry) {
        String content = renderMessage(feed, entry.link());
        if (feed.getMessageType() == NotificationMessageType.EMBED) {
            Map<String, Object> embed = buildYoutubeEmbed(feed, entry);
            send(feed, content, embed);
        } else {
            send(feed, content, null);
        }
    }

    /** Sama seperti dispatchYoutubeMessage, versi Twitch (live-alert, bukan video baru) - embed lebih sederhana karena Twitch nggak punya video ID/thumbnail per-video seperti YouTube, dan (sama seperti YouTube) TIDAK punya `description` - teks pesan tetap di `content`. */
    private void dispatchTwitchMessage(NotificationFeed feed, String streamUrl) {
        String content = renderMessage(feed, streamUrl);
        if (feed.getMessageType() == NotificationMessageType.EMBED) {
            Map<String, Object> embed = new LinkedHashMap<>();
            embed.put("color", 0x9333EA); // ungu - konsisten sama tema aksen dashboard
            embed.put("timestamp", Instant.now().toString());
            send(feed, content, embed);
        } else {
            send(feed, content, null);
        }
    }

    /**
     * Susun embed pengumuman video baru sesuai spesifikasi dashboard:
     * Author (nama channel + link + icon avatar BOT), Thumbnail (avatar
     * CHANNEL YouTube-nya), 1 Field "Video Description" berisi judul+link
     * video, Image (thumbnail video ytimg hqdefault), Footer "Powered by
     * Glitchtrap", dan Timestamp saat ini. SENGAJA TIDAK ada `description` -
     * itu cuma milik `content` pesan (lihat javadoc dispatchYoutubeMessage).
     */
    private void send(NotificationFeed feed, String content, Map<String, Object> embed) {
        // Dicek lagi saat kirim: melindungi data lama yang dibuat sebelum validasi ada.
        if (discordService.checkGuildChannel(feed.getGuildId(), feed.getDiscordChannelId()) != DiscordService.ChannelCheck.VALID) {
            log.warn("Feed {} dilewati: channel {} bukan milik guild {} atau tidak bisa diverifikasi",
                    feed.getId(), feed.getDiscordChannelId(), feed.getGuildId());
            return;
        }
        discordService.sendChannelMessage(feed.getDiscordChannelId(), content, embed, allowedMentions(feed.getCustomMessage()));
    }

    /**
     * Ping hanya sesuai TEMPLATE buatan admin, supaya judul video / nama channel
     * dari luar tidak bisa menyelipkan @everyone.
     */
    private Map<String, Object> allowedMentions(String template) {
        String text = template == null ? "" : template;
        List<String> roles = ROLE_MENTION.matcher(text).results().map(m -> m.group(1)).distinct().limit(100).toList();
        boolean everyone = text.contains("@everyone") || text.contains("@here");
        return Map.of("parse", everyone ? List.of("everyone") : List.of(), "roles", roles);
    }

    private Map<String, Object> buildYoutubeEmbed(NotificationFeed feed, YoutubeService.LatestEntry entry) {
        String channelName = feed.getChannelName() != null ? feed.getChannelName() : feed.getChannelId();
        String channelUrl = feed.getChannelUrl() != null ? feed.getChannelUrl() : "";

        Map<String, Object> embed = new LinkedHashMap<>();
        embed.put("color", 0xff0000); // ungu - konsisten sama tema aksen dashboard

        Map<String, Object> author = new LinkedHashMap<>();
        author.put("name", channelName + " has published a new video!");
        author.put("url", channelUrl);
        author.put("icon_url", discordService.getBotAvatarUrl());
        embed.put("author", author);

        // Avatar channel YouTube - graceful degradation: kalau gagal
        // di-resolve (lihat YoutubeService#resolveChannelAvatarUrl), field
        // thumbnail cukup di-skip, JANGAN gagalkan pengiriman notifikasinya.
        String channelAvatarUrl = youtubeService.resolveChannelAvatarUrl(feed.getChannelId());
        if (channelAvatarUrl != null) {
            embed.put("thumbnail", Map.of("url", channelAvatarUrl));
        }

        Map<String, Object> videoField = new LinkedHashMap<>();
        videoField.put("name", "Video Description");
        videoField.put("value", "[" + entry.title() + "](" + entry.link() + ")");
        videoField.put("inline", false);
        embed.put("fields", List.of(videoField));

        embed.put("image", Map.of("url", "https://i.ytimg.com/vi/" + entry.videoId() + "/hqdefault.jpg"));

        Map<String, Object> footer = new LinkedHashMap<>();
        footer.put("text", "Powered by Glitchtrap");
        footer.put("icon_url", "https://upload.wikimedia.org/wikipedia/commons/thumb/0/09/YouTube_full-color_icon_%282017%29.svg/960px-YouTube_full-color_icon_%282017%29.svg.png");
        embed.put("footer", footer);

        embed.put("timestamp", Instant.now().toString()); // ISO-8601 - format yang diharapkan Discord buat field timestamp embed

        return embed;
    }

    /**
     * Ganti {channel.name}, {channel.url}, {link} - berlaku sama untuk YouTube
     * maupun Twitch. Khusus mode EMBED, {link} & {channel.url} dibungkus
     * <...> saat substitusi - ini syntax markdown Discord buat SUPRESS
     * auto-embed link preview, biar nggak numpuk sama embed custom yang kita
     * kirim (Discord tetap nge-scan URL bare di description embed juga,
     * bukan cuma di `content`).
     */
    private String renderMessage(NotificationFeed feed, String link) {
        String template = feed.getCustomMessage();

        if (template == null || template.isBlank()) {
            String language = "en";
            try {
                Object lang = configurationService.getOrCreateConfig(feed.getGuildId()).getSettings().get("language");
                if (lang != null) language = String.valueOf(lang);
            } catch (Exception ignored) {
                // fallback ke default EN kalau config gagal dibaca
            }
            template = "id".equals(language) ? DEFAULT_MESSAGE_ID : DEFAULT_MESSAGE_EN;
        }

        boolean isEmbed = feed.getMessageType() == NotificationMessageType.EMBED;
        String channelName = feed.getChannelName() != null ? feed.getChannelName() : feed.getChannelId();
        String channelUrl = feed.getChannelUrl() != null ? feed.getChannelUrl() : "";
        String resolvedLink = link != null ? link : channelUrl;
        // Nama berasal dari YouTube/Twitch: pecah "@" supaya tidak menjadi mention.
        channelName = channelName.replace("@", "@\u200B").replace("<", "<\u200B");

        return template
                .replace("{channel.name}", channelName)
                .replace("{channel.url}", isEmbed ? "<" + channelUrl + ">" : channelUrl)
                .replace("{link}", isEmbed ? "<" + resolvedLink + ">" : resolvedLink);
    }
}
