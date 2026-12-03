'use client';

/**
 * Drawing the tiling of the upper half-plane by the modular group, in either
 * the half-plane or the Poincaré disc, shared by the Modular Forms demos.
 *
 * A View turns points of the half-plane into canvas pixels and back. Tiles are
 * found by walking outwards from the tile under the middle of the view and
 * keeping those large enough to see; their sides are geodesics (vertical lines
 * and semicircles centred on the real axis), sampled only where they are on
 * screen so that deep zooms stay smooth.
 */
import {
  type Complex,
  type Matrix,
  type Tile,
  IDENTITY,
  enumerateTiles,
  fromDisc,
  matInverse,
  mobius,
  reduceToFundamentalDomain,
  toDisc,
} from '@/lib/langlands/modular';
import { superscript } from '../shared/canvas';

export type Model = 'half-plane' | 'disc';

export interface View {
  model: Model;
  width: number;
  height: number;
  /** Pixels per unit (half-plane) or the disc radius in pixels. */
  scale: number;
  /** The visible window of the half-plane; the whole plane for the disc. */
  xMin: number;
  xMax: number;
  yMax: number;
  /** Canvas position of x + iy; y may be Infinity for the cusp at infinity. */
  toScreen: (x: number, y: number) => [number, number];
  /** The point under a pixel, pulled just inside the half-plane or disc if it is outside. */
  fromScreen: (px: number, py: number) => Complex;
  /** Whether a pixel lies inside the picture of the half-plane. */
  contains: (px: number, py: number) => boolean;
}

const FAR = 1e5;
const clampPx = (v: number) => (v > FAR ? FAR : v < -FAR ? -FAR : v);
/** Room under the real axis for cusp labels. */
const AXIS_GUTTER = 24;
const DISC_MARGIN = 20;

export function makeView(model: Model, width: number, height: number, centre = 0, zoom = 1): View {
  if (model === 'disc') {
    const R = Math.max(10, Math.min(width, height) / 2 - DISC_MARGIN);
    const cx = width / 2;
    const cy = height / 2;
    return {
      model,
      width,
      height,
      scale: R,
      xMin: -Infinity,
      xMax: Infinity,
      yMax: Infinity,
      // the Cayley transform, turned a quarter turn so that the cusp at infinity is at the top
      toScreen: (x, y) => {
        if (y === Infinity) return [cx, cy - R];
        const w = toDisc({ re: x, im: y });
        return [cx - R * w.im, cy - R * w.re];
      },
      fromScreen: (px, py) => {
        let re = -(py - cy) / R;
        let im = -(px - cx) / R;
        const r = Math.hypot(re, im);
        if (r > 0.995) {
          re *= 0.995 / r;
          im *= 0.995 / r;
        }
        return fromDisc({ re, im });
      },
      contains: (px, py) => Math.hypot(px - cx, py - cy) < R,
    };
  }
  const base = height - AXIS_GUTTER;
  const scale = Math.min(width / 3.2, base / 2.1) * zoom;
  const half = width / 2 / scale;
  return {
    model,
    width,
    height,
    scale,
    xMin: centre - half,
    xMax: centre + half,
    yMax: base / scale,
    toScreen: (x, y) => [
      clampPx(width / 2 + (x - centre) * scale),
      y === Infinity ? -FAR : clampPx(base - y * scale),
    ],
    fromScreen: (px, py) => ({
      re: centre + (px - width / 2) / scale,
      im: Math.max(1.5, base - py) / scale,
    }),
    contains: (_px, py) => py < base,
  };
}

/** A point of the closed half-plane: y = 0 is a rational cusp, y = Infinity the cusp at infinity. */
interface HPoint {
  x: number;
  y: number;
}

const RHO_PLUS_ONE: Complex = { re: 0.5, im: Math.sqrt(3) / 2 };
const RHO_POINT: Complex = { re: -0.5, im: Math.sqrt(3) / 2 };

function tileVertices(m: Matrix): [HPoint, HPoint, HPoint] {
  const p = mobius(m, RHO_POINT);
  const q = mobius(m, RHO_PLUS_ONE);
  const cusp: HPoint = m.c === 0 ? { x: m.b / m.d, y: Infinity } : { x: m.a / m.c, y: 0 };
  return [{ x: p.re, y: p.im }, { x: q.re, y: q.im }, cusp];
}

