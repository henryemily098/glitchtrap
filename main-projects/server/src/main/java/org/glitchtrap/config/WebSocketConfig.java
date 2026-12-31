package org.glitchtrap.config;

import org.glitchtrap.websocket.MusicAuthHandshakeInterceptor;
import org.glitchtrap.websocket.MusicWebSocketHandler;
import org.glitchtrap.websocket.PublicMusicHandshakeInterceptor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {

    private final MusicWebSocketHandler musicWebSocketHandler;
    private final MusicAuthHandshakeInterceptor musicAuthHandshakeInterceptor;
    private final PublicMusicHandshakeInterceptor publicMusicHandshakeInterceptor;

    @Value("${app.cors.allowed-origins}")
    private String[] allowedOrigins;

    public WebSocketConfig(MusicWebSocketHandler musicWebSocketHandler,
                           MusicAuthHandshakeInterceptor musicAuthHandshakeInterceptor,
                           PublicMusicHandshakeInterceptor publicMusicHandshakeInterceptor) {
        this.musicWebSocketHandler = musicWebSocketHandler;
        this.musicAuthHandshakeInterceptor = musicAuthHandshakeInterceptor;
        this.publicMusicHandshakeInterceptor = publicMusicHandshakeInterceptor;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(musicWebSocketHandler, "/ws/music/{guildId}")
                .addInterceptors(musicAuthHandshakeInterceptor)
                // Sama seperti CorsConfig untuk REST - origin dashboard yang diizinkan.
                .setAllowedOrigins(allowedOrigins);

        registry.addHandler(musicWebSocketHandler, "/ws/public/music/{guildId}")
                .addInterceptors(publicMusicHandshakeInterceptor)
                .setAllowedOrigins(allowedOrigins);
    }
}
