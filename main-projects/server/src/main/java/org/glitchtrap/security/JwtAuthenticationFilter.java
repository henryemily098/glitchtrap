package org.glitchtrap.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.glitchtrap.component.JwtProvider;
import org.glitchtrap.service.SessionService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.lang.NonNull;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(JwtAuthenticationFilter.class);

    private final JwtProvider jwtProvider;

    private final SessionService sessionService;

    public JwtAuthenticationFilter(JwtProvider jwtProvider, SessionService sessionService) {
        this.jwtProvider = jwtProvider;
        this.sessionService = sessionService;
    }

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request,
                                     @NonNull HttpServletResponse response,
                                     @NonNull FilterChain filterChain) throws ServletException, IOException {
        String authHeader = request.getHeader("Authorization");

        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String jwtToken = authHeader.substring(7);

            if (jwtProvider.validateToken(jwtToken)) {
                try {
                    String discordUserId = jwtProvider.getDiscordUserIdFromToken(jwtToken);
                    String sessionId = jwtProvider.getSessionIdFromToken(jwtToken);

                    // Sesi yang sudah logout/kedaluwarsa = tidak terautentikasi.
                    sessionService.findSession(sessionId)
                            .filter(session -> session.userId().equals(discordUserId))
                            .ifPresent(session -> SecurityContextHolder.getContext().setAuthentication(
                                    new DiscordAuthenticationToken(discordUserId, session.accessToken(), sessionId)));
                } catch (Exception e) {
                    log.warn("Gagal mem-parsing klaim JWT yang valid: {}", e.getMessage());
                }
            } else {
                log.debug("JWT tidak valid diterima dari {}", request.getRemoteAddr());
            }
        }

        filterChain.doFilter(request, response);
    }
}
