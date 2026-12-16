import {
    cookies
} from "next/headers";
import {
    NextRequest,
    NextResponse
} from "next/server";

export async function GET(request: NextRequest) {
    try {
        const cookieStore = await cookies();
        cookieStore.delete("session_token");
        cookieStore.delete("fallback_target");
        return NextResponse.redirect(new URL("/", request.url));
    } catch (error) {
        console.log(error);
        return NextResponse.redirect(new URL("/", request.url));
    }
}