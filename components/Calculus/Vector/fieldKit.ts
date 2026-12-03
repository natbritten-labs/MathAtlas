'use client';

import type { Field2 } from '@/lib/calculus/vectorFields';
import type { Fn2 } from '@/lib/calculus/numeric';
import { INK, type PlotView, diverging, ramp } from '../shared/plot';

/**
 * 2D canvas drawing for plane vector fields, shared by the line-integral,
 * Green’s theorem and flux demos: a grid of arrows coloured by magnitude, a
 * scalar background (divergence, curl, a potential) as a cached image, and
 * advected particles that leave fading trails — the “living flow picture”.
 */

/** A robust scale for |F| over the view: the 90th percentile of the magnitudes on a coarse grid. */
export function typicalSpeed(F: Field2, view: PlotView, n = 24): number {
  const mags: number[] = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = view.xMin + ((i + 0.5) * (view.xMax - view.xMin)) / n;
      const y = view.yMin + ((j + 0.5) * (view.yMax - view.yMin)) / n;
      const m = Math.hypot(F.P(x, y), F.Q(x, y));
      if (Number.isFinite(m)) mags.push(m);
    }
  if (!mags.length) return 1;
  mags.sort((a, b) => a - b);
  return mags[Math.floor(0.9 * (mags.length - 1))] || 1;
}

/**
 * Arrows on a grid, each of the same screen length (`spacing` × 0.8) so the
 * picture shows direction cleanly, coloured by |F| on the shared ramp
 * relative to `scale` (default: the typical speed in view).
 */
export function drawFieldArrows(
  ctx: CanvasRenderingContext2D,
  view: PlotView,
  F: Field2,
  { spacing = 34, alpha = 0.85, scale, width = 1.4, color }: { spacing?: number; alpha?: number; scale?: number; width?: number; color?: string } = {}
) {
  const s = scale ?? typicalSpeed(F, view);
  const cols = Math.max(2, Math.floor(view.width / spacing));
  const rows = Math.max(2, Math.floor(view.height / spacing));
  const dx = view.width / cols;
  const dy = view.height / rows;
  const L = Math.min(dx, dy) * 0.8;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const px = (i + 0.5) * dx;
      const py = (j + 0.5) * dy;
      const x = view.wx(px);
      const y = view.wy(py);
      const p = F.P(x, y);
      const q = F.Q(x, y);
      const m = Math.hypot(p, q);
      if (!Number.isFinite(m) || m < 1e-12) continue;
      // screen direction: y flips
      const ux = p / m;
      const uy = -q / m;
      const [r, g, b] = ramp(0.15 + 0.85 * Math.min(1, m / s));
      ctx.strokeStyle = color ?? `rgba(${r}, ${g}, ${b}, ${alpha})`;
      ctx.fillStyle = ctx.strokeStyle;
      const x0 = px - (ux * L) / 2;
      const y0 = py - (uy * L) / 2;
      const x1 = px + (ux * L) / 2;
      const y1 = py + (uy * L) / 2;
      const h = Math.min(6, L * 0.35);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1 - ux * h * 0.7, y1 - uy * h * 0.7);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 - ux * h - uy * h * 0.45, y1 - uy * h + ux * h * 0.45);
      ctx.lineTo(x1 - ux * h + uy * h * 0.45, y1 - uy * h - ux * h * 0.45);
      ctx.closePath();
      ctx.fill();
    }
}

/**
 * A scalar function over the view as a small image (one texel per `cell`
 * pixels), coloured on the diverging ramp (signed) or the height ramp.
 * Returns the image and the scale used; draw it with `drawScalarImage`.
 * Values are scaled by the 95th percentile of |g| so a singularity does not
 * wash everything else out.
 */
