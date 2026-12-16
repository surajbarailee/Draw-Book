/**
 * M1 only: ink drawn straight at the screen position, to check that pen input arrives.
 * Replaced by page mapping (M2) and the two-layer renderer with smoothing (M4).
 */

const INK = '#111';
const MIN_WIDTH = 0.6;
const MAX_WIDTH = 5;

export type InkPoint = { x: number; y: number; pressure: number };

export class RawInk {
  readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private last: InkPoint | null = null;

  constructor(parent: HTMLElement) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'ink';
    parent.append(this.canvas);
    const ctx = this.canvas.getContext('2d', { desynchronized: true });
    if (!ctx) throw new Error('Canvas 2D is not available');
    this.ctx = ctx;
    this.resize();
  }

  /** Match the backing store to the CSS size × devicePixelRatio. Clears the canvas. */
  resize(): void {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(window.innerWidth * dpr);
    this.canvas.height = Math.round(window.innerHeight * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    this.ctx.strokeStyle = INK;
    this.ctx.fillStyle = INK;
    this.last = null;
  }

  begin(p: InkPoint): void {
    this.last = p;
    this.ctx.beginPath();
    this.ctx.arc(p.x, p.y, width(p.pressure) / 2, 0, Math.PI * 2);
    this.ctx.fill();
  }

  extend(p: InkPoint): void {
    const from = this.last;
    if (!from) return;
    this.ctx.lineWidth = width((from.pressure + p.pressure) / 2);
    this.ctx.beginPath();
    this.ctx.moveTo(from.x, from.y);
    this.ctx.lineTo(p.x, p.y);
    this.ctx.stroke();
    this.last = p;
  }

  end(): void {
    this.last = null;
  }

  get drawing(): boolean {
    return this.last !== null;
  }
}

function width(pressure: number): number {
  return MIN_WIDTH + pressure * (MAX_WIDTH - MIN_WIDTH);
}
