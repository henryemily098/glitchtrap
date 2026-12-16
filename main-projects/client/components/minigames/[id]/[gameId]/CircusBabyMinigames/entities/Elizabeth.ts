export interface ElizabethSpawn {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Elizabeth Afton -- khusus dipakai di cutscene eskrim. BUKAN NPC (NPC dipakai
 * buat anak-anak penerima kue), ini karakter terpisah dengan sprite animated
 * sendiri (jalan mendekat ke Circus Baby).
 *
 * Juga menyimpan mekanisme "dimakan": ketika ketarik masuk ke Circus Baby,
 * `shrinkHeight()` dipanggil berkali-kali (dari CutsceneManager di
 * Minigames.tsx) buat progresif menghilangkan bagian bawah sprite-nya,
 * biar keliatan seperti ketarik/lenyap masuk, bukan cuma berhenti diam di
 * tempat berdirinya Circus Baby.
 */
export class Elizabeth {
  public x: number;
  public y: number;
  public width: number;
  public height: number;

  /** Tinggi asli (sebelum mulai "dimakan"), dipakai buat hitung rasio crop sprite. */
  private readonly baseHeight: number;

  private visible = true;

  private frames: HTMLImageElement[] = [];
  private currentFrame = 0;
  private lastFrameTime = 0;
  private readonly frameDelayMs: number;

  constructor(spawn: ElizabethSpawn, spriteUrls: string[], frameDelayMs: number) {
    this.x = spawn.x;
    this.y = spawn.y;
    this.width = spawn.width;
    this.height = spawn.height;
    this.baseHeight = spawn.height;
    this.frameDelayMs = frameDelayMs;

    spriteUrls.forEach((url) => {
      const img = new Image();
      img.src = url;
      this.frames.push(img);
    });
    this.lastFrameTime = performance.now();
  }

  public hide(): void {
    this.visible = false;
  }

  public show(): void {
    this.visible = true;
  }

  public isVisible(): boolean {
    return this.visible && this.height > 0;
  }

  /**
   * Jalan pelan-pelan ke arah targetX (world space), dipanggil tiap tick
   * update selama tahap "Elizabeth mendekat".
   * @returns true kalau sudah nyampe (dalam toleransi 1 langkah speed).
   */
  public walkTowards(targetX: number, speed: number): boolean {
    const dx = targetX - this.x;
    if (Math.abs(dx) <= speed) {
      this.x = targetX;
      return true;
    }
    this.x += dx > 0 ? speed : -speed;
    return false;
  }

  /** Update animasi jalan (dipanggil terus selama Elizabeth masih kelihatan & belum "dimakan"). */
  public updateWalkAnimation(): void {
    const now = performance.now();
    if (this.frames.length > 1 && now - this.lastFrameTime >= this.frameDelayMs) {
      this.currentFrame = (this.currentFrame + 1) % this.frames.length;
      this.lastFrameTime = now;
    }
  }

  /**
   * Dipanggil selama proses "ketarik masuk / dimakan". Mengurangi tinggi
   * sprite sebanyak `amountPx` (dihilangkan dari BAGIAN BAWAH, seakan-akan
   * dia tenggelam/ketarik masuk ke Circus Baby). Tidak akan pernah negatif.
   */
  public shrinkHeight(amountPx: number): void {
    this.height = Math.max(0, this.height - amountPx);
  }

  /** Pindahkan posisi X langsung (dipakai buat "menempel" ke posisi Circus Baby saat ketarik masuk). */
  public setX(x: number): void {
    this.x = x;
  }

  public draw(ctx: CanvasRenderingContext2D): void {
    if (!this.isVisible()) return;
    const img = this.frames[this.currentFrame] || this.frames[0];

    if (img && img.complete && img.naturalWidth !== 0) {
      // Crop dari bawah gambar sesuai rasio height sekarang vs baseHeight,
      // supaya bagian yang "dimakan" beneran hilang dari layar (bukan cuma
      // di-stretch/squish).
      const visibleRatio = this.baseHeight > 0 ? this.height / this.baseHeight : 0;
      const sHeight = img.naturalHeight * visibleRatio;
      if (sHeight <= 0) return;

      ctx.drawImage(
        img,
        0, 0, img.naturalWidth, sHeight,
        this.x, this.y, this.width, this.height
      );
    } else {
      // Fallback placeholder kalau sprite belum ke-load.
      ctx.fillStyle = "#f8bbd0";
      ctx.fillRect(this.x, this.y, this.width, this.height);
    }
  }
}