export function scalarImage(
  g: Fn2,
  view: PlotView,
  { cell = 4, signed = true, alpha = 0.55 }: { cell?: number; signed?: boolean; alpha?: number } = {}
): { image: HTMLCanvasElement; scale: number; min: number; max: number } | null {
  if (typeof document === 'undefined') return null;
  const w = Math.max(2, Math.ceil(view.width / cell));
  const h = Math.max(2, Math.ceil(view.height / cell));
  const vals = new Float64Array(w * h);
  const abs: number[] = [];
  let min = Infinity;
  let max = -Infinity;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const v = g(view.wx(((i + 0.5) * view.width) / w), view.wy(((j + 0.5) * view.height) / h));
      vals[j * w + i] = v;
      if (Number.isFinite(v)) {
        abs.push(Math.abs(v));
        min = Math.min(min, v);
        max = Math.max(max, v);
      }
    }
  abs.sort((a, b) => a - b);
  const scale = signed ? abs[Math.floor(0.95 * (abs.length - 1))] || 1 : 1;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  if (!c) return null;
  const img = c.createImageData(w, h);
  for (let k = 0; k < w * h; k++) {
    const v = vals[k];
    let rgb: [number, number, number];
    if (!Number.isFinite(v)) rgb = [10, 10, 26];
    else if (signed) rgb = Math.abs(v) < 1e-9 * Math.max(1, scale) ? [15, 15, 36] : diverging(v / scale);
    else rgb = ramp(max > min ? (v - min) / (max - min) : 0.5);
    img.data[4 * k] = rgb[0];
    img.data[4 * k + 1] = rgb[1];
    img.data[4 * k + 2] = rgb[2];
    img.data[4 * k + 3] = Math.round(255 * alpha);
  }
  c.putImageData(img, 0, 0);
  return { image: canvas, scale, min, max };
}

export function drawScalarImage(ctx: CanvasRenderingContext2D, view: PlotView, image: HTMLCanvasElement) {
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(image, 0, 0, view.width, view.height);
}

/** A polyline in world coordinates. */
export function strokePolyline(
  ctx: CanvasRenderingContext2D,
  view: PlotView,
  pts: readonly (readonly [number, number])[],
  { color = INK.white, width = 1.6, dash }: { color?: string; width?: number; dash?: number[] } = {}
) {
  if (pts.length < 2) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.setLineDash(dash ?? []);
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(view.sx(x), view.sy(y)) : ctx.moveTo(view.sx(x), view.sy(y))));
  ctx.stroke();
  ctx.setLineDash([]);
}

/** Small arrowheads along a polyline every `every` points, showing its direction. */
export function polylineChevrons(
  ctx: CanvasRenderingContext2D,
  view: PlotView,
  pts: readonly (readonly [number, number])[],
  { color = INK.white, every = 60, size = 6 }: { color?: string; every?: number; size?: number } = {}
) {
  ctx.fillStyle = color;
  for (let i = Math.floor(every / 2); i < pts.length - 1; i += every) {
    const ax = view.sx(pts[i][0]);
    const ay = view.sy(pts[i][1]);
    const bx = view.sx(pts[i + 1][0]);
    const by = view.sy(pts[i + 1][1]);
    const l = Math.hypot(bx - ax, by - ay);
    if (l < 1e-6) continue;
    const ux = (bx - ax) / l;
    const uy = (by - ay) / l;
    ctx.beginPath();
    ctx.moveTo(ax + ux * size, ay + uy * size);
    ctx.lineTo(ax - ux * size - uy * size * 0.6, ay - uy * size + ux * size * 0.6);
    ctx.lineTo(ax - ux * size + uy * size * 0.6, ay - uy * size - ux * size * 0.6);
    ctx.closePath();
    ctx.fill();
  }
}

/**
 * Particles carried by a field, drawn as glowing trails. Positions live in
 * typed arrays and are advanced with a midpoint (RK2) step; each particle
 * respawns at a random spot when it leaves the view, stalls, or grows old.
 * Trails are painted on an offscreen layer that fades a little each frame.
 */
export class FlowParticles {
  x: Float32Array;
  y: Float32Array;
  age: Float32Array;
  life: Float32Array;
  private layer: HTMLCanvasElement | null = null;
  private lctx: CanvasRenderingContext2D | null = null;
  private dpr = 1;
  private rand: () => number;

