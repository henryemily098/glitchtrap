package org.glitchtrap.websocket;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;

/**
 * Satu handler untuk semua koneksi dashboard Music Entity, di-multiplex per
 * guildId. Menyimpan session HANYA di memori instance ini (tidak lewat
 * Redis) - itu sudah cukup untuk horizontal scaling karena fan-out
 * antar-instance backend sudah ditangani oleh Redis pub/sub (lihat
 * {@link org.glitchtrap.redis.MusicStateSubscriber}): setiap instance
 * backend menerima SEMUA event state lewat pub/sub, lalu cukup meneruskan ke
 * session lokalnya sendiri. Tidak perlu tahu-menahu session di instance lain.
 */
@Component
public class MusicWebSocketHandler extends TextWebSocketHandler {

    private static final Logger log = LoggerFactory.getLogger(MusicWebSocketHandler.class);
    public static final String GUILD_ID_ATTRIBUTE = "guildId";

    private final ConcurrentHashMap<String, Set<WebSocketSession>> sessionsByGuild = new ConcurrentHashMap<>();
    private final org.glitchtrap.service.MusicService musicService;

    public MusicWebSocketHandler(org.glitchtrap.service.MusicService musicService) {
        this.musicService = musicService;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        String guildId = (String) session.getAttributes().get(GUILD_ID_ATTRIBUTE);
        if (guildId == null) {
            closeQuietly(session, CloseStatus.POLICY_VIOLATION);
            return;
        }

        sessionsByGuild.computeIfAbsent(guildId, id -> new CopyOnWriteArraySet<>()).add(session);
        log.debug("WebSocket musik terhubung untuk guild {} (total session: {})", guildId, sessionsByGuild.get(guildId).size());

        // Kirim snapshot terakhir supaya UI tidak kosong sampai event
        // berikutnya terjadi (bisa saja baru beberapa menit lagi).
        try {
            String lastState = musicService.getLastKnownState(guildId);
            if (lastState != null && session.isOpen()) {
                synchronized (session) {
                    session.sendMessage(new TextMessage(lastState));
                }
            }
        } catch (Exception e) {
            log.debug("Gagal kirim snapshot awal guild {}: {}", guildId, e.getMessage());
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        String guildId = (String) session.getAttributes().get(GUILD_ID_ATTRIBUTE);
        if (guildId == null) return;

        Set<WebSocketSession> sessions = sessionsByGuild.get(guildId);
        if (sessions == null) return;

        sessions.remove(session);
        if (sessions.isEmpty()) sessionsByGuild.remove(guildId, sessions);
    }

    /** Dipanggil oleh {@link org.glitchtrap.redis.MusicStateSubscriber} tiap ada state baru dari bot. */
    public void broadcastToGuild(String guildId, String jsonPayload) {
        Set<WebSocketSession> sessions = sessionsByGuild.get(guildId);
        if (sessions == null || sessions.isEmpty()) return;

        TextMessage message = new TextMessage(jsonPayload);
        for (WebSocketSession session : sessions) {
            if (!session.isOpen()) {
                sessions.remove(session);
                continue;
            }
            try {
                // synchronized wajib: WebSocketSession Spring tidak thread-safe
                // untuk concurrent send, dan broadcast bisa datang dari thread
                // Redis listener kapan saja bersamaan dengan thread lain.
                synchronized (session) {
                    session.sendMessage(message);
                }
            } catch (IOException e) {
                log.warn("Gagal kirim state musik ke 1 session guild {}, menutup session tsb", guildId);
                closeQuietly(session, CloseStatus.SERVER_ERROR);
                sessions.remove(session);
            }
        }
    }

    private void closeQuietly(WebSocketSession session, CloseStatus status) {
        try {
            session.close(status);
        } catch (IOException ignored) {
        }
    }
}