/** Append the screen points of the geodesic from p to q (p included, q included). */
function geodesic(view: View, p: HPoint, q: HPoint, out: number[]): void {
  const push = (x: number, y: number) => {
    const [px, py] = view.toScreen(x, y);
    out.push(px, py);
  };
  const vertical =
    p.y === Infinity || q.y === Infinity || Math.abs(p.x - q.x) < 1e-11 * Math.max(1, Math.abs(p.x));
  if (vertical) {
    const x = p.y === Infinity ? q.x : p.x;
    if (view.model === 'half-plane') {
      push(x, p.y);
      push(x, q.y);
      return;
    }
    // even steps in y/(1 + y), which runs from 0 at the real axis to 1 at infinity
    const h0 = p.y === Infinity ? 1 : p.y / (1 + p.y);
    const h1 = q.y === Infinity ? 1 : q.y / (1 + q.y);
    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const h = h0 + ((h1 - h0) * i) / steps;
      push(x, h >= 1 ? Infinity : h / (1 - h));
    }
    return;
  }
  const x0 = (q.x * q.x + q.y * q.y - p.x * p.x - p.y * p.y) / (2 * (q.x - p.x));
  const r = Math.hypot(p.x - x0, p.y);
  let t0 = Math.atan2(p.y, p.x - x0);
  let t1 = Math.atan2(q.y, q.x - x0);
  let steps = 14;
  if (view.model === 'half-plane') {
    // keep only the part over the visible stretch of the real axis
    const pad = 0.08 * (view.xMax - view.xMin);
    const lo = Math.acos(Math.max(-1, Math.min(1, (view.xMax + pad - x0) / r)));
    const hi = Math.acos(Math.max(-1, Math.min(1, (view.xMin - pad - x0) / r)));
    const a = Math.max(Math.min(t0, t1), lo);
    const b = Math.min(Math.max(t0, t1), hi);
    if (a >= b) {
      const clampX = (x: number) => Math.max(view.xMin - pad, Math.min(view.xMax + pad, x));
      push(clampX(p.x), p.y);
      push(clampX(q.x), q.y);
      return;
    }
    if (t0 <= t1) {
      t0 = a;
      t1 = b;
    } else {
      t0 = b;
      t1 = a;
    }
    steps = 20;
  }
  for (let i = 0; i <= steps; i++) {
    const t = t0 + ((t1 - t0) * i) / steps;
    push(x0 + r * Math.cos(t), Math.max(0, r * Math.sin(t)));
  }
}

/** The outline of the tile γF as a flat list of canvas coordinates. */
export function tileOutline(view: View, m: Matrix): number[] {
  const [a, b, c] = tileVertices(m);
  const out: number[] = [];
  geodesic(view, a, b, out);
  geodesic(view, b, c, out);
  geodesic(view, c, a, out);
  return out;
}

export function tracePolygon(path: Path2D | CanvasRenderingContext2D, pts: number[]): void {
  if (pts.length < 4) return;
  path.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) path.lineTo(pts[i], pts[i + 1]);
  path.closePath();
}

export interface CuspLabel {
  text: string;
  px: number;
  py: number;
}

export interface Tiling {
  tiles: Tile[];
  /** Every other tile, to fill. */
  shade: Path2D;
  /** All tile outlines, to stroke. */
  edges: Path2D;
  /** Labels for the most prominent rational cusps in view. */
  cusps: CuspLabel[];
}

const I_POINT: Complex = { re: 0, im: 1 };
const TWO_I: Complex = { re: 0, im: 2 };

function fractionLabel(a: number, c: number): string {
  const sign = a < 0 ? '−' : '';
  return c === 1 ? `${sign}${Math.abs(a)}` : `${sign}${Math.abs(a)}/${c}`;
}

