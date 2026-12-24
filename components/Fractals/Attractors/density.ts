import type { PlaneMap } from '@/lib/fractals/attractors';
import { blankImage } from '../shared/image';

export interface Frame {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/** The box a settled orbit stays in, with a margin, or null if it runs away. */
export function boundsOf(map: PlaneMap, params: Record<string, number>, steps = 4000): Frame | null {
  let [x, y] = [0.1, 0.1];
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let k = -500; k < steps; k++) {
    [x, y] = map.iterate(x, y, params);
    if (!(Math.abs(x) + Math.abs(y) < 1e4)) return null;
    if (k >= 0) [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
  }
  const m = 0.05 * Math.max(x1 - x0, y1 - y0, 1e-6);
  return { x0: x0 - m, x1: x1 + m, y0: y0 - m, y1: y1 + m };
}

/** How often each cell of a width × height grid over the frame is visited. The frame keeps its shape. */
export class Density {
  readonly counts: Uint32Array;
  most = 0;
  done = 0;
  private x = 0.1;
  private y = 0.1;
  private readonly unit: number;
  private readonly left: number;
  private readonly top: number;

  constructor(private map: PlaneMap, private params: Record<string, number>, frame: Frame, readonly width: number, readonly height: number) {
    this.counts = new Uint32Array(width * height);
    this.unit = Math.min(width / (frame.x1 - frame.x0), height / (frame.y1 - frame.y0));
    this.left = (frame.x0 + frame.x1) / 2 - width / 2 / this.unit;
    this.top = (frame.y0 + frame.y1) / 2 + height / 2 / this.unit;
    for (let k = 0; k < 500; k++) [this.x, this.y] = map.iterate(this.x, this.y, params);
  }

  run(steps: number) {
    for (let k = 0; k < steps; k++) {
      [this.x, this.y] = this.map.iterate(this.x, this.y, this.params);
      const i = Math.floor((this.x - this.left) * this.unit);
      const j = Math.floor((this.top - this.y) * this.unit);
      if (i < 0 || j < 0 || i >= this.width || j >= this.height) continue;
      const n = ++this.counts[j * this.width + i];
      if (n > this.most) this.most = n;
    }
    this.done += steps;
  }

  /** Dark teal to white on a logarithmic scale. */
  picture(): HTMLCanvasElement | null {
    const canvas = document.createElement('canvas');
    canvas.width = this.width;
    canvas.height = this.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const img = blankImage(this.width, this.height);
    if (!img) return null;
    const top = Math.log1p(this.most) || 1;
    for (let k = 0; k < this.counts.length; k++) {
      const n = this.counts[k];
      if (!n) continue;
      const t = Math.log1p(n) / top;
      const s = 0.3 + 0.7 * Math.min(1, t * 1.4);
      const white = Math.max(0, (t - 0.65) / 0.35);
      img.data[4 * k] = 255 * (0.176 * s + (1 - 0.176 * s) * white);
      img.data[4 * k + 1] = 255 * (0.83 * s + (1 - 0.83 * s) * white);
      img.data[4 * k + 2] = 255 * (0.75 * s + (1 - 0.75 * s) * white);
      img.data[4 * k + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return canvas;
  }
}
