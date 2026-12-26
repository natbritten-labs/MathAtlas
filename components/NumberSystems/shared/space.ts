import { carry, conj, times, turn, type Quat, type Vec3 } from '@/lib/number-systems/quaternion';
import { arrow, clamp, disc, INK, label, polyline } from './kit';

/**
 * A small painter for solid things in space, on an ordinary canvas: flat faces, sorted from back to front.
 * World axes: x to the wing, y up, z forward.
 */
export interface Eye { w: number; h: number; unit: number; view: Quat; far: number; cx: number; cy: number }
const LOOK = times(turn([1, 0, 0], 0.42), turn([0, 1, 0], -0.62));
export const makeEye = (w: number, h: number, reach: number, view: Quat = LOOK): Eye => ({ w, h, unit: Math.min(w, h) / (2 * reach), view, far: 4.6 * reach, cx: w / 2, cy: h / 2 });
export interface Spot { x: number; y: number; z: number; k: number }
export function project(e: Eye, v: Vec3): Spot {
  const [x, y, z] = carry(e.view, v);
  const k = e.far / Math.max(0.2 * e.far, e.far - z);
  return { x: clamp(e.cx + x * k * e.unit, -6000, 6000), y: clamp(e.cy - y * k * e.unit, -6000, 6000), z, k };
}
export interface Face { pts: Vec3[]; colour: string; alpha?: number; edge?: string }
const LIGHT: Vec3 = [0.42, 0.75, 0.52];
const mix = (hex: string, k: number, alpha: number): string => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const v = c.map((t, i) => Math.round(clamp(k < 1 ? t * k + [10, 10, 26][i] * (1 - k) : t + (255 - t) * (k - 1), 0, 255)));
  return `rgba(${v.join(', ')}, ${alpha})`;
};
export function paintFaces(ctx: CanvasRenderingContext2D, e: Eye, faces: readonly Face[]) {
  const ready = faces.map((f) => {
    const p = f.pts.map((v) => project(e, v));
    const [a, b, c] = f.pts.map((v) => carry(e.view, v));
    const [u, v]: Vec3[] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]];
    const n: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1;
    const lit = Math.abs(n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / l;
    return { f, p, z: p.reduce((s, t) => s + t.z, 0) / p.length, lit };
  });
  ready.sort((a, b) => a.z - b.z);
  for (const { f, p, lit } of ready) {
    ctx.beginPath();
    p.forEach((t, i) => (i ? ctx.lineTo(t.x, t.y) : ctx.moveTo(t.x, t.y)));
    ctx.closePath();
    ctx.fillStyle = mix(f.colour, 0.35 + 0.95 * lit, f.alpha ?? 1);
    ctx.fill();
    ctx.strokeStyle = f.edge ?? mix(f.colour, 0.25 + 0.7 * lit, f.alpha ?? 1);
    ctx.lineWidth = f.edge ? 1.4 : 0.8;
    ctx.stroke();
  }
}

/** The craft: nose along z, fin up. One wing is amber, so that no turn can hide. */
const HULL: Vec3[] = [[0, 0, 1.25], [0.2, 0, 0.2], [0, 0.2, 0.1], [-0.2, 0, 0.2], [0, -0.13, 0.1], [0, 0.02, -0.8]];
const PARTS: { pts: Vec3[]; which: 'hull' | 'one' | 'two' | 'fin' }[] = [
  ...[[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1], [5, 2, 1], [5, 3, 2], [5, 4, 3], [5, 1, 4]].map((f) => ({ pts: f.map((i) => HULL[i]), which: 'hull' as const })),
  { pts: [[0.12, 0, 0.45], [1.05, -0.02, -0.55], [1.05, -0.02, -0.78], [0.08, 0, -0.5]], which: 'one' },
  { pts: [[-0.12, 0, 0.45], [-1.05, -0.02, -0.55], [-1.05, -0.02, -0.78], [-0.08, 0, -0.5]], which: 'two' },
  { pts: [[0, 0.12, -0.1], [0, 0.62, -0.72], [0, 0.62, -0.92], [0, 0.03, -0.72]], which: 'fin' },
];
export interface Paint { hull: string; one: string; two: string; fin: string; alpha?: number; edge?: string }
export const CRAFT: Paint = { hull: '#cbd5e1', one: INK.two, two: INK.one, fin: INK.out };
export const ghost = (colour: string): Paint => ({ hull: colour, one: colour, two: colour, fin: colour, alpha: 0.1, edge: colour });
export function craft(q: Quat, paint: Paint = CRAFT, size = 1): Face[] {
  return PARTS.map(({ pts, which }) => ({ pts: pts.map((p) => carry(q, p.map((t) => t * size) as unknown as Vec3)), colour: paint[which], alpha: paint.alpha, edge: paint.edge }));
}
export function threads(ctx: CanvasRenderingContext2D, e: Eye, pts: readonly Vec3[], colour: string, width = 2, dash: number[] = []) {
  polyline(ctx, pts.map((p) => { const s = project(e, p); return [s.x, s.y] as [number, number]; }), colour, width, dash);
}
export function pointer3(ctx: CanvasRenderingContext2D, e: Eye, from: Vec3, to: Vec3, colour: string, width = 2, name?: string) {
  const [a, b] = [project(e, from), project(e, to)];
  arrow(ctx, a.x, a.y, b.x, b.y, colour, width);
  if (name) label(ctx, name, b.x + (b.x >= a.x ? 9 : -9), b.y + (b.y > a.y ? 8 : -8), colour, b.x >= a.x ? 'left' : 'right', '600 13px ui-sans-serif, system-ui, sans-serif');
}
export function spot3(ctx: CanvasRenderingContext2D, e: Eye, v: Vec3, r: number, colour: string) {
  const s = project(e, v);
  disc(ctx, s.x, s.y, r * s.k, colour);
}
/** A drag on the picture as a turn of what is in it, as if a ball were rolled under the finger. */
export function rolled(e: Pick<Eye, 'view'>, q: Quat, dx: number, dy: number, perPixel = 0.011): Quat {
  const l = Math.hypot(dx, dy);
  if (l < 1e-6) return q;
  const axis = carry(conj(e.view), [dy / l, dx / l, 0]);
  return times(turn(axis, l * perPixel), q);
}
/** Circle of radius r about an axis. */
export function ring3(axis: Vec3, r: number, from = 0, to = 2 * Math.PI, n = 72): Vec3[] {
  const l = Math.hypot(...axis) || 1;
  const a = axis.map((t) => t / l) as unknown as Vec3;
  const h: Vec3 = Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u0: Vec3 = [h[1] * a[2] - h[2] * a[1], h[2] * a[0] - h[0] * a[2], h[0] * a[1] - h[1] * a[0]];
  const m = Math.hypot(...u0);
  const u = u0.map((t) => t / m) as unknown as Vec3;
  const v: Vec3 = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]];
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = from + ((to - from) * i) / n;
    return [0, 1, 2].map((k) => r * (Math.cos(t) * u[k] + Math.sin(t) * v[k])) as unknown as Vec3;
  });
}
