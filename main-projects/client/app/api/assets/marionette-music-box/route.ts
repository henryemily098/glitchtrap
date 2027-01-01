import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";

export async function GET() {
    const filePath = path.join(process.cwd(), "assets", "minigames", "marionette-music-box.mp3");
    try {
        const buffer = await readFile(filePath);
        return new NextResponse(buffer, {
            status: 200,
            headers: {
                "Content-Type": "audio/mpeg",
                "Cache-Control": "public, max-age=86400",
                "Content-Length": String(buffer.byteLength)
            }
        });
    } catch {
        return new NextResponse("Audio file not found in assets/minigames/marionette-music-box.mp3", {
            status: 404
        });
    }
}
