package org.glitchtrap.config;

import io.netty.channel.ChannelOption;
import io.netty.handler.timeout.ReadTimeoutHandler;
import io.netty.handler.timeout.WriteTimeoutHandler;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.reactive.ReactorClientHttpConnector;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.netty.http.client.HttpClient;
import reactor.netty.resources.ConnectionProvider;
import reactor.netty.transport.ProxyProvider;

import java.util.concurrent.TimeUnit;

@Configuration
public class WebClientConfig {

    @Bean
    public WebClient discordWebClient(@Value("${discord.api-base-url:https://discord.com/api/v10}") String baseUrl) {
        ConnectionProvider connectionProvider = ConnectionProvider.builder("discord-api-pool")
                .maxConnections(100)
                .pendingAcquireMaxCount(500)
                .pendingAcquireTimeout(java.time.Duration.ofSeconds(10))
                .build();

        HttpClient httpClient = HttpClient.create(connectionProvider)
                .option(ChannelOption.CONNECT_TIMEOUT_MILLIS, 5000)
                .responseTimeout(java.time.Duration.ofSeconds(10))
                .doOnConnected(conn -> conn
                        .addHandlerLast(new ReadTimeoutHandler(10, TimeUnit.SECONDS))
                        .addHandlerLast(new WriteTimeoutHandler(10, TimeUnit.SECONDS)));

        return WebClient.builder()
                .baseUrl(baseUrl)
                .clientConnector(new ReactorClientHttpConnector(httpClient))
                .build();
    }

    /**
     * Klien khusus buat manggil REST API node Lavalink/NodeLink langsung
     * (dipakai untuk endpoint search saja - lihat MusicService). Sengaja
     * TIDAK lewat bot Discord karena search itu stateless & tidak bergantung
     * shard mana yang pegang guild, jadi lebih cepat & scalable kalau backend
     * yang panggil langsung ke node.
     */
    @Bean
    public WebClient lavalinkWebClient(
            @Value("${lavalink.host}") String host,
            @Value("${lavalink.port}") int port,
            @Value("${lavalink.secure}") boolean secure,
            @Value("${lavalink.authorization}") String authorization
    ) {
        HttpClient httpClient = HttpClient.create()
                .option(ChannelOption.CONNECT_TIMEOUT_MILLIS, 3000)
                .responseTimeout(java.time.Duration.ofSeconds(8));

        String scheme = secure ? "https" : "http";
        return WebClient.builder()
                .baseUrl(scheme + "://" + host + ":" + port)
                .defaultHeader("Authorization", authorization)
                .clientConnector(new ReactorClientHttpConnector(httpClient))
                .build();
    }

    /**
     * Buat fetch RSS feed publik YouTube (https://www.youtube.com/feeds/videos.xml?channel_id=...).
     * SENGAJA nggak pakai YouTube Data API - RSS ini gratis, tanpa API key,
     * tanpa quota limit, dan sekalian jadi cara paling murah buat cek
     * "channel-nya masih ada nggak" (404 = channel tidak ada/dihapus).
     * <p>
     * Request-nya LEWAT proxy-gateway-backend dulu (bukan langsung dari IP
     * backend ke youtube.com) - sama seperti Lavalink. Ini supaya IP backend
     * nggak kena filter/rate-limit Google secara terpisah dari IP yang sudah
     * dipakai buat Lavalink, dan supaya bisa gonta-ganti upstream IP lewat
     * PROXY_LIST proxy-gateway tanpa perlu redeploy backend.
     */
    @Bean
    public WebClient youtubeWebClient(
            @Value("${proxy.host}") String proxyHost,
            @Value("${proxy.port}") int proxyPort
    ) {
        HttpClient httpClient = HttpClient.create()
                .option(ChannelOption.CONNECT_TIMEOUT_MILLIS, 5000)
                .responseTimeout(java.time.Duration.ofSeconds(10))
                .proxy(spec -> spec
                        .type(ProxyProvider.Proxy.HTTP)
                        .host(proxyHost)
                        .port(proxyPort));

        // PENTING: tanpa User-Agent yang menyerupai browser, YouTube kadang
        // balikin 404/response kosong buat request RSS ini (server-to-server
        // request tanpa UA gampang kena filter) - padahal channel-nya beneran
        // masih ada. Ini bikin false-positive "channel not found".
        return WebClient.builder()
                .baseUrl("https://www.youtube.com")
                .defaultHeader(org.springframework.http.HttpHeaders.USER_AGENT,
                        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36")
                .defaultHeader(org.springframework.http.HttpHeaders.ACCEPT, "application/xml,text/xml,*/*")
                .clientConnector(new ReactorClientHttpConnector(httpClient))
                .build();
    }

    /** Twitch Helix API (/helix/users, /helix/streams) - butuh App Access Token, lihat TwitchService. */
    @Bean
    public WebClient twitchWebClient() {
        HttpClient httpClient = HttpClient.create()
                .option(ChannelOption.CONNECT_TIMEOUT_MILLIS, 5000)
                .responseTimeout(java.time.Duration.ofSeconds(10));

        return WebClient.builder()
                .baseUrl("https://api.twitch.tv/helix")
                .clientConnector(new ReactorClientHttpConnector(httpClient))
                .build();
    }

    /** Host terpisah khusus buat client-credentials OAuth token Twitch (id.twitch.tv, beda host dari api.twitch.tv). */
    @Bean
    public WebClient twitchAuthWebClient() {
        HttpClient httpClient = HttpClient.create()
                .option(ChannelOption.CONNECT_TIMEOUT_MILLIS, 5000)
                .responseTimeout(java.time.Duration.ofSeconds(10));

        return WebClient.builder()
                .baseUrl("https://id.twitch.tv")
                .clientConnector(new ReactorClientHttpConnector(httpClient))
                .build();
    }
}