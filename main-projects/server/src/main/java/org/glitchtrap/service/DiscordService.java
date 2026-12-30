package org.glitchtrap.service;

import org.glitchtrap.component.JwtProvider;
import org.glitchtrap.exception.DiscordApiException;
import org.glitchtrap.model.AuthResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.CachePut;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import reactor.core.Exceptions;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.util.function.Tuples;
import reactor.util.retry.Retry;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class DiscordService {

    private static final Logger log = LoggerFactory.getLogger(DiscordService.class);
    private static final Duration CALL_TIMEOUT = Duration.ofSeconds(15);

    private final WebClient webClient;

    @Value("${discord.client_id}")
    private String clientId;

    @Value("${discord.client_secret}")
    private String clientSecret;

    @Value("${discord.redirect_uri}")
    private String redirectUri;

    @Value("${discord.token}")
    private String token;

    /**
     * Izin yang diminta saat bot di-invite: Kick, Ban, Add Reactions, View Channel,
     * Send Messages (+ di thread), Manage Messages, Embed Links, Attach Files,
     * Read Message History, External Emoji, Connect, Speak, Change Nickname,
     * Manage Roles, Moderate Members.
     */
    private static final long INVITE_PERMISSIONS = 1374728612934L;

    private final JwtProvider jwtProvider;
    private final SessionService sessionService;
    private final CacheManager cacheManager;
    private final Map<String, CompletableFuture<List<Map<String, Object>>>> userGuildsInFlight = new ConcurrentHashMap<>();
    private final DiscordRateLimiter discordRateLimiter;

    public DiscordService(WebClient discordWebClient, JwtProvider jwtProvider, CacheManager cacheManager,
                           DiscordRateLimiter discordRateLimiter, SessionService sessionService) {
        this.webClient = discordWebClient;
        this.jwtProvider = jwtProvider;
        this.sessionService = sessionService;
        this.cacheManager = cacheManager;
        this.discordRateLimiter = discordRateLimiter;
    }

    public String createAuthorizeUrl(boolean isInvite, String guildId) {
        StringBuilder authorizeUrl = new StringBuilder("https://discord.com/oauth2/authorize?");
        authorizeUrl.append("client_id=").append(clientId).append("&");
        authorizeUrl.append("response_type=code&");
        authorizeUrl.append("redirect_uri=").append(URLEncoder.encode(redirectUri, StandardCharsets.UTF_8)).append("&");

        authorizeUrl.append(isInvite
                ? "scope=identify+email+guilds+bot+applications.commands"
                : "scope=identify+guilds+email");

        if (isInvite) {
            // Tanpa ini bot masuk server tanpa izin apa pun selain @everyone.
            authorizeUrl.append("&permissions=").append(INVITE_PERMISSIONS);
            if (guildId != null && guildId.matches("\\d+")) authorizeUrl.append("&guild_id=").append(guildId);
        }
        return authorizeUrl.toString();
    }

    public AuthResponse processDiscordAuthorization(String code) {
        if (code == null || code.isBlank()) throw new IllegalArgumentException("Kode otorisasi kosong.");
        MultiValueMap<String, String> formData = new LinkedMultiValueMap<>();
        formData.add("redirect_uri", redirectUri);
        formData.add("grant_type", "authorization_code");
        formData.add("code", code);

        Map<String, Object> tokenResponse = webClient.post()
                .uri("/oauth2/token")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .headers(h -> h.setBasicAuth(clientId, clientSecret))
                .bodyValue(formData)
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                .block(CALL_TIMEOUT);

        if (tokenResponse == null) {
            throw new DiscordApiException("Gagal menukar kode otorisasi dengan Discord.");
        }

        String tokenType = (String) tokenResponse.get("token_type");
        String accessToken = (String) tokenResponse.get("access_token");
        String refreshToken = (String) tokenResponse.get("refresh_token");

        Map<String, Object> user = webClient.get()
                .uri("/users/@me")
                .header("Authorization", tokenType + " " + accessToken)
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                .block(CALL_TIMEOUT);

        if (user == null) {
            throw new DiscordApiException("Gagal mengambil profil user dari Discord.");
        }

        String userId = (String) user.get("id");
        String sessionId = sessionService.createSession(userId, accessToken, refreshToken);
        String appJwtToken = jwtProvider.generateToken(userId, sessionId);

        return new AuthResponse(appJwtToken);
    }

    @Cacheable(value = "discord_users", key = "#userId", unless = "#result == null")
    public Map<String, Object> getUser(String userId, String accessToken) {
        try {
            return webClient.get()
                    .uri("/users/@me")
                    .header("Authorization", "Bearer " + accessToken)
                    .retrieve()
                    .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                    .transform(this::withRetry)
                    .block(CALL_TIMEOUT);
        } catch (Exception e) {
            log.error("Gagal mengambil user {} dari Discord", userId, e);
            return null;
        }
    }

    /**
     * Server yang dikelola user (owner/Administrator).
     * Cache diatur manual, BUKAN @Cacheable: isUserEligible() memanggil method ini
     * dari class yang sama, dan panggilan seperti itu melewati proxy Spring
     * sehingga setiap pengecekan izin menembak Discord lagi. Permintaan bersamaan
     * untuk user yang sama berbagi satu panggilan, karena endpoint ini kena 429.
     */
    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> getUserGuilds(String userId, String accessToken) {
        Cache cache = cacheManager.getCache("discord_user_guilds");
        Cache.ValueWrapper cached = cache != null ? cache.get(userId) : null;
        if (cached != null) return (List<Map<String, Object>>) cached.get();

        CompletableFuture<List<Map<String, Object>>> mine = new CompletableFuture<>();
        CompletableFuture<List<Map<String, Object>>> running = userGuildsInFlight.putIfAbsent(userId, mine);
        if (running != null) return running.join();

        List<Map<String, Object>> guilds = new ArrayList<>();
        try {
            guilds = fetchManagedGuilds(accessToken);
            // Hasil kosong (termasuk karena error) tidak disimpan.
            if (cache != null && !guilds.isEmpty()) cache.put(userId, guilds);
        } finally {
            mine.complete(guilds);
            userGuildsInFlight.remove(userId, mine);
        }
        return guilds;
    }

    private List<Map<String, Object>> fetchManagedGuilds(String accessToken) {
        try {
            List<Map<String, Object>> guilds = retrieveGuilds(accessToken);
            if (guilds == null) return new ArrayList<>();

            List<Map<String, Object>> filteredGuilds = new ArrayList<>();
            for (Map<String, Object> guild : guilds) {
                long permissions = Long.parseLong(guild.get("permissions").toString());
                boolean isAdmin = (permissions & 0x8) == 0x8;
                boolean isOwner = (boolean) guild.getOrDefault("owner", false);
                if (isOwner || isAdmin) filteredGuilds.add(guild);
            }
            return filteredGuilds;
        } catch (Exception e) {
            log.error("Gagal mengambil daftar guild user", e);
            return new ArrayList<>();
        }
    }

    @Cacheable(value = "discord_guild", key = "#guildId")
    public Map<String, Object> getGuild(String guildId) {
        // Empat permintaan jalan bersamaan (dulu satu per satu).
        var result = Mono.zip(
                        optional(guildRequest(guildId)),
                        optional(channelsRequest(guildId)),
                        optional(clientMemberRequest(guildId)),
                        optional(rolesRequest(guildId)))
                .block(CALL_TIMEOUT);

        Map<String, Object> guild = new HashMap<>();
        guild.put("info", result.getT1().orElse(null));
        guild.put("channels", result.getT2().orElse(null));
        guild.put("clientMember", result.getT3().orElse(null));
        guild.put("roles", result.getT4().orElse(null));
        return guild;
    }

    private <T> Mono<Optional<T>> optional(Mono<T> request) {
        return request.map(Optional::of).defaultIfEmpty(Optional.empty());
    }

    @Cacheable(value = "discord_guilds", key = "'global_list'", unless = "#result.isEmpty()")
    public List<Map<String, Object>> getBotGuilds() {
        return retrieveClientGuilds();
    }

    @CachePut(value = "discord_guilds", key = "'global_list'", unless = "#result.isEmpty()")
    public List<Map<String, Object>> fetchAndCacheBotGuilds() {
        return retrieveClientGuilds();
    }

    public boolean isUserEligible(String userId, String guildId, String accessToken) {
        List<Map<String, Object>> userGuilds = getUserGuilds(userId, accessToken);
        return userGuilds.stream().anyMatch(g -> guildId.equals(g.get("id").toString()));
    }

    /**
     * Kirim pesan generik ke sebuah channel via REST (bukan lewat gateway/shard
     * bot) - dipakai NotificationCheckScheduler buat kirim alert video/live
     * baru. `content` dan `embed` independen, boleh dikombinasikan (mis. teks
     * custom sebagai content SEKALIGUS embed kaya di bawahnya), sesuai
     * dokumentasi Discord (1 pesan boleh punya content + embeds bersamaan).
     * Return true/false (bukan throw) supaya scheduler bisa lanjut ke
     * feed berikutnya walau 1 pengiriman gagal (channel dihapus, bot di-kick, dll).
     *
     * @param content isi field `content` (plain text pesan) - null kalau tidak perlu.
     * @param embed   objek embed penuh siap-kirim (author/thumbnail/fields/image/footer/timestamp/dll,
     *                lihat NotificationCheckScheduler#buildYoutubeEmbed) - null kalau tidak perlu embed.
     */
    public enum ChannelCheck { VALID, INVALID, UNKNOWN }

    /**
     * Apakah channelId benar channel teks/pengumuman milik guild ini. Wajib dicek
     * sebelum bot mengirim ke channel yang ID-nya berasal dari input user.
     * UNKNOWN = Discord sedang bermasalah (jangan kirim, tapi jangan anggap salah).
     */
    public ChannelCheck checkGuildChannel(String guildId, String channelId) {
        if (channelId == null || !channelId.matches("\\d{15,25}")) return ChannelCheck.INVALID;
        try {
            Map<String, Object> channel = discordRateLimiter.acquireGlobalBotSlot().then(webClient.get()
                    .uri("/channels/{channelId}", channelId)
                    .header("Authorization", "Bot " + token)
                    .retrieve()
                    .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {}))
                    .block(CALL_TIMEOUT);
            if (channel == null) return ChannelCheck.UNKNOWN;
            boolean textLike = channel.get("type") instanceof Number type && (type.intValue() == 0 || type.intValue() == 5);
            return textLike && guildId.equals(channel.get("guild_id")) ? ChannelCheck.VALID : ChannelCheck.INVALID;
        } catch (WebClientResponseException e) {
            int status = e.getStatusCode().value();
            return status == 403 || status == 404 ? ChannelCheck.INVALID : ChannelCheck.UNKNOWN;
        } catch (Exception e) {
            log.warn("Gagal memverifikasi channel {}: {}", channelId, e.getMessage());
            return ChannelCheck.UNKNOWN;
        }
    }

    public boolean sendChannelMessage(String channelId, String content, Map<String, Object> embed,
                                      Map<String, Object> allowedMentions) {
        Map<String, Object> body = new HashMap<>();
        body.put("allowed_mentions", allowedMentions);
        if (content != null) body.put("content", content);
        if (embed != null) body.put("embeds", List.of(embed));

        try {
            discordRateLimiter.acquireGlobalBotSlot().then(webClient.post()
                    .uri("/channels/{channelId}/messages", channelId)
                    .header("Authorization", "Bot " + token)
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                    .transform(this::withRetry))
                    .block(CALL_TIMEOUT);
            return true;
        } catch (Exception e) {
            log.error("Gagal mengirim pesan notifikasi ke channel {}", channelId, e);
            return false;
        }
    }

    /** Profil bot Glitchtrap sendiri (/users/@me pakai Bot token) - sumber avatar buat icon author embed notifikasi. Di-cache lama (lihat CacheConfig) karena avatar bot praktis statis & method ini ada di hot path scheduler notifikasi. */
    @Cacheable(value = "discord_bot_user", key = "'self'", unless = "#result == null")
    public Map<String, Object> getBotUser() {
        try {
            return discordRateLimiter.acquireGlobalBotSlot().then(webClient.get()
                    .uri("/users/@me")
                    .header("Authorization", "Bot " + token)
                    .retrieve()
                    .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                    .transform(this::withRetry))
                    .block(CALL_TIMEOUT);
        } catch (Exception e) {
            log.error("Gagal mengambil profil bot Glitchtrap sendiri", e);
            return null;
        }
    }

    /** Rakit URL CDN avatar bot Glitchtrap - fallback ke avatar default Discord kalau bot belum pernah set avatar custom / gagal diambil. */
    public String getBotAvatarUrl() {
        Map<String, Object> botUser = getBotUser();
        if (botUser == null || botUser.get("id") == null) {
            return "https://cdn.discordapp.com/embed/avatars/0.png";
        }
        Object avatarHash = botUser.get("avatar");
        if (avatarHash == null) {
            return "https://cdn.discordapp.com/embed/avatars/0.png";
        }
        return "https://cdn.discordapp.com/avatars/" + botUser.get("id") + "/" + avatarHash + ".png";
    }

    public void modifyClientNickname(String guildId, String newNickname) {
        Map<String, Object> body = new HashMap<>();
        body.put("nick", newNickname);

        Map<String, Object> updatedMember;
        try {
            updatedMember = discordRateLimiter.acquireGlobalBotSlot().then(webClient.patch()
                    .uri("/guilds/{guildId}/members/@me", guildId)
                    .header("Authorization", "Bot " + token)
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                    .transform(this::withRetry))
                    .block(CALL_TIMEOUT);
        } catch (Exception e) {
            log.error("Gagal mengubah nickname bot di guild {}", guildId, e);
            return;
        }

        if (updatedMember == null) return;
        try {
            updateCachedClientMember(guildId, updatedMember);
        } catch (Exception e) {
            log.error("Gagal memperbarui cache clientMember untuk guild {}", guildId, e);
        }
    }

    @SuppressWarnings("unchecked")
    private void updateCachedClientMember(String guildId, Map<String, Object> updatedMember) {
        Cache cache = cacheManager.getCache("discord_guild");
        if (cache == null) return;

        Cache.ValueWrapper wrapper = cache.get(guildId);
        Map<String, Object> cachedGuild;

        if (wrapper != null && wrapper.get() != null) {
            cachedGuild = new HashMap<>((Map<String, Object>) wrapper.get());
        } else {
            cachedGuild = new HashMap<>();
            cachedGuild.put("info", retrieveGuild(guildId));
            cachedGuild.put("channels", retrieveGuildChannels(guildId));
            cachedGuild.put("roles", retrieveGuildRoles(guildId));
        }

        cachedGuild.put("clientMember", updatedMember);
        cache.put(guildId, cachedGuild);
    }

    private Map<String, Object> retrieveGuild(String guildId) {
        return guildRequest(guildId).block(CALL_TIMEOUT);
    }

    private Mono<Map<String, Object>> guildRequest(String guildId) {
        return discordRateLimiter.acquireGlobalBotSlot().then(webClient.get()
                .uri("/guilds/{guildId}?with_counts=true", guildId)
                .header("Authorization", "Bot " + token)
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                .transform(this::withRetry))
                .onErrorResume(e -> {
                    log.error("Gagal mengambil info guild {}", guildId, e);
                    return Mono.empty();
                });
    }

    private Map<String, Object> retrieveGuildClientMember(String guildId) {
        return clientMemberRequest(guildId).block(CALL_TIMEOUT);
    }

    private Mono<Map<String, Object>> clientMemberRequest(String guildId) {
        return discordRateLimiter.acquireGlobalBotSlot().then(webClient.get()
                .uri("/guilds/{guildId}/members/{clientId}", guildId, clientId)
                .header("Authorization", "Bot " + token)
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                .transform(this::withRetry))
                .onErrorResume(e -> {
                    log.error("Gagal mengambil client member guild {}", guildId, e);
                    return Mono.empty();
                });
    }

    private List<Map<String, Object>> retrieveGuildChannels(String guildId) {
        return channelsRequest(guildId).block(CALL_TIMEOUT);
    }

    private Mono<List<Map<String, Object>>> channelsRequest(String guildId) {
        return discordRateLimiter.acquireGlobalBotSlot().then(webClient.get()
                .uri("/guilds/{guildId}/channels", guildId)
                .header("Authorization", "Bot " + token)
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<List<Map<String, Object>>>() {})
                .transform(this::withRetry))
                .onErrorResume(e -> {
                    log.error("Gagal mengambil channels guild {}", guildId, e);
                    return Mono.empty();
                });
    }

    private List<Map<String, Object>> retrieveGuildRoles(String guildId) {
        return rolesRequest(guildId).block(CALL_TIMEOUT);
    }

    private Mono<List<Map<String, Object>>> rolesRequest(String guildId) {
        return discordRateLimiter.acquireGlobalBotSlot().then(webClient.get()
                .uri("/guilds/{guildId}/roles", guildId)
                .header("Authorization", "Bot " + token)
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<List<Map<String, Object>>>() {})
                .transform(this::withRetry))
                .onErrorResume(e -> {
                    log.error("Gagal mengambil roles guild {}", guildId, e);
                    return Mono.empty();
                });
    }

    private List<Map<String, Object>> retrieveGuilds(String accessToken) {
        try {
            List<Map<String, Object>> result = webClient.get()
                    .uri("/users/@me/guilds")
                    .header("Authorization", "Bearer " + accessToken)
                    .retrieve()
                    .bodyToMono(new ParameterizedTypeReference<List<Map<String, Object>>>() {})
                    .transform(this::withRetry)
                    .block(CALL_TIMEOUT);
            return result != null ? result : List.of();
        } catch (Exception e) {
            log.error("Gagal mengambil guild milik user", e);
            return List.of();
        }
    }

    /**
     * with_counts=true - minta Discord sisipin approximate_member_count &
     * approximate_presence_count per guild. Dipakai AdminController buat
     * hitung "Total pengguna" (jumlah member across semua server bot) - kalau
     * nggak dikasih true, field itu nggak ikut dikirim Discord sama sekali.
     * Aman ditambahin di sini (bukan bikin method terpisah) - konsumen lama
     * yang nggak butuh field ini (guildsClient() di UserController) tetap
     * jalan normal, cuma dapet field ekstra yang nggak mereka pakai.
     */
    private List<Map<String, Object>> retrieveClientGuilds() {
        try {
            // Discord membatasi 200 guild per halaman.
            List<Map<String, Object>> all = new ArrayList<>();
            String after = null;
            while (true) {
                List<Map<String, Object>> page = discordRateLimiter.acquireGlobalBotSlot().then(webClient.get()
                        .uri("/users/@me/guilds?with_counts=true&limit=200" + (after == null ? "" : "&after=" + after))
                        .header("Authorization", "Bot " + token)
                        .retrieve()
                        .bodyToMono(new ParameterizedTypeReference<List<Map<String, Object>>>() {})
                        .transform(this::withRetry))
                        .block(CALL_TIMEOUT);
                if (page == null || page.isEmpty()) return all;
                all.addAll(page);
                if (page.size() < 200) return all;
                after = String.valueOf(page.get(page.size() - 1).get("id"));
            }
        } catch (Exception e) {
            log.error("Gagal mengambil guild milik bot", e);
            return List.of();
        }
    }

    private <T> Mono<T> withRetry(Mono<T> mono) {
        return mono.retryWhen(Retry.from(retrySignals -> retrySignals
                .zipWith(Flux.range(1, Integer.MAX_VALUE), (signal, attempt) -> {
                    if (attempt > 3) {
                        throw Exceptions.propagate(signal.failure());
                    }
                    return Tuples.of(signal.failure(), attempt);
                })
                .flatMap(tuple -> {
                    Throwable error = tuple.getT1();
                    int attempt = tuple.getT2();

                    if (error instanceof WebClientResponseException wcre && wcre.getStatusCode().value() == 429) {
                        String retryAfterHeader = wcre.getHeaders().getFirst("Retry-After");
                        double retryAfterSeconds = retryAfterHeader != null ? Double.parseDouble(retryAfterHeader) : 1.0;
                        log.warn("Kena 429 dari Discord, menunggu {} detik sesuai Retry-After", retryAfterSeconds);
                        return Mono.delay(Duration.ofMillis((long) (retryAfterSeconds * 1000)));
                    }

                    long backoffMillis = Math.min(200L * (1L << (attempt - 1)), 2000L);
                    log.warn("Retry ke-{} panggilan Discord API setelah error: {}", attempt, error.getMessage());
                    return Mono.delay(Duration.ofMillis(backoffMillis));
                })
        ));
    }

    /** Ambil profil user Discord mana pun menggunakan Bot token (di-cache agar tidak memicu 429). */
    @Cacheable(value = "discord_users", key = "'bot:' + #userId", unless = "#result == null")
    public Map<String, Object> getUserById(String userId) {
        if (userId == null || !userId.matches("\\d{5,30}")) return null;
        try {
            return discordRateLimiter.acquireGlobalBotSlot().then(webClient.get()
                    .uri("/users/{userId}", userId)
                    .header("Authorization", "Bot " + token)
                    .retrieve()
                    .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                    .transform(this::withRetry))
                    .block(CALL_TIMEOUT);
        } catch (Exception e) {
            log.debug("Gagal mengambil profil user {} via bot token: {}", userId, e.getMessage());
            return null;
        }
    }

    /**
     * Ambil daftar ban langsung dari Discord API (tidak disimpan di database kita).
     */
    public List<Map<String, Object>> getGuildBans(String guildId) {
        List<Map<String, Object>> all = new ArrayList<>();
        String after = null;
        while (true) {
            String uri = "/guilds/" + guildId + "/bans?limit=1000" + (after == null ? "" : "&after=" + after);
            List<Map<String, Object>> page = discordRateLimiter.acquireGlobalBotSlot().then(webClient.get()
                    .uri(uri)
                    .header("Authorization", "Bot " + token)
                    .retrieve()
                    .bodyToMono(new ParameterizedTypeReference<List<Map<String, Object>>>() {})
                    .transform(this::withRetry))
                    .block(CALL_TIMEOUT);
            if (page == null || page.isEmpty()) break;
            all.addAll(page);
            if (page.size() < 1000) break;
            Object lastUserObj = page.get(page.size() - 1).get("user");
            if (lastUserObj instanceof Map<?, ?> lastUser && lastUser.get("id") != null) {
                after = String.valueOf(lastUser.get("id"));
            } else {
                break;
            }
        }
        return all;
    }

    /**
     * Ambil audit log MEMBER_BAN_ADD (action_type=22) secara best-effort untuk
     * melengkapi informasi moderator dan waktu ban. Jika bot tidak memiliki
     * izin VIEW_AUDIT_LOG (403) atau gagal, return map kosong tanpa menggagalkan
     * daftar ban utama.
     */
    @SuppressWarnings("unchecked")
    public Map<String, Map<String, Object>> getGuildBanAuditLogs(String guildId) {
        try {
            Map<String, Object> auditLog = discordRateLimiter.acquireGlobalBotSlot().then(webClient.get()
                    .uri("/guilds/{guildId}/audit-logs?action_type=22&limit=100", guildId)
                    .header("Authorization", "Bot " + token)
                    .retrieve()
                    .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                    .transform(this::withRetry))
                    .block(CALL_TIMEOUT);
            if (auditLog == null) return Map.of();

            Map<String, Map<String, Object>> usersById = new HashMap<>();
            Object usersObj = auditLog.get("users");
            if (usersObj instanceof List<?> users) {
                for (Object u : users) {
                    if (u instanceof Map<?, ?> userMap && userMap.get("id") != null) {
                        usersById.put(String.valueOf(userMap.get("id")), (Map<String, Object>) userMap);
                    }
                }
            }

            Map<String, Map<String, Object>> result = new HashMap<>();
            Object entriesObj = auditLog.get("audit_log_entries");
            if (entriesObj instanceof List<?> entries) {
                for (Object e : entries) {
                    if (!(e instanceof Map<?, ?> entry)) continue;
                    Object targetIdObj = entry.get("target_id");
                    if (targetIdObj == null) continue;
                    String targetId = String.valueOf(targetIdObj);
                    // Audit log Discord urut dari terbaru -> simpan yang pertama saja per targetId.
                    if (result.containsKey(targetId)) continue;

                    String entryId = entry.get("id") != null ? String.valueOf(entry.get("id")) : null;
                    String bannedAt = null;
                    if (entryId != null && entryId.matches("\\d+")) {
                        long timestampMs = (Long.parseLong(entryId) >>> 22) + 1420070400000L;
                        bannedAt = java.time.Instant.ofEpochMilli(timestampMs).toString();
                    }

                    String moderatorId = entry.get("user_id") != null ? String.valueOf(entry.get("user_id")) : null;
                    Map<String, Object> modUser = moderatorId != null ? usersById.get(moderatorId) : null;
                    String moderatorUsername = modUser != null ? String.valueOf(modUser.getOrDefault("username", moderatorId)) : moderatorId;

                    Map<String, Object> meta = new HashMap<>();
                    meta.put("moderatorId", moderatorId);
                    meta.put("moderatorUsername", moderatorUsername);
                    meta.put("bannedAt", bannedAt);
                    result.put(targetId, meta);
                }
            }
            return result;
        } catch (WebClientResponseException e) {
            log.warn("Audit log ban guild {} tidak dapat diakses (HTTP {})", guildId, e.getStatusCode().value());
            return null;
        } catch (Exception e) {
            log.warn("Gagal mengambil audit log ban guild {}: {}", guildId, e.getMessage());
            return null;
        }
    }

    /** Hapus ban (unban) member di Discord menggunakan Bot token. */
    public void unbanGuildMember(String guildId, String userId) {
        if (userId == null || !userId.matches("\\d{5,30}")) {
            throw new IllegalArgumentException("User ID tidak valid.");
        }
        discordRateLimiter.acquireGlobalBotSlot().then(webClient.delete()
                .uri("/guilds/{guildId}/bans/{userId}", guildId, userId)
                .header("Authorization", "Bot " + token)
                .retrieve()
                .toBodilessEntity()
                .transform(this::withRetry))
                .block(CALL_TIMEOUT);
    }

    /**
     * Kirim pesan plain-text (opsional dengan maksimal 2 gambar) ke channel Discord
     * menggunakan Bot token.
     */
    @SuppressWarnings("unchecked")
    public Map<String, Object> sendChannelMessage(
            String channelId,
            String messageContent,
            List<org.springframework.web.multipart.MultipartFile> images,
            boolean allowEveryone,
            List<String> allowedRoleIds
    ) {
        if (channelId == null || !channelId.matches("\\d{5,30}")) {
            throw new IllegalArgumentException("Channel ID tidak valid.");
        }

        org.springframework.http.client.MultipartBodyBuilder builder = new org.springframework.http.client.MultipartBodyBuilder();

        Map<String, Object> payload = new HashMap<>();
        if (messageContent != null && !messageContent.isEmpty()) {
            payload.put("content", messageContent);
        }

        Map<String, Object> allowedMentions = new HashMap<>();
        List<String> parseList = new ArrayList<>();
        if (allowEveryone) {
            parseList.add("everyone");
        }
        allowedMentions.put("parse", parseList);
        if (allowedRoleIds != null && !allowedRoleIds.isEmpty()) {
            allowedMentions.put("roles", allowedRoleIds);
        }
        payload.put("allowed_mentions", allowedMentions);

        try {
            String payloadJson = new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(payload);
            builder.part("payload_json", payloadJson, MediaType.APPLICATION_JSON);

            if (images != null) {
                for (int i = 0; i < images.size(); i++) {
                    org.springframework.web.multipart.MultipartFile file = images.get(i);
                    if (file == null || file.isEmpty()) continue;

                    String originalName = file.getOriginalFilename();
                    String safeFilename = (originalName != null && !originalName.isBlank())
                            ? originalName.replaceAll("[^a-zA-Z0-9._-]", "_")
                            : "image_" + i + ".png";
                    String contentType = (file.getContentType() != null && !file.getContentType().isBlank())
                            ? file.getContentType()
                            : MediaType.APPLICATION_OCTET_STREAM_VALUE;

                    byte[] bytes = file.getBytes();
                    org.springframework.core.io.ByteArrayResource resource = new org.springframework.core.io.ByteArrayResource(bytes) {
                        @Override
                        public String getFilename() {
                            return safeFilename;
                        }
                    };
                    builder.part("files[" + i + "]", resource, MediaType.parseMediaType(contentType))
                            .filename(safeFilename);
                }
            }
        } catch (Exception e) {
            throw new IllegalStateException("Gagal menyiapkan payload pengumuman: " + e.getMessage(), e);
        }

        return discordRateLimiter.acquireGlobalBotSlot().then(webClient.post()
                .uri("/channels/{channelId}/messages", channelId)
                .header("Authorization", "Bot " + token)
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(org.springframework.web.reactive.function.BodyInserters.fromMultipartData(builder.build()))
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                .transform(this::withRetry))
                .block(Duration.ofSeconds(30));
    }

    /** Ambil satu pesan dari channel Discord (returns null jika 404/sudah dihapus). */
    public Map<String, Object> getChannelMessage(String channelId, String messageId) {
        if (channelId == null || !channelId.matches("\\d{5,30}") ||
                messageId == null || !messageId.matches("\\d{5,30}")) {
            return null;
        }
        try {
            return discordRateLimiter.acquireGlobalBotSlot().then(webClient.get()
                    .uri("/channels/{channelId}/messages/{messageId}", channelId, messageId)
                    .header("Authorization", "Bot " + token)
                    .retrieve()
                    .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                    .transform(this::withRetry))
                    .block(CALL_TIMEOUT);
        } catch (WebClientResponseException.NotFound e) {
            return null;
        }
    }

    /** Hapus satu pesan dari channel Discord (mengabaikan 404 jika sudah dihapus manual). */
    public void deleteChannelMessage(String channelId, String messageId) {
        if (channelId == null || !channelId.matches("\\d{5,30}") ||
                messageId == null || !messageId.matches("\\d{5,30}")) {
            throw new IllegalArgumentException("Channel ID atau Message ID tidak valid.");
        }
        try {
            discordRateLimiter.acquireGlobalBotSlot().then(webClient.delete()
                    .uri("/channels/{channelId}/messages/{messageId}", channelId, messageId)
                    .header("Authorization", "Bot " + token)
                    .retrieve()
                    .toBodilessEntity()
                    .transform(this::withRetry))
                    .block(CALL_TIMEOUT);
        } catch (WebClientResponseException.NotFound ignored) {
            // Pesan sudah dihapus manual di Discord
        }
    }

    /**
     * Daftar voice channel (type 2) & stage channel (type 13) di guild di mana
     * bot memiliki izin View Channel + Connect + Speak.
     */
    public List<Map<String, Object>> getPlayableVoiceChannels(String guildId) {
        final long required = (1L << 10) | (1L << 20) | (1L << 21); // VIEW_CHANNEL | CONNECT | SPEAK
        return getChannelsWithPermissions(guildId, java.util.Set.of(2, 13), required);
    }

    /**
     * Daftar text channel (type 0) & announcement channel (type 5) di guild di mana
     * bot memiliki izin View Channel + Send Messages + Embed Links.
     */
    public List<Map<String, Object>> getPlayableTextChannels(String guildId) {
        final long required = (1L << 10) | (1L << 11) | (1L << 14); // VIEW_CHANNEL | SEND_MESSAGES | EMBED_LINKS
        return getChannelsWithPermissions(guildId, java.util.Set.of(0, 5), required);
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> getChannelsWithPermissions(
            String guildId,
            java.util.Set<Integer> allowedTypes,
            long requiredPerms
    ) {
        final long PERM_ADMINISTRATOR = 1L << 3;

        Map<String, Object> guild = getGuild(guildId);
        if (guild == null || !(guild.get("channels") instanceof List<?> rawChannels)) {
            return List.of();
        }

        // Ambil user ID bot sendiri
        Map<String, Object> botUser = discordRateLimiter.acquireGlobalBotSlot().then(webClient.get()
                .uri("/users/@me")
                .header("Authorization", "Bot " + token)
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                .transform(this::withRetry))
                .block(CALL_TIMEOUT);

        if (botUser == null || botUser.get("id") == null) {
            return List.of();
        }
        String botUserId = String.valueOf(botUser.get("id"));

        // Ambil role yang dimiliki bot di guild ini
        Map<String, Object> botMember = discordRateLimiter.acquireGlobalBotSlot().then(webClient.get()
                .uri("/guilds/{guildId}/members/{userId}", guildId, botUserId)
                .header("Authorization", "Bot " + token)
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                .transform(this::withRetry))
                .block(CALL_TIMEOUT);

        java.util.Set<String> botRoleIds = new java.util.HashSet<>();
        if (botMember != null && botMember.get("roles") instanceof List<?> rolesObj) {
            for (Object r : rolesObj) {
                if (r != null) botRoleIds.add(String.valueOf(r));
            }
        }

        // Hitung base permissions dari @everyone + semua role milik bot
        long basePerms = 0L;
        if (guild.get("roles") instanceof List<?> rawRoles) {
            for (Object roleObj : rawRoles) {
                if (!(roleObj instanceof Map<?, ?> role)) continue;
                String roleId = role.get("id") != null ? String.valueOf(role.get("id")) : "";
                if (guildId.equals(roleId) || botRoleIds.contains(roleId)) {
                    Object pObj = role.get("permissions");
                    if (pObj != null) {
                        try {
                            basePerms |= Long.parseUnsignedLong(String.valueOf(pObj));
                        } catch (NumberFormatException ignored) {}
                    }
                }
            }
        }
        boolean isAdmin = (basePerms & PERM_ADMINISTRATOR) == PERM_ADMINISTRATOR;

        List<Map<String, Object>> result = new ArrayList<>();
        for (Object chObj : rawChannels) {
            if (!(chObj instanceof Map<?, ?> ch)) continue;
            int type = ch.get("type") instanceof Number n ? n.intValue() : -1;
            if (!allowedTypes.contains(type)) continue;

            boolean allowed = isAdmin;
            if (!allowed) {
                long perms = basePerms;
                long roleAllow = 0L;
                long roleDeny = 0L;
                long memberAllow = 0L;
                long memberDeny = 0L;
                long everyoneAllow = 0L;
                long everyoneDeny = 0L;
                boolean hasMemberOverwrite = false;
                boolean hasEveryoneOverwrite = false;

                if (ch.get("permission_overwrites") instanceof List<?> overwrites) {
                    for (Object owObj : overwrites) {
                        if (!(owObj instanceof Map<?, ?> ow)) continue;
                        String owId = ow.get("id") != null ? String.valueOf(ow.get("id")) : "";
                        long allow = parsePerm(ow.get("allow"));
                        long deny = parsePerm(ow.get("deny"));

                        if (guildId.equals(owId)) {
                            everyoneAllow = allow;
                            everyoneDeny = deny;
                            hasEveryoneOverwrite = true;
                        } else if (botUserId.equals(owId)) {
                            memberAllow = allow;
                            memberDeny = deny;
                            hasMemberOverwrite = true;
                        } else if (botRoleIds.contains(owId)) {
                            roleAllow |= allow;
                            roleDeny |= deny;
                        }
                    }
                }

                if (hasEveryoneOverwrite) {
                    perms &= ~everyoneDeny;
                    perms |= everyoneAllow;
                }
                perms &= ~roleDeny;
                perms |= roleAllow;
                if (hasMemberOverwrite) {
                    perms &= ~memberDeny;
                    perms |= memberAllow;
                }

                allowed = (perms & requiredPerms) == requiredPerms;
            }

            if (allowed) {
                Map<String, Object> item = new java.util.LinkedHashMap<>();
                item.put("id", String.valueOf(ch.get("id")));
                item.put("name", ch.get("name") != null ? String.valueOf(ch.get("name")) : "channel");
                item.put("type", type);
                item.put("position", ch.get("position") instanceof Number n ? n.intValue() : 0);
                result.add(item);
            }
        }

        result.sort(java.util.Comparator.comparingInt(m -> (int) m.get("position")));
        return result;
    }

    private long parsePerm(Object val) {
        if (val == null) return 0L;
        try {
            return Long.parseUnsignedLong(String.valueOf(val));
        } catch (NumberFormatException e) {
            return 0L;
        }
    }
}
