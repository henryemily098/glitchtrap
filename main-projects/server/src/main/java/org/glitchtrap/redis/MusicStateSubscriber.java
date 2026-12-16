package org.glitchtrap.redis;

import org.glitchtrap.websocket.MusicWebSocketHandler;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.connection.MessageListener;
import org.springframework.data.redis.connection.Message;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;

@Component
public class MusicStateSubscriber implements MessageListener {

    private static final Logger log = LoggerFactory.getLogger(MusicStateSubscriber.class);
    private static final String CHANNEL_PREFIX = "music:state:";

    private final MusicWebSocketHandler webSocketHandler;

    public MusicStateSubscriber(MusicWebSocketHandler webSocketHandler) {
        this.webSocketHandler = webSocketHandler;
    }

    @Override
    public void onMessage(Message message, byte[] pattern) {
        String channel = new String(message.getChannel(), StandardCharsets.UTF_8);
        if (!channel.startsWith(CHANNEL_PREFIX)) return;

        String guildId = channel.substring(CHANNEL_PREFIX.length());
        String payload = new String(message.getBody(), StandardCharsets.UTF_8);

        try {
            webSocketHandler.broadcastToGuild(guildId, payload);
        } catch (Exception e) {
            log.error("Gagal meneruskan state musik guild {} ke WebSocket", guildId, e);
        }
    }
}