  private respawn: boolean;

  /**
   * With `respawn: false` the particles are a dye: they start dead, `burst`
   * releases them as a blob, and each stays dead once it expires.
   */
  constructor(
    public count: number,
    { rand = Math.random, respawn = true }: { rand?: () => number; respawn?: boolean } = {}
  ) {
    this.x = new Float32Array(count);
    this.y = new Float32Array(count);
    this.age = new Float32Array(count);
    this.life = new Float32Array(count);
    this.rand = rand;
    this.respawn = respawn;
    this.life.fill(respawn ? -1 : -2); // −1: spawn on the next step; −2: dead
  }

  /** Release the particles as a blob of radius r about (x, y), living `life` seconds. */
  burst(x: number, y: number, r: number, life = 9) {
    for (let i = 0; i < this.count; i++) {
      const a = 2 * Math.PI * this.rand();
      const d = r * Math.sqrt(this.rand());
      this.x[i] = x + d * Math.cos(a);
      this.y[i] = y + d * Math.sin(a);
      this.age[i] = 0;
      this.life[i] = life * (0.7 + 0.3 * this.rand());
    }
  }

  private spawn(i: number, view: PlotView) {
    if (!this.respawn) {
      this.life[i] = -2;
      return;
    }
    this.x[i] = view.xMin + this.rand() * (view.xMax - view.xMin);
    this.y[i] = view.yMin + this.rand() * (view.yMax - view.yMin);
    this.age[i] = 0;
    this.life[i] = 1.5 + this.rand() * 3.5;
  }

  /** Clear the trails (on a change of field or view). */
  reset() {
    this.life.fill(this.respawn ? -1 : -2);
    if (this.lctx && this.layer) {
      this.lctx.setTransform(1, 0, 0, 1, 0, 0);
      this.lctx.clearRect(0, 0, this.layer.width, this.layer.height);
    }
  }

  private ensureLayer(view: PlotView) {
    if (typeof document === 'undefined') return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.round(view.width * dpr);
    const H = Math.round(view.height * dpr);
    if (!this.layer) this.layer = document.createElement('canvas');
    if (this.layer.width !== W || this.layer.height !== H || this.dpr !== dpr) {
      this.layer.width = W;
      this.layer.height = H;
      this.dpr = dpr;
      this.lctx = this.layer.getContext('2d');
    }
    return this.lctx;
  }

