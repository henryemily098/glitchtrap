import { WorldRect } from "../assets";

/**
 * Platforms sekarang merepresentasikan SATU gambar panjang utuh
 * (PLATFORM_WORLD_WIDTH px), di-crop langsung per posisi kamera —
 * PERSIS seperti cara Background.ts bekerja. Bedanya cuma soal:
 * - Collision box (WorldRect) dikelola di sini, terpisah dari gambar.
 * - Kecepatan scroll 1:1 dengan kamera/player (TIDAK diperlambat
 *   seperti background/parallax).
 *
 * Kalau platform mau dianimasikan (misal rumput bergoyang), cukup kasih
 * beberapa varian gambar full-width lewat frameUrls; nanti di-cycle
 * otomatis pakai animIndex — sama seperti background.
 */
export class Platforms {
  private frameImages: HTMLImageElement[] = [];
  private worldWidth: number;
  private nativeHeight: number;
  private colliders: WorldRect[];

  constructor(
    frameUrls: string[],
    worldWidth: number,
    nativeHeight: number,
    colliders: WorldRect[]
  ) {
    this.worldWidth = worldWidth;
    this.nativeHeight = nativeHeight;
    this.colliders = colliders;

    frameUrls.forEach((url) => {
      const img = new Image();
      img.src = url;
      this.frameImages.push(img);
    });
  }

  /**
   * @param scrollX posisi kamera dalam world space, 1:1 dengan pergerakan
   *                player (bukan diperlambat seperti background/parallax).
   */
  public draw(
    ctx: CanvasRenderingContext2D,
    canvasWidth: number,
    canvasHeight: number,
    scrollX: number,
    animIndex: number
  ): void {
    if (this.frameImages.length === 0) return;

    const safeAnim = Math.abs(animIndex) % this.frameImages.length;
    const activeImage = this.frameImages[safeAnim];

    if (!activeImage || !activeImage.complete || activeImage.naturalWidth === 0) {
      return;
    }

    const maxScroll = Math.max(0, this.worldWidth - canvasWidth);
    const sx = Math.min(Math.max(0, scrollX), maxScroll);
    // Jaga-jaga kalau lebar asli gambar sedikit meleset dari worldWidth yang di-declare.
    const availableWidth = Math.max(0, activeImage.naturalWidth - sx);
    const sw = Math.min(canvasWidth, availableWidth);

    if (sw > 0) {
      ctx.drawImage(
        activeImage,
        sx, 0, sw, this.nativeHeight,
        0, 0, sw, canvasHeight
      );
    }
  }

  public getColliders(): WorldRect[] {
    return this.colliders;
  }

  public getWorldWidth(): number {
    return this.worldWidth;
  }
}
