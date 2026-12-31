package org.glitchtrap.websocket;

import org.glitchtrap.service.DiscordService;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;

import java.util.Map;
import java.util.regex.Pattern;

/**
 * Handshake interceptor untuk WebSocket publik read-only (/ws/public/music/{guildId}).
 * Tidak memerlukan JWT/ticket karena halaman /player/:id memang publik, namun tetap
 * memvalidasi format snowflake guildId dan memastikan bot benar-benar tergabung di guild.
 */
@Component
public class PublicMusicHandshakeInterceptor implements HandshakeInterceptor {

    private static final Pattern SNOWFLAKE = Pattern.compile("^\\d{15,25}$");
    private static final String PATH_PREFIX = "/ws/public/music/";

    private final DiscordService discordService;

    public PublicMusicHandshakeInterceptor(DiscordService discordService) {
        this.discordService = discordService;
    }

    @Override
    public boolean beforeHandshake(ServerHttpRequest request,
                                   ServerHttpResponse response,
                                   WebSocketHandler wsHandler,
                                   Map<String, Object> attributes) {
        String path = request.getURI().getPath();
        if (path == null || !path.startsWith(PATH_PREFIX)) {
            response.setStatusCode(HttpStatus.NOT_FOUND);
            return false;
        }

        String guildId = path.substring(PATH_PREFIX.length());
        int slashIdx = guildId.indexOf('/');
        if (slashIdx >= 0) {
            guildId = guildId.substring(0, slashIdx);
        }

        if (!SNOWFLAKE.matcher(guildId).matches()) {
            response.setStatusCode(HttpStatus.BAD_REQUEST);
            return false;
        }

        Map<String, Object> guild = discordService.getGuild(guildId);
        if (guild == null || guild.get("info") == null) {
            response.setStatusCode(HttpStatus.NOT_FOUND);
            return false;
        }

        attributes.put(MusicWebSocketHandler.GUILD_ID_ATTRIBUTE, guildId);
        return true;
    }

    @Override
    public void afterHandshake(ServerHttpRequest request,
                               ServerHttpResponse response,
                               WebSocketHandler wsHandler,
                               Exception exception) {
        // Tidak ada aksi tambahan
    }
}
