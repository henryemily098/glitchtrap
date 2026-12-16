package org.glitchtrap.websocket;

import org.glitchtrap.component.JwtProvider;
import org.glitchtrap.service.DiscordService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;
import org.springframework.web.util.UriComponentsBuilder;

import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Autentikasi handshake WebSocket dilakukan MANUAL di sini (bukan lewat
 * Spring Security filter chain seperti REST API) karena browser native
 * WebSocket API tidak bisa mengirim custom header "Authorization" saat
 * membuka koneksi - satu-satunya cara yang portable adalah lewat query
 * param. Makanya endpoint ini sengaja di-permitAll di SecurityConfig dan
 * proteksinya sepenuhnya ada di interceptor ini.
 */
@Component
public class MusicAuthHandshakeInterceptor implements HandshakeInterceptor {

    private static final Logger log = LoggerFactory.getLogger(MusicAuthHandshakeInterceptor.class);
    private static final Pattern GUILD_ID_PATTERN = Pattern.compile("/ws/music/([0-9]+)$");

    private final JwtProvider jwtProvider;
    private final DiscordService discordService;

    public MusicAuthHandshakeInterceptor(JwtProvider jwtProvider, DiscordService discordService) {
        this.jwtProvider = jwtProvider;
        this.discordService = discordService;
    }

    @Override
    public boolean beforeHandshake(ServerHttpRequest request, ServerHttpResponse response,
                                    WebSocketHandler wsHandler, Map<String, Object> attributes) {
        // DIAGNOSTIK SEMENTARA: cetak header mentah yang benar-benar diterima
        // Spring untuk request ini. Kalau "Upgrade"/"Connection" sudah null
        // DI SINI (sebelum pengecekan apapun dari kita), berarti header itu
        // memang sudah hilang SEBELUM sampai ke aplikasi Spring - artinya ada
        // sesuatu di antara browser & backend (proxy/antivirus/VPN lokal)
        // yang menghapusnya, bukan bug di kode kita. Kalau header ini ADA di
        // sini tapi error tetap muncul, baru itu tanda ada masalah lain.
        log.info("[WS-DEBUG] Upgrade={}, Connection={}, Origin={}, Path={}",
                request.getHeaders().getFirst("Upgrade"),
                request.getHeaders().getFirst("Connection"),
                request.getHeaders().getFirst("Origin"),
                request.getURI().getPath());

        String path = request.getURI().getPath();
        Matcher matcher = GUILD_ID_PATTERN.matcher(path);
        if (!matcher.find()) {
            response.setStatusCode(HttpStatus.BAD_REQUEST);
            return false;
        }
        String guildId = matcher.group(1);

        String token = extractToken(request);
        if (token == null || !jwtProvider.validateToken(token)) {
            response.setStatusCode(HttpStatus.UNAUTHORIZED);
            return false;
        }

        String userId;
        String discordAccessToken;
        try {
            userId = jwtProvider.getDiscordUserIdFromToken(token);
            discordAccessToken = jwtProvider.getDiscordTokenFromToken(token);
        } catch (Exception e) {
            response.setStatusCode(HttpStatus.UNAUTHORIZED);
            return false;
        }

        if (!discordService.isUserEligible(userId, guildId, discordAccessToken)) {
            response.setStatusCode(HttpStatus.FORBIDDEN);
            return false;
        }

        attributes.put(MusicWebSocketHandler.GUILD_ID_ATTRIBUTE, guildId);
        attributes.put("userId", userId);
        return true;
    }

    @Override
    public void afterHandshake(ServerHttpRequest request, ServerHttpResponse response,
                                WebSocketHandler wsHandler, Exception exception) {
        if (exception != null) log.debug("Handshake WebSocket musik gagal: {}", exception.getMessage());
    }

    private String extractToken(ServerHttpRequest request) {
        if (!(request instanceof ServletServerHttpRequest servletRequest)) return null;
        String query = servletRequest.getServletRequest().getQueryString();
        if (query == null) return null;

        return UriComponentsBuilder.newInstance()
                .query(query)
                .build()
                .getQueryParams()
                .getFirst("token");
    }
}