  /**
   * Advance by dt seconds of animation. `speed` converts field units to
   * world units per second; each step is capped at `maxStep` of the view
   * width so singular fields do not fling particles across the screen.
   * Trails are coloured by |F| relative to `scale` (a typical |F|), or by
   * `colour(t)` with t in [0, 1].
   */
  step(
    F: Field2,
    view: PlotView,
    dt: number,
    speed: number,
    { fade = 0.06, maxStep = 0.03, scale = 1, colour, lineWidth = 1.3 }: {
      fade?: number; maxStep?: number; scale?: number; colour?: (t: number) => string; lineWidth?: number;
    } = {}
  ) {
    const c = this.ensureLayer(view);
    if (!c || !this.layer) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = `rgba(0, 0, 0, ${fade})`;
    c.fillRect(0, 0, this.layer.width, this.layer.height);
    c.globalCompositeOperation = 'lighter';
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.lineWidth = lineWidth;
    c.lineCap = 'round';
    const cap = maxStep * (view.xMax - view.xMin);
    const h = dt * speed;
    // bucket the segments by colour to keep state changes few
    const buckets = 6;
    const paths: Path2D[] = Array.from({ length: buckets }, () => new Path2D());
    for (let i = 0; i < this.count; i++) {
      if (this.life[i] === -2) continue;
      if (this.life[i] < 0 || this.age[i] > this.life[i]) {
        this.spawn(i, view);
        continue;
      }
      const x = this.x[i];
      const y = this.y[i];
      const p1 = F.P(x, y);
      const q1 = F.Q(x, y);
      const mx = x + (h / 2) * p1;
      const my = y + (h / 2) * q1;
      let dx = h * F.P(mx, my);
      let dy = h * F.Q(mx, my);
      const d = Math.hypot(dx, dy);
      if (!Number.isFinite(d) || d < 1e-9 * cap) {
        this.life[i] = -1;
        continue;
      }
      if (d > cap) {
        dx *= cap / d;
        dy *= cap / d;
      }
      const nx = x + dx;
      const ny = y + dy;
      this.age[i] += dt;
      if (nx < view.xMin || nx > view.xMax || ny < view.yMin || ny > view.yMax) {
        this.life[i] = -1;
        continue;
      }
      const b = Math.round(Math.min(1, Math.hypot(p1, q1) / scale) * (buckets - 1));
      paths[b].moveTo(view.sx(x), view.sy(y));
      paths[b].lineTo(view.sx(nx), view.sy(ny));
      this.x[i] = nx;
      this.y[i] = ny;
    }
    for (let b = 0; b < buckets; b++) {
      if (colour) c.strokeStyle = colour(b / (buckets - 1));
      else {
        const [r, g, bl] = ramp(0.3 + (0.7 * b) / (buckets - 1));
        c.strokeStyle = `rgba(${r}, ${g}, ${bl}, 0.55)`;
      }
      c.stroke(paths[b]);
    }
    c.globalCompositeOperation = 'source-over';
  }

  /** Composite the trails onto the main canvas. */
  draw(ctx: CanvasRenderingContext2D, view: PlotView) {
    if (!this.layer) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(this.layer, 0, 0, view.width, view.height);
    ctx.restore();
  }
}

/** The index of the handle within `radius` pixels of (px, py), nearest first, or −1. */
export function pickHandle(view: PlotView, handles: readonly (readonly [number, number])[], px: number, py: number, radius = 16): number {
  let best = -1;
  let bestD = radius;
  handles.forEach(([x, y], i) => {
    const d = Math.hypot(view.sx(x) - px, view.sy(y) - py);
    if (d <= bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

/** A draggable handle: a ring with a dark halo and an optional label. */
export function drawHandle(
  ctx: CanvasRenderingContext2D,
  view: PlotView,
  x: number,
  y: number,
  { color = INK.white, label, r = 6, filled = false }: { color?: string; label?: string; r?: number; filled?: boolean } = {}
) {
  const px = view.sx(x);
  const py = view.sy(y);
  ctx.beginPath();
  ctx.arc(px, py, r + 2, 0, 2 * Math.PI);
  ctx.fillStyle = 'rgba(10, 10, 26, 0.75)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px, py, r, 0, 2 * Math.PI);
  ctx.lineWidth = 2;
  ctx.strokeStyle = color;
  ctx.stroke();
  if (filled) {
    ctx.fillStyle = color;
    ctx.fill();
  }
  if (label) {
    ctx.font = 'bold 12px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(10, 10, 26, 0.85)';
    ctx.strokeText(label, px + r + 3, py - r);
    ctx.fillStyle = color;
    ctx.fillText(label, px + r + 3, py - r);
  }
}

/**
 * An offscreen layer at device resolution for the parts of a picture that
 * change rarely (background, arrows, axes). `get` rebuilds it with `paint`
 * only when `key` changes; draw it with ctx.drawImage(layer, 0, 0, w, h).
 */
export function cachedLayer() {
  let canvas: HTMLCanvasElement | null = null;
  let lastKey = '';
  return {
    get(key: string, width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement | null {
      if (typeof document === 'undefined') return null;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const full = `${key}|${width}x${height}@${dpr}`;
      if (canvas && full === lastKey) return canvas;
      canvas = canvas ?? document.createElement('canvas');
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const c = canvas.getContext('2d');
      if (!c) return null;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint(c);
      lastKey = full;
      return canvas;
    },
  };
}
