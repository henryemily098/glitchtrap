import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isUsableSession } from "@/lib/session";

export function proxy(request: NextRequest) {
    const token = request.cookies.get("session_token")?.value;
    if (!isUsableSession(token)) {
        const response = NextResponse.redirect(new URL("/auth", request.url));
        response.cookies.delete("session_token");
        return response;
    }
    return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/minigames/:path*",
    "/admin/:path*"
  ],
};
