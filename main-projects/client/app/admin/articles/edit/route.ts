import { NextResponse } from "next/server";

const BASE_URL = process.env.NEXT_PUBLIC_DOMAIN || "http://localhost:3000";

export async function GET() {
    return NextResponse.redirect(new URL("/admin/articles", BASE_URL));
}