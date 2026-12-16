package org.glitchtrap.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.glitchtrap.component.JwtProvider;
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

    public JwtAuthenticationFilter(JwtProvider jwtProvider) {
        this.jwtProvider = jwtProvider;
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
                    String discordAccessToken = jwtProvider.getDiscordTokenFromToken(jwtToken);

                    DiscordAuthenticationToken authentication =
                            new DiscordAuthenticationToken(discordUserId, discordAccessToken);
                    SecurityContextHolder.getContext().setAuthentication(authentication);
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
