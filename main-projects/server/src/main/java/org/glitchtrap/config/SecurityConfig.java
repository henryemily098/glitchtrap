package org.glitchtrap.config;

import org.glitchtrap.security.JwtAuthenticationFilter;
import org.glitchtrap.security.RestAuthenticationEntryPoint;
import org.springframework.context.annotation.Bean;
import org.springframework.security.config.Customizer;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final RestAuthenticationEntryPoint restAuthenticationEntryPoint;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter,
                          RestAuthenticationEntryPoint restAuthenticationEntryPoint) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.restAuthenticationEntryPoint = restAuthenticationEntryPoint;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                // API stateless berbasis Bearer token (bukan cookie/session) -> CSRF tidak relevan di sini.
                .csrf(csrf -> csrf.disable())
                // Preflight CORS dijawab Spring (nginx tidak lagi menambah header CORS).
                .cors(Customizer.withDefaults())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(ex -> ex.authenticationEntryPoint(restAuthenticationEntryPoint))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(
                                "/api/v1/auth",
                                "/api/v1/auth/**",
                                "/actuator/health",
                                "/actuator/info",
                                // Auth WebSocket musik ditangani manual oleh
                                // MusicAuthHandshakeInterceptor (browser tidak
                                // bisa kirim header Authorization saat handshake).
                                "/ws/**",
                                // Dipanggil bot Discord (bukan dashboard), auth
                                // pakai shared secret X-Internal-Token, dicek
                                // manual di InternalWarningController - bukan
                                // JWT user biasa karena bot nggak punya sesi OAuth.
                                "/api/v1/internal/**",
                                // Halaman leaderboard publik (/leaderboard/:id) -
                                // BISA diakses siapapun termasuk non-member guild,
                                // jadi memang tidak pernah butuh JWT sama sekali.
                                "/api/v1/public/**"
                        ).permitAll()
                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}