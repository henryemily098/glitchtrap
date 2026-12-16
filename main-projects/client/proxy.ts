import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest) {
    const token = request.cookies.get("session_token")?.value;
    if (!token) return NextResponse.redirect(new URL("/auth", request.url));
    return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/minigames/:path*",
    "/admin/:path*"
  ],
};