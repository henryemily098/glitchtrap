# Glitchtrap

A full-stack Discord bot with a real-time web dashboard, public live player, Lavalink music streaming, and AI-powered moderation.

## Features

- **Real-Time Music Player & Public View**
  - Search and queue tracks directly from Discord or the web dashboard (`/dashboard/[id]/music`)
  - Live WebSocket sync powered by Redis pub/sub — including a read-only public player page (`/player/[id]`)
  - Drag-and-drop queue management, loop modes (`off`, `queue`, `track`), and dual voice/text channel picker
- **Audio Filters & EQ**
  - Built-in presets via `/filter` and the dashboard: `normal`, `bassboost`, `nightcore`, `vaporwave`, `8d`, `karaoke`, `pop`, `rock`, `electronic`, `soft`
  - Media clock compensation keeps progress bars and synced lyrics accurate even under `timescale` filters (`nightcore` / `vaporwave`)
- **Synced Lyrics**
  - Spotify-style auto-scrolling synced lyrics powered by LRCLIB with smart multi-segment title parsing and candidate scoring
- **AI Moderation & Early Warning**
  - Optional Gemini-powered moderation monitoring with alert logs, configurable thresholds, escalation tracking, and quick Discord action buttons
- **Community Utilities**
  - Welcome & Goodbye configuration, moderation & leveling tools, and bilingual UI/command support (English & Indonesian)

## Architecture

| Component | Stack |
| --- | --- |
| `main-projects/discord` | Node.js, Discord.js, `lavalink-client`, Redis |
| `main-projects/server` | Java, Spring Boot, PostgreSQL (Flyway), Redis, WebSocket |
| `main-projects/client` | Next.js, TypeScript, Tailwind CSS |
| `lavalink` / `yt-cipher` | Audio streaming node & YouTube cipher service |
| `audio-container` / `data-container` / `master-container` / `proxy-gateway` | Containerized deployment & reverse proxy setup |

## License

Private / All rights reserved.
