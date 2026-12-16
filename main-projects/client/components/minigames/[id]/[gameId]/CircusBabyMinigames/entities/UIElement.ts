/**
 * Semua elemen UI di sini digambar dalam SCREEN SPACE (nempel di kamera),
 * BUKAN world space -- artinya jangan di-draw di dalam blok
 * ctx.translate(-cameraX, 0) yang dipakai buat player/NPC/dsb. Panggil
 * draw()-nya di luar blok itu, sama seperti teks SCORE / timer yang sudah
 * ada di Minigames.tsx.
 */

export interface UIImageSpriteSet {
  frames: string[];
  frameDelay?: number; // default 250ms, abaikan kalau cuma 1 frame (statis)
}

/**
 * Elemen UI berupa gambar PNG, bisa 1 frame (statis) atau banyak frame (animated).
 */
export class UIImageElement {
  public x: number;
  public y: number;
  public width: number;
  public height: number;
  public visible = true;

  private frames: HTMLImageElement[] = [];
  private currentFrame = 0;
  private lastFrameTime = 0;
  private readonly frameDelay: number;

  constructor(x: number, y: number, width: number, height: number, spriteSet: UIImageSpriteSet) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.frameDelay = spriteSet.frameDelay ?? 250;

    spriteSet.frames.forEach((url) => {
      const img = new Image();
      img.src = url;
      this.frames.push(img);
    });
    this.lastFrameTime = performance.now();
  }

  public update(): void {
    if (!this.visible || this.frames.length <= 1) return;
    const now = performance.now();
    if (now - this.lastFrameTime >= this.frameDelay) {
      this.currentFrame = (this.currentFrame + 1) % this.frames.length;
      this.lastFrameTime = now;
    }
  }

  /** Ganti seluruh set frame (misalnya buat swap icon kue sesuai tipe yang sedang dipegang). */
  public setFrames(urls: string[]): void {
    this.frames = urls.map((url) => {
      const img = new Image();
      img.src = url;
      return img;
    });
    this.currentFrame = 0;
    this.lastFrameTime = performance.now();
  }

  public draw(ctx: CanvasRenderingContext2D): void {
    if (!this.visible) return;
    const img = this.frames[this.currentFrame] || this.frames[0];
    if (img && img.complete && img.naturalWidth !== 0) {
      ctx.drawImage(img, this.x, this.y, this.width, this.height);
    }
  }
}

export interface UITextStyle {
  font?: string; // contoh: "bold 18px monospace"
  color?: string;
  align?: CanvasTextAlign;
}

/**
 * Elemen UI berupa teks, nempel di kamera. `getText()` dipanggil tiap frame
 * supaya bisa dinamis (misal jumlah kue tersisa, waktu, dsb) tanpa harus
 * bikin instance baru terus.
 */
export class UITextElement {
  public x: number;
  public y: number;
  public visible = true;
  private getText: () => string;
  private style: Required<UITextStyle>;

  constructor(x: number, y: number, getText: () => string, style: UITextStyle = {}) {
    this.x = x;
    this.y = y;
    this.getText = getText;
    this.style = {
      font: style.font ?? "bold 18px monospace",
      color: style.color ?? "#ffffff",
      align: style.align ?? "left",
    };
  }

  public draw(ctx: CanvasRenderingContext2D): void {
    if (!this.visible) return;
    ctx.save();
    ctx.font = this.style.font;
    ctx.fillStyle = this.style.color;
    ctx.textAlign = this.style.align;
    ctx.fillText(this.getText(), this.x, this.y);
    ctx.restore();
  }
}

/**
 * Wadah simpel buat kelola semua elemen UI sekaligus (update + draw semuanya).
 */
export class UIManager {
  private images: UIImageElement[] = [];
  private texts: UITextElement[] = [];

  public addImage(el: UIImageElement): UIImageElement {
    this.images.push(el);
    return el;
  }

  public addText(el: UITextElement): UITextElement {
    this.texts.push(el);
    return el;
  }

  public update(): void {
    this.images.forEach((el) => el.update());
  }

  /** Panggil di LUAR ctx.translate(-cameraX, 0), sama seperti UI score/timer bawaan. */
  public draw(ctx: CanvasRenderingContext2D): void {
    this.images.forEach((el) => el.draw(ctx));
    this.texts.forEach((el) => el.draw(ctx));
  }
}
