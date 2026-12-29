import { NextRequest, NextResponse } from "next/server";
import { browserOrigin, isHttps } from "@/lib/redirect";

export const STATE_COOKIE = "oauth_state";

/** Redirect ke Discord dengan parameter `state` (mencegah login CSRF). */
export function redirectToDiscord(authorizeUrl: string, fallbackTarget: string, request: NextRequest) {
    const url = new URL(authorizeUrl);

    // Discord mengembalikan browser ke redirect_uri, dan cookie `state` hanya
    // terbaca di host yang sama. Jadi login harus dimulai dari host itu juga
    // (mis. dibuka lewat 127.0.0.1 padahal redirect_uri memakai localhost).
    const redirectUri = url.searchParams.get("redirect_uri");
    if (redirectUri && !request.nextUrl.searchParams.has("canonical")) {
        const target = new URL(redirectUri);
        if (target.host !== browserOrigin(request).host) {
            return NextResponse.redirect(`${target.origin}${request.nextUrl.pathname}?canonical=1`);
        }
    }

    const state = crypto.randomUUID();
    url.searchParams.set("state", state);

    const options = { httpOnly: true, secure: isHttps(request), path: "/", maxAge: 60 * 10, sameSite: "lax" } as const;
    const response = NextResponse.redirect(url);
    response.cookies.set(STATE_COOKIE, state, options);
    response.cookies.set("fallback_target", fallbackTarget, options);
    return response;
}
