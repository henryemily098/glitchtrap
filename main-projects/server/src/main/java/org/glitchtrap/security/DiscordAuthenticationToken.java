package org.glitchtrap.security;

import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;

public class DiscordAuthenticationToken extends AbstractAuthenticationToken {

    private final String discordUserId;
    private final String discordAccessToken;

    private final String sessionId;

    public DiscordAuthenticationToken(String discordUserId, String discordAccessToken, String sessionId) {
        super(AuthorityUtils.NO_AUTHORITIES);
        this.discordUserId = discordUserId;
        this.discordAccessToken = discordAccessToken;
        this.sessionId = sessionId;
        setAuthenticated(true);
    }

    @Override
    public Object getCredentials() {
        return discordAccessToken;
    }

    @Override
    public Object getPrincipal() {
        return discordUserId;
    }

    public String getDiscordUserId() {
        return discordUserId;
    }

    public String getSessionId() {
        return sessionId;
    }

    public String getDiscordAccessToken() {
        return discordAccessToken;
    }
}
