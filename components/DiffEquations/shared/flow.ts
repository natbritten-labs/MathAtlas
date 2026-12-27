import type { Box, Law2 } from '@/lib/diff-equations/plane';
import { lottery } from '@/lib/diff-equations/solve';
import { INK, line } from './kit';

interface Frame {
  X: (x: number) => number;
  Y: (y: number) => number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}
const TINTS = ['rgba(96, 128, 196, 0.75)', 'rgba(84, 160, 220, 0.85)', 'rgba(120, 214, 240, 0.95)'];
/** The first trails are drawn with fewer, longer steps. */
const [WARM, LONG] = [15, 3];
/**
 * Thousands of specks carried by a law in the plane, each with a fading trail. The trails live on a layer of their own that fades a little with every picture.
 * Fast places are slowed down somewhat, so that slow ones can still be seen to move; directions are exact.
 */
export class Flow {
  private x: Float32Array;
  private y: Float32Array;
  private age: Float32Array;
  private layer: HTMLCanvasElement | null = null;
  private random = lottery(7);
  private key = '';
  private pace = 1;
  /** Long steps still to be drawn before the trails have their full length. */
  private owed = 0;
  /** Clean the layer before the next picture. */
  private stale = true;
  constructor(private n: number, private tints: readonly string[] = TINTS) {
    this.x = new Float32Array(n);
    this.y = new Float32Array(n);
    this.age = new Float32Array(n);
  }
  private born(i: number, box: Box) {
    this.x[i] = box.x0 + this.random() * (box.x1 - box.x0);
    this.y[i] = box.y0 + this.random() * (box.y1 - box.y0);
    this.age[i] = 40 + 160 * this.random();
  }
  /** The law has changed but the window has not, so the specks can go on from where they are. */
  private turned = false;
  private place = '';
  /** Say what is being shown. A new window starts afresh with full trails; a new law in the same window takes over the specks. */
  show(key: string, law: Law2, box: Box) {
    if (key === this.key) return;
    this.key = key;
    const place = `${box.x0},${box.x1},${box.y0},${box.y1}`;
    if (place !== this.place) {
      this.place = place;
      this.stale = true;
      for (let i = 0; i < this.n; i++) this.born(i, box);
    } else this.turned = true;
    const speeds: number[] = [];
    for (let i = 0; i < Math.min(300, this.n); i++) {
      const [f, g] = law(this.x[i], this.y[i]);
      const v = Math.hypot(f / (box.x1 - box.x0), g / (box.y1 - box.y0));
      if (Number.isFinite(v)) speeds.push(v);
    }
    speeds.sort((a, b) => a - b);
    this.pace = 0.0035 / Math.max(1e-9, speeds[Math.floor(speeds.length * 0.5)] ?? 1);
  }
  /** Moves everything by one picture and draws it. `moving` false shows the last trails again. */
  draw(ctx: CanvasRenderingContext2D, c: Frame, law: Law2, box: Box, moving: boolean) {
    if (typeof document === 'undefined') return;
    const k = Math.min(2, window.devicePixelRatio || 1);
    const [w, h] = [Math.round((c.right - c.left) * k), Math.round((c.bottom - c.top) * k)];
    if (w < 2 || h < 2) return;
    if (!this.layer || this.layer.width !== w || this.layer.height !== h) {
      this.layer ??= document.createElement('canvas');
      this.layer.width = w;
      this.layer.height = h;
      this.stale = true;
    }
    const g = this.layer.getContext('2d');
    if (!g) return;
    // A picture that stands still has no time to turn into the new one, so it is drawn afresh.
    if (this.stale || (this.turned && !moving)) {
      g.clearRect(0, 0, w, h);
      this.stale = false;
      this.owed = WARM;
    }
    this.turned = false;
    if (this.owed > 0) {
      // Full trails take a while to draw. A moving picture spreads the work, a still one has to do it now.
      for (let i = moving ? Math.min(3, this.owed) : this.owed; i > 0; i--, this.owed--) this.advance(g, c, k, law, box, LONG);
    } else if (moving) this.advance(g, c, k, law, box);
    ctx.drawImage(this.layer, c.left, c.top, c.right - c.left, c.bottom - c.top);
  }
  private advance(g: CanvasRenderingContext2D, c: Frame, k: number, law: Law2, box: Box, long = 1) {
    const [W, H] = [box.x1 - box.x0, box.y1 - box.y0];
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = `rgba(0, 0, 0, ${1 - 0.945 ** long})`;
    g.fillRect(0, 0, g.canvas.width, g.canvas.height);
    g.globalCompositeOperation = 'source-over';
    g.lineWidth = 1.15 * k;
    const paths = this.tints.map(() => [] as number[]);
    for (let i = 0; i < this.n; i++) {
      const [x, y] = [this.x[i], this.y[i]];
      const [f, q] = law(x, y);
      const v = Math.hypot(f / W, q / H) * this.pace;
      if (!Number.isFinite(v) || (this.age[i] -= long) < 0) {
        this.born(i, box);
        continue;
      }
      const s = (long * this.pace) / (1 + v / 0.007);
      const [mf, mq] = law(x + (s / 2) * f, y + (s / 2) * q);
      const [u, z] = Number.isFinite(mf + mq) ? [x + s * mf, y + s * mq] : [x + s * f, y + s * q];
      const far = Math.hypot((u - x) / W, (z - y) / H);
      if (!(far < 0.05 * long) || u < box.x0 || u > box.x1 || z < box.y0 || z > box.y1) {
        this.born(i, box);
        continue;
      }
      const tint = v < 0.0018 ? 0 : v < 0.005 ? 1 : 2;
      paths[Math.min(tint, paths.length - 1)].push(k * (c.X(x) - c.left), k * (c.Y(y) - c.top), k * (c.X(u) - c.left), k * (c.Y(z) - c.top));
      this.x[i] = u;
      this.y[i] = z;
    }
    paths.forEach((p, t) => {
      g.strokeStyle = this.tints[t];
      g.beginPath();
      for (let i = 0; i < p.length; i += 4) {
        g.moveTo(p[i], p[i + 1]);
        g.lineTo(p[i + 2], p[i + 3]);
      }
      g.stroke();
    });
  }
}
/** A grid of short strokes along a law: the field of directions. */
export function strokes(ctx: CanvasRenderingContext2D, c: Frame & { inside: (f: () => void) => void }, law: Law2, box: Box, gap = 26, colour = INK.field) {
  c.inside(() => {
    for (let px = c.left + gap / 2; px < c.right; px += gap)
      for (let py = c.top + gap / 2; py < c.bottom; py += gap) {
        const x = box.x0 + ((px - c.left) / (c.right - c.left)) * (box.x1 - box.x0);
        const y = box.y1 - ((py - c.top) / (c.bottom - c.top)) * (box.y1 - box.y0);
        const [f, g] = law(x, y);
        const [u, v] = [(f * (c.right - c.left)) / (box.x1 - box.x0), (-g * (c.bottom - c.top)) / (box.y1 - box.y0)];
        const d = Math.hypot(u, v);
        if (!Number.isFinite(d) || d < 1e-12) continue;
        const s = gap * 0.36;
        line(ctx, px - (s * u) / d, py - (s * v) / d, px + (s * u) / d, py + (s * v) / d, colour, 1.2);
      }
  });
}
