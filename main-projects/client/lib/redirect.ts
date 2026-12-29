import { NextRequest, NextResponse } from "next/server";

/** Host dan protokol yang dipakai BROWSER (bukan alamat internal container). */
export function browserOrigin(request: NextRequest) {
    const internal = new URL(request.url);
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? internal.host;
    const protocol = request.headers.get("x-forwarded-proto") ?? internal.protocol.replace(":", "");
    return { host, protocol };
}

/**
 * Untuk flag `secure` pada cookie. Cookie Secure yang dikirim lewat http dibuang
 * browser (kecuali sebagian browser di localhost), sehingga login berputar terus.
 */
export function isHttps(request: NextRequest) {
    const { host, protocol } = browserOrigin(request);
    if (protocol === "https") return true;
    // Cadangan kalau reverse proxy HTTPS tidak mengirim x-forwarded-proto.
    const publicDomain = process.env.NEXT_PUBLIC_DOMAIN;
    return !!publicDomain?.startsWith("https://") && new URL(publicDomain).host === host;
}

/**
 * Redirect ke path di dashboard ini memakai alamat yang dipakai browser.
 * Di dalam Docker, request.url berisi alamat internal (http://0.0.0.0:3000).
 */
export function redirectTo(path: string, request: NextRequest) {
    const { host, protocol } = browserOrigin(request);
    return NextResponse.redirect(new URL(path, `${protocol}://${host}`));
}