/** Find and trace the tiles visible in a view, down to `minPx` pixels across. */
export function buildTiling(view: View, minPx = 6, maxTiles = 1500): Tiling {
  const margin = 40;
  const accept = (m: Matrix): boolean => {
    const [a, b, c] = tileVertices(m);
    const mid = mobius(m, I_POINT);
    const inner = mobius(m, TWO_I);
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const [x, y] of [
      [a.x, a.y],
      [b.x, b.y],
      [c.x, c.y],
      [mid.re, mid.im],
      [inner.re, inner.im],
    ]) {
      const [px, py] = view.toScreen(x, y);
      if (px < x0) x0 = px;
      if (px > x1) x1 = px;
      if (py < y0) y0 = py;
      if (py > y1) y1 = py;
    }
    // too small to see, or a sliver squeezed against a cusp
    if (Math.max(x1 - x0, y1 - y0) < minPx || Math.min(x1 - x0, y1 - y0) < 1.25) return false;
    return x1 >= -margin && x0 <= view.width + margin && y1 >= -margin && y0 <= view.height + margin;
  };

  let start = IDENTITY;
  if (view.model === 'half-plane') {
    const middle = { re: (view.xMin + view.xMax) / 2, im: view.yMax / 2 };
    start = matInverse(reduceToFundamentalDomain(middle).matrix);
  }
  const tiles = enumerateTiles(start, accept, maxTiles);

  const shade = new Path2D();
  const edges = new Path2D();
  const seenCusps = new Map<string, { a: number; c: number }>();
  for (const tile of tiles) {
    const outline = tileOutline(view, tile.matrix);
    tracePolygon(edges, outline);
    if (tile.parity === 1) tracePolygon(shade, outline);
    const { a, c } = tile.matrix;
    if (c !== 0 && !seenCusps.has(`${a}/${c}`)) seenCusps.set(`${a}/${c}`, { a, c });
  }

  // label the cusps with the smallest denominators first, skipping any that would collide
  const candidates = [...seenCusps.values()].sort((u, v) => u.c - v.c || Math.abs(u.a) - Math.abs(v.a));
  const cusps: CuspLabel[] = [];
  const gap = view.model === 'disc' ? 26 : 34;
  if (view.model === 'disc') {
    const [px, py] = view.toScreen(0, Infinity);
    cusps.push({ text: '∞', px, py });
  }
  for (const { a, c } of candidates) {
    if (cusps.length >= 12) break;
    if (view.model === 'disc' && (c > 3 || Math.abs(a) > 3)) continue;
    const [px, py] = view.toScreen(a / c, 0);
    if (px < 12 || px > view.width - 12) continue;
    if (cusps.some((k) => Math.hypot(k.px - px, k.py - py) < gap)) continue;
    cusps.push({ text: fractionLabel(a, c), px, py });
  }
  return { tiles, shade, edges, cusps };
}

/** Where to write a cusp's label: under the axis, or just outside the disc. */
export function cuspLabelPosition(view: View, cusp: CuspLabel): [number, number] {
  if (view.model === 'half-plane') return [cusp.px, cusp.py + 12];
  const cx = view.width / 2;
  const cy = view.height / 2;
  const r = Math.hypot(cusp.px - cx, cusp.py - cy) || 1;
  return [cusp.px + ((cusp.px - cx) / r) * 11, cusp.py + ((cusp.py - cy) / r) * 11];
}

/** The boundary of the picture: the real axis, or the unit circle. */
export function drawBoundary(ctx: CanvasRenderingContext2D, view: View, colour: string): void {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (view.model === 'disc') {
    ctx.arc(view.width / 2, view.height / 2, view.scale, 0, 2 * Math.PI);
  } else {
    const [, py] = view.toScreen(0, 0);
    ctx.moveTo(0, py);
    ctx.lineTo(view.width, py);
  }
  ctx.stroke();
  ctx.restore();
}

/** Clip to the picture of the half-plane (above the real axis, or inside the disc). */
export function clipToPlane(ctx: CanvasRenderingContext2D, view: View): void {
  ctx.beginPath();
  if (view.model === 'disc') {
    ctx.arc(view.width / 2, view.height / 2, view.scale, 0, 2 * Math.PI);
  } else {
    const [, py] = view.toScreen(0, 0);
    ctx.rect(0, 0, view.width, py);
  }
  ctx.clip();
}

// ---------------------------------------------------------------------------
// Number formatting for readouts
// ---------------------------------------------------------------------------

/** A real number to `sig` significant figures, with a true minus sign and ×10ⁿ for extremes. */
export function formatReal(x: number, sig = 4): string {
  if (Number.isNaN(x)) return '—';
  if (!Number.isFinite(x)) return x > 0 ? '∞' : '−∞';
  if (x === 0) return '0';
  const abs = Math.abs(x);
  const sign = x < 0 ? '−' : '';
  if (abs >= 1e6 || abs < 1e-3) {
    let exp = Math.floor(Math.log10(abs));
    let mant = abs / 10 ** exp;
    if (Number(mant.toFixed(sig - 1)) >= 10) {
      mant /= 10;
      exp += 1;
    }
    return `${sign}${mant.toFixed(sig - 1)} × 10${superscript(exp)}`;
  }
  const digits = Math.max(0, sig - 1 - Math.floor(Math.log10(abs)));
  return `${sign}${abs.toFixed(Math.min(digits, 8))}`;
}

/** A complex number as "a + bi", each part to `sig` significant figures. */
export function formatComplex(z: Complex, sig = 4): string {
  if (!Number.isFinite(z.re) || !Number.isFinite(z.im)) return Number.isNaN(z.re) ? '—' : '∞';
  const size = Math.hypot(z.re, z.im);
  // parts far below the size of the number are rounding noise
  const re = Math.abs(z.re) < 1e-9 * size ? 0 : z.re;
  const im = Math.abs(z.im) < 1e-9 * size ? 0 : z.im;
  return `${formatReal(re, sig)} ${im < 0 ? '−' : '+'} ${formatReal(Math.abs(im), sig)}i`;
}
