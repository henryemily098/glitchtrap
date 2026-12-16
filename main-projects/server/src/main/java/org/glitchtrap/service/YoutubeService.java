package org.glitchtrap.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.Node;
import org.w3c.dom.NodeList;

import javax.xml.parsers.DocumentBuilderFactory;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Cek YouTube TANPA YouTube Data API sama sekali - pakai RSS feed publik
 * (https://www.youtube.com/feeds/videos.xml?channel_id=...) yang gratis,
 * tanpa API key, tanpa quota limit. 1x fetch RSS ini sekaligus jadi:
 * - cara cek "channel-nya masih ada nggak" (404 = sudah tidak ada)
 * - cara ambil video/live terbaru (entry paling atas di feed)
 * Parsing XML pakai javax.xml.parsers bawaan JDK (bukan library tambahan)
 * karena strukturnya YouTube RSS itu sederhana & stabil.
 */
@Service
public class YoutubeService {

    private static final Logger log = LoggerFactory.getLogger(YoutubeService.class);
    private static final Duration CALL_TIMEOUT = Duration.ofSeconds(10);
    private static final Pattern CHANNEL_ID_PATTERN = Pattern.compile("UC[0-9A-Za-z_-]{22}");
    // og:image di halaman channel YouTube nunjuk ke foto profil channel (bukan banner) -
    // dipakai buat avatar di embed notifikasi karena RSS-nya sendiri nggak nyediain ini.
    private static final Pattern OG_IMAGE_PATTERN = Pattern.compile("<meta\\s+property=\"og:image\"\\s+content=\"([^\"]+)\"");

    private final WebClient youtubeWebClient;

    public YoutubeService(WebClient youtubeWebClient) {
        this.youtubeWebClient = youtubeWebClient;
    }

    public record ChannelInfo(String channelId, String name, String url) {}
    public record LatestEntry(String videoId, String title, String link) {}

    /** Hasil cek RSS: NOT_FOUND kalau channel sudah tidak ada (dipakai buat auto-delete feed). */
    public enum CheckStatus { OK, NOT_FOUND, ERROR }
    public record CheckResult(CheckStatus status, LatestEntry latestEntry) {
        public static CheckResult ok(LatestEntry entry) { return new CheckResult(CheckStatus.OK, entry); }
        public static CheckResult notFound() { return new CheckResult(CheckStatus.NOT_FOUND, null); }
        public static CheckResult error() { return new CheckResult(CheckStatus.ERROR, null); }
    }

    /**
     * Ekstrak Channel ID (format UCxxxxxxxxxxxxxxxxxxxxxx, 24 karakter) dari
     * input mentah - bisa berupa ID polos atau URL yang mengandung ID itu
     * (mis. youtube.com/channel/UCxxxx). Handle (@nama) & custom URL (/c/Nama)
     * SENGAJA belum didukung di v1 ini - butuh resolusi tambahan yang nggak
     * bisa lewat RSS gratis (harus lewat Data API/scraping), jadi kompleksitasnya
     * disederhanakan dulu: minta user masukin Channel ID atau /channel/ URL.
     */
    public Optional<String> extractChannelId(String rawInput) {
        if (rawInput == null || rawInput.isBlank()) return Optional.empty();
        Matcher matcher = CHANNEL_ID_PATTERN.matcher(rawInput.trim());
        return matcher.find() ? Optional.of(matcher.group()) : Optional.empty();
    }

    /** Validasi + ambil info channel (nama, url) sekaligus - dipakai saat user nambah feed baru dari dashboard. */
    public Optional<ChannelInfo> resolveChannel(String rawInput) {
        Optional<String> channelId = extractChannelId(rawInput);
        if (channelId.isEmpty()) return Optional.empty();

        Document feed = fetchFeedXml(channelId.get());
        if (feed == null) return Optional.empty();

        String name = getFirstText(feed, "title");
        String url = "https://www.youtube.com/channel/" + channelId.get();
        return Optional.of(new ChannelInfo(channelId.get(), name != null ? name : channelId.get(), url));
    }

    /** Cek video/live terbaru di channel itu - dipanggil scheduler tiap siklus. */
    public CheckResult checkLatestEntry(String channelId) {
        Document feed;
        try {
            feed = fetchFeedXmlOrThrow(channelId);
        } catch (WebClientResponseException e) {
            if (e.getStatusCode().value() == 404) return CheckResult.notFound();
            log.warn("YouTube RSS gagal diambil buat channel {}: {}", channelId, e.getMessage());
            return CheckResult.error();
        } catch (Exception e) {
            log.warn("YouTube RSS gagal di-parse buat channel {}: {}", channelId, e.getMessage());
            return CheckResult.error();
        }

        NodeList entries = feed.getElementsByTagName("entry");
        if (entries.getLength() == 0) return CheckResult.ok(null); // channel valid tapi belum pernah upload apapun

        Element firstEntry = (Element) entries.item(0);
        String videoId = getFirstText(firstEntry, "yt:videoId");
        String title = getFirstText(firstEntry, "title");
        String link = getFirstLinkHref(firstEntry);

        if (videoId == null) return CheckResult.error();
        return CheckResult.ok(new LatestEntry(videoId, title, link != null ? link : "https://www.youtube.com/watch?v=" + videoId));
    }

    /**
     * Resolve URL foto profil (avatar) channel - dipakai field "Thumbnail"
     * di embed notifikasi video baru. RSS feed YouTube TIDAK menyediakan
     * avatar sama sekali (cuma nama & entry video), jadi ini scrape ringan
     * <meta property="og:image"> dari halaman channel publik - masih dalam
     * semangat arsitektur "tanpa YouTube Data API" yang sama seperti method
     * lain di service ini (nggak butuh API key/quota).
     * <p>
     * Di-cache per channelId (avatar jarang ganti) supaya scheduler yang
     * jalan tiap notification.scheduler-fixed-delay-ms TIDAK nge-fetch ulang
     * halaman channel di setiap siklus - cukup 1x per channel per periode
     * cache. Kalau gagal (halaman berubah struktur, timeout, dll), return
     * null & field thumbnail di embed cukup di-skip (graceful degradation,
     * bukan bikin notifikasi gagal terkirim gara-gara ini).
     */
    @Cacheable(value = "youtube_channel_avatar", key = "#channelId")
    public String resolveChannelAvatarUrl(String channelId) {
        try {
            String html = youtubeWebClient.get()
                    .uri("/channel/{channelId}", channelId)
                    .header(HttpHeaders.ACCEPT, "text/html")
                    .retrieve()
                    .bodyToMono(String.class)
                    .block(CALL_TIMEOUT);

            if (html == null || html.isBlank()) return null;

            Matcher matcher = OG_IMAGE_PATTERN.matcher(html);
            return matcher.find() ? matcher.group(1) : null;
        } catch (Exception e) {
            log.warn("Gagal mengambil avatar channel YouTube {} (non-fatal, thumbnail embed akan di-skip): {}", channelId, e.getMessage());
            return null;
        }
    }

    private Document fetchFeedXml(String channelId) {
        try {
            return fetchFeedXmlOrThrow(channelId);
        } catch (Exception e) {
            log.warn("Gagal resolve channel YouTube {}: {}", channelId, e.getMessage());
            return null;
        }
    }

    private Document fetchFeedXmlOrThrow(String channelId) throws Exception {
        String xml = youtubeWebClient.get()
                .uri(uriBuilder -> uriBuilder.path("/feeds/videos.xml").queryParam("channel_id", channelId).build())
                .retrieve()
                .onStatus(HttpStatusCode::is4xxClientError, response -> response.createException())
                .bodyToMono(String.class)
                .block(CALL_TIMEOUT);

        if (xml == null || xml.isBlank()) return null;

        var factory = DocumentBuilderFactory.newInstance();
        factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true); // cegah XXE
        var builder = factory.newDocumentBuilder();
        return builder.parse(new ByteArrayInputStream(xml.getBytes(StandardCharsets.UTF_8)));
    }

    private String getFirstText(Document doc, String tagName) {
        NodeList nodes = doc.getElementsByTagName(tagName);
        return nodes.getLength() > 0 ? nodes.item(0).getTextContent() : null;
    }

    private String getFirstText(Element el, String tagName) {
        NodeList nodes = el.getElementsByTagName(tagName);
        return nodes.getLength() > 0 ? nodes.item(0).getTextContent() : null;
    }

    private String getFirstLinkHref(Element entry) {
        NodeList links = entry.getElementsByTagName("link");
        for (int i = 0; i < links.getLength(); i++) {
            Node node = links.item(i);
            if (node instanceof Element linkEl && linkEl.hasAttribute("href")) {
                return linkEl.getAttribute("href");
            }
        }
        return null;
    }
}
