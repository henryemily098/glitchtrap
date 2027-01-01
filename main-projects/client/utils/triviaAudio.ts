/**
 * Audio helpers for FNaF Trivia:
 * 1) MarionetteMusicBox: loops the external MP3 stored at
 *    `client/assets/minigames/marionette-music-box.mp3` (served via /api/assets/marionette-music-box).
 * 2) playCelebrationFanfare: cheerful chime fanfare played when finishing with >= 50% correct.
 */

const MUSIC_BOX_URL = "/api/assets/marionette-music-box";

export class MarionetteMusicBox {
    private audio: HTMLAudioElement | null = null;
    private running = false;
    private muted = false;

    private ensureAudio(): HTMLAudioElement | null {
        if (typeof window === "undefined") return null;
        if (!this.audio) {
            const el = new Audio(MUSIC_BOX_URL);
            el.loop = true;
            el.volume = 0.35;
            el.preload = "auto";
            el.muted = this.muted;
            this.audio = el;
        }
        return this.audio;
    }

    public start() {
        this.running = true;
        const el = this.ensureAudio();
        if (!el || this.muted) return;
        el.play().catch(() => {
            // Silently ignore autoplay or missing-file errors until user interacts / file is added
        });
    }

    public stop() {
        this.running = false;
        if (!this.audio) return;
        this.audio.pause();
        this.audio.currentTime = 0;
    }

    public setMuted(muted: boolean) {
        this.muted = muted;
        if (!this.audio) return;
        this.audio.muted = muted;
        if (muted) {
            this.audio.pause();
        } else if (this.running) {
            this.audio.play().catch(() => {});
        }
    }

    public dispose() {
        this.stop();
        if (this.audio) {
            this.audio.src = "";
            this.audio = null;
        }
    }
}

export function playCelebrationFanfare() {
    if (typeof window === "undefined") return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const notes = [
        { freq: 523.25, t: 0.0, d: 0.25 }, // C5
        { freq: 659.25, t: 0.11, d: 0.25 }, // E5
        { freq: 783.99, t: 0.22, d: 0.3 }, // G5
        { freq: 1046.5, t: 0.34, d: 0.65 }, // C6
        { freq: 987.77, t: 0.56, d: 0.25 }, // B5
        { freq: 1046.5, t: 0.72, d: 0.9 }   // C6
    ];

    notes.forEach(({ freq, t, d }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + t);
        gain.gain.setValueAtTime(0.0001, ctx.currentTime + t);
        gain.gain.exponentialRampToValueAtTime(0.11, ctx.currentTime + t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + d);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + t);
        osc.stop(ctx.currentTime + t + d + 0.05);
    });

    setTimeout(() => ctx.close().catch(() => {}), 2200);
}
