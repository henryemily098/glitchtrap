package org.glitchtrap.security;

import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;

public class DiscordAuthenticationToken extends AbstractAuthenticationToken {

    private final String discordUserId;
    private final String discordAccessToken;

    public DiscordAuthenticationToken(String discordUserId, String discordAccessToken) {
        super(AuthorityUtils.NO_AUTHORITIES);
        this.discordUserId = discordUserId;
        this.discordAccessToken = discordAccessToken;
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

    public String getDiscordAccessToken() {
        return discordAccessToken;
    }
}
