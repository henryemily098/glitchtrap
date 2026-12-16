package org.glitchtrap.config;

import org.glitchtrap.websocket.MusicAuthHandshakeInterceptor;
import org.glitchtrap.websocket.MusicWebSocketHandler;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {

    private final MusicWebSocketHandler musicWebSocketHandler;
    private final MusicAuthHandshakeInterceptor musicAuthHandshakeInterceptor;

    public WebSocketConfig(MusicWebSocketHandler musicWebSocketHandler,
                            MusicAuthHandshakeInterceptor musicAuthHandshakeInterceptor) {
        this.musicWebSocketHandler = musicWebSocketHandler;
        this.musicAuthHandshakeInterceptor = musicAuthHandshakeInterceptor;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(musicWebSocketHandler, "/ws/music/{guildId}")
                .addInterceptors(musicAuthHandshakeInterceptor)
                // Sama seperti CorsConfig untuk REST - origin dashboard yang diizinkan.
                .setAllowedOrigins("http://localhost:3000", "https://glitchtrapbot.xyz");
    }
}
