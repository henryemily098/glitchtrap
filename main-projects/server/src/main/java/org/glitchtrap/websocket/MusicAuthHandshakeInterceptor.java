package org.glitchtrap.websocket;

import org.glitchtrap.service.SessionService;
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

    private final SessionService sessionService;

    public MusicAuthHandshakeInterceptor(SessionService sessionService) {
        this.sessionService = sessionService;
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
        String path = request.getURI().getPath();
        Matcher matcher = GUILD_ID_PATTERN.matcher(path);
        if (!matcher.find()) {
            response.setStatusCode(HttpStatus.BAD_REQUEST);
            return false;
        }
        String guildId = matcher.group(1);

        // Kelayakan (admin server) sudah dicek saat tiket diterbitkan.
        SessionService.WsTicket ticket = sessionService.consumeWsTicket(extractTicket(request)).orElse(null);
        if (ticket == null) {
            response.setStatusCode(HttpStatus.UNAUTHORIZED);
            return false;
        }
        if (!ticket.guildId().equals(guildId)) {
            response.setStatusCode(HttpStatus.FORBIDDEN);
            return false;
        }
        String userId = ticket.userId();

        attributes.put(MusicWebSocketHandler.GUILD_ID_ATTRIBUTE, guildId);
        attributes.put("userId", userId);
        return true;
    }

    @Override
    public void afterHandshake(ServerHttpRequest request, ServerHttpResponse response,
                                WebSocketHandler wsHandler, Exception exception) {
        if (exception != null) log.debug("Handshake WebSocket musik gagal: {}", exception.getMessage());
    }

    private String extractTicket(ServerHttpRequest request) {
        if (!(request instanceof ServletServerHttpRequest servletRequest)) return null;
        String query = servletRequest.getServletRequest().getQueryString();
        if (query == null) return null;

        return UriComponentsBuilder.newInstance()
                .query(query)
                .build()
                .getQueryParams()
                .getFirst("ticket");
    }
}
