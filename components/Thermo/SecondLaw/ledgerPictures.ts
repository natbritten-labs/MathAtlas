import { fixed } from '@/components/QFT/Vacuum/plot';
import { INK, disc, heatColour, label } from '../shared/canvas';
import { flow } from '../Engines/shared';
import { line } from '../Gas/shared';
import { SMALL } from './shared';

/** The pictures above the entropy accounts, one per process. */

type Ctx = CanvasRenderingContext2D;

/** Blue at 200 K, pale in the middle, red by about 700 K. */
const kelvinColour = (T: number) => heatColour((T - 200) / 500);

function slab(ctx: Ctx, x: number, y: number, w: number, h: number, colour: string, text: string, sub = ''): void {
  ctx.fillStyle = colour;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = 1;
  label(ctx, text, x + w / 2, y + h / 2 - (sub ? 8 : 0), INK.text, 'center', SMALL);
  if (sub) label(ctx, sub, x + w / 2, y + h / 2 + 9, INK.text, 'center', SMALL);
}

export function drawBlocks(ctx: Ctx, w: number, h: number, cA: number, a: number, cB: number, b: number, done: boolean, phase: number): void {
  const side = (c: number) => Math.min(0.3 * w, h - 24) * (0.5 + 0.5 * Math.sqrt(c / 5000));
  const sA = side(cA);
  const sB = side(cB);
  const gap = Math.max(40, 0.1 * w);
  const x0 = (w - sA - sB - gap) / 2;
  slab(ctx, x0, h / 2 - sA / 2, sA, sA, kelvinColour(a), 'block A', `${fixed(a, 1)} K`);
  slab(ctx, x0 + sA + gap, h / 2 - sB / 2, sB, sB, kelvinColour(b), 'block B', `${fixed(b, 1)} K`);
  if (!done && Math.abs(a - b) > 0.5) {
    const thick = 4 + 14 * Math.min(1, Math.abs(a - b) / 300);
    if (a > b) flow(ctx, x0 + sA + 3, h / 2, x0 + sA + gap - 3, h / 2, thick, INK.hot, phase);
    else flow(ctx, x0 + sA + gap - 3, h / 2, x0 + sA + 3, h / 2, thick, INK.hot, phase);
  }
}

export function drawIce(ctx: Ctx, w: number, h: number, melted: number, water: number, room: number, done: boolean, phase: number): void {
  ctx.fillStyle = kelvinColour(room + 150);
  ctx.globalAlpha = 0.16;
  ctx.fillRect(8, 8, w - 16, h - 16);
  ctx.globalAlpha = 1;
  label(ctx, `the room, ${fixed(room - 273.15, 0)} °C`, 18, 22, INK.text, 'left', SMALL);
  const base = h - 34;
  const cube = Math.min(h - 80, 96) * Math.cbrt(Math.max(0, 1 - melted));
  ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.fillRect(w / 2 - 80, base + 14 - 20 * melted, 160, 20 * melted + 0.5);
  ctx.strokeStyle = INK.axis;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 82, base - 24);
  ctx.lineTo(w / 2 - 82, base + 15);
  ctx.lineTo(w / 2 + 82, base + 15);
  ctx.lineTo(w / 2 + 82, base - 24);
  ctx.stroke();
  if (cube > 2) {
    ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
    ctx.fillRect(w / 2 - cube / 2, base + 14 - cube, cube, cube);
  }
  label(ctx, melted < 1 ? `0 °C, ${fixed(100 * melted, 0)}% melted` : `water, ${fixed(water - 273.15, 1)} °C`, w / 2, 22, INK.cold, 'center', SMALL);
  if (!done) {
    flow(ctx, 24, h / 2 + 10, w / 2 - 92, h / 2 + 10, 9, INK.hot, phase);
    flow(ctx, w - 24, h / 2 + 10, w / 2 + 92, h / 2 + 10, 9, INK.hot, phase);
  }
}

/** A fixed scatter of points in the unit square, for pictures of a gas. */
export const SCATTER: readonly [number, number][] = Array.from({ length: 90 }, (_, i) => [(0.5 + i * 0.7548776662) % 1, (0.5 + i * 0.5698402910) % 1]);

export function drawExpansion(ctx: Ctx, w: number, h: number, volume: number, ratio: number, share: number, done: boolean, phase: number): void {
  const x0 = 24;
  const full = w - 100;
  const y0 = 40;
  const tall = h - 88;
  const x = x0 + (full * volume) / ratio;
  ctx.fillStyle = INK.panel;
  ctx.fillRect(x0, y0, full, tall);
  for (const [u, v] of SCATTER) disc(ctx, x0 + 4 + u * (x - x0 - 8), y0 + 4 + v * (tall - 8), 2.5, INK.energy);
  ctx.strokeStyle = INK.axis;
  ctx.lineWidth = 2;
  ctx.strokeRect(x0, y0, full, tall);
  if (share > 0) {
    ctx.fillStyle = INK.measured;
    ctx.fillRect(x - 3, y0, 6, tall);
    line(ctx, x, y0 + tall / 2, Math.min(w - 8, x + 60), y0 + tall / 2, INK.measured, 4);
  } else {
    line(ctx, x0 + full / ratio, y0, x0 + full / ratio, y0 + tall, INK.grid, 2, [4, 4]);
  }
  label(ctx, share === 0 ? 'nothing to push' : `doing ${fixed(100 * share, 0)}% of the greatest possible work`, x0, 18, share === 0 ? INK.dim : INK.work, 'left', SMALL);
  label(ctx, 'surroundings at the same temperature', x0, h - 14, INK.dim, 'left', SMALL);
  if (!done && share > 0) flow(ctx, x0 + full * 0.3, h - 24, x0 + full * 0.3, y0 + tall - 4, 3 + 10 * share, INK.hot, phase);
}

export function drawWeight(ctx: Ctx, w: number, h: number, p: number, height: number, lake: number): void {
  const water = h - 52;
  ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.fillRect(0, water, w, h - water);
  label(ctx, `a lake at ${fixed(lake, 0)} °C`, 14, h - 16, INK.cold, 'left', SMALL);
  const post = w * 0.62;
  line(ctx, post, 18, post + 70, 18, INK.axis, 4);
  line(ctx, post + 70, 18, post + 70, water, INK.axis, 4);
  const y = 34 + (water - 70) * p;
  line(ctx, post + 4, 18, post + 4, y, INK.measured, 1.5);
  ctx.fillStyle = INK.work;
  ctx.fillRect(post - 16, y, 40, 30);
  label(ctx, `${fixed(height * (1 - p), 1)} m`, post - 24, y + 15, INK.text, 'right', SMALL);
  // A paddle in the water, turned by the falling weight.
  const px = w * 0.28;
  line(ctx, px, 18, px, water + 18, INK.axis, 3);
  line(ctx, px, 18, post, 18, INK.measured, 1.5);
  const turn = p * 22;
  for (let k = 0; k < 2; k++) {
    const reach = 26 * Math.cos(turn + (k * Math.PI) / 2);
    line(ctx, px - reach, water + 20, px + reach, water + 20, INK.measured, 7);
  }
  label(ctx, 'the weight’s energy stirs the water', px, water - 14, INK.dim, 'center', SMALL);
}

export function drawFreezer(ctx: Ctx, w: number, h: number, p: number, cabinet: number, room: number, work: number, heat: number, done: boolean, phase: number): void {
  const bw = Math.min(150, w * 0.36);
  const bx = w * 0.06;
  ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
  ctx.fillRect(bx, 30, bw, h - 60);
  ctx.strokeStyle = INK.axis;
  ctx.lineWidth = 3;
  ctx.strokeRect(bx, 30, bw, h - 60);
  label(ctx, `freezer, ${fixed(cabinet, 0)} °C`, bx + bw / 2, 16, INK.cold, 'center', SMALL);
  const bowl = bw * 0.56;
  ctx.fillStyle = 'rgba(56, 189, 248, 0.6)';
  ctx.fillRect(bx + (bw - bowl) / 2, h - 88, bowl, 44);
  ctx.fillStyle = 'rgba(224, 242, 254, 0.9)';
  ctx.fillRect(bx + (bw - bowl) / 2, h - 88, bowl, 44 * p);
  label(ctx, `${fixed(100 * p, 0)}% ice`, bx + bw / 2, h - 102, INK.text, 'center', SMALL);
  label(ctx, `room, ${fixed(room, 0)} °C`, w - 14, 16, INK.hot, 'right', SMALL);
  const mx = w * 0.56;
  ctx.fillStyle = INK.panel;
  ctx.strokeStyle = INK.axis;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(mx, h / 2, 24, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
  const ratio = heat > 0 ? work / heat : 0;
  const t = 9;
  if (!done) {
    flow(ctx, bx + bw + 3, h / 2, mx - 26, h / 2, t, INK.cold, phase);
    flow(ctx, mx, h - 12, mx, h / 2 + 26, Math.max(2, t * ratio), INK.work, phase);
    flow(ctx, mx + 26, h / 2, w - 16, h / 2, t * (1 + ratio), INK.hot, phase);
  }
  label(ctx, 'pump', mx, h / 2, INK.text, 'center', SMALL);
  label(ctx, 'work', mx + 14, h - 30, INK.work, 'left', SMALL);
}

export function drawEngine(ctx: Ctx, w: number, h: number, hot: number, cold: number, efficiency: number, possible: boolean, done: boolean, phase: number): void {
  const bw = Math.min(240, w * 0.6);
  const bx = w * 0.42 - bw / 2;
  slab(ctx, bx, 6, bw, 30, INK.hotSoft, `hot, ${fixed(hot, 0)} K`);
  slab(ctx, bx, h - 36, bw, 30, INK.coldSoft, `cold, ${fixed(cold, 0)} K`);
  const cx = w * 0.42;
  const cy = h / 2;
  ctx.fillStyle = INK.panel;
  ctx.strokeStyle = possible ? INK.axis : INK.hot;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
  if (!done) {
    const t = 22;
    flow(ctx, cx, 38, cx, cy - 26, t, INK.hot, phase);
    flow(ctx, cx, cy + 26, cx, h - 38, t * (1 - efficiency), INK.cold, phase);
    flow(ctx, cx + 26, cy, w - 20, cy, t * efficiency, INK.work, phase);
  }
  label(ctx, 'engine', cx, cy, INK.text, 'center', SMALL);
  label(ctx, `work, ${fixed(100 * efficiency, 1)}%`, w - 12, cy - 22, INK.work, 'right', SMALL);
}

export function drawUphill(ctx: Ctx, w: number, h: number, hot: number, cold: number, work: number, heat: number, possible: boolean, done: boolean, phase: number): void {
  const side = Math.min(110, w * 0.27, h - 60);
  const y = h / 2 - side / 2 + 8;
  slab(ctx, w * 0.06, y, side, side, INK.coldSoft, 'cold', `${fixed(cold, 0)} K`);
  slab(ctx, w * 0.94 - side, y, side, side, INK.hotSoft, 'hot', `${fixed(hot, 0)} K`);
  if (!done) {
    flow(ctx, w * 0.06 + side + 4, h / 2 + 8, w * 0.94 - side - 4, h / 2 + 8, 14, possible ? INK.hot : INK.muted, phase);
    if (work > 0) flow(ctx, w / 2, h - 8, w / 2, h / 2 + 20, Math.min(22, Math.max(2, (14 * work) / heat)), INK.work, phase);
  }
  label(ctx, possible ? 'a heat pump' : 'does not happen', w / 2, h / 2 - 18, possible ? INK.text : INK.hot, 'center');
  if (work > 0) label(ctx, `work, ${fixed(work, 0)} J`, w / 2 + 16, h - 26, INK.work, 'left', SMALL);
}

function wave(ctx: Ctx, x0: number, y0: number, angle: number, length: number, wavelength: number, amplitude: number, colour: string, phase: number): void {
  ctx.save();
  ctx.translate(x0, y0);
  ctx.rotate(angle);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let s = 0; s <= length; s += 1.5) {
    const y = amplitude * Math.sin((2 * Math.PI * s) / wavelength - 2 * Math.PI * phase);
    if (s === 0) ctx.moveTo(s, y);
    else ctx.lineTo(s, y);
  }
  ctx.lineTo(length, 0);
  ctx.moveTo(length - 5, -4);
  ctx.lineTo(length, 0);
  ctx.lineTo(length - 5, 4);
  ctx.stroke();
  ctx.restore();
}

export function drawEarth(ctx: Ctx, w: number, h: number, sun: number, glow: number, photons: number, phase: number): void {
  const cx = w * 0.64;
  const cy = h / 2;
  const r = Math.min(34, h * 0.16);
  const glowing = ctx.createRadialGradient(0, cy, 4, 0, cy, 80);
  glowing.addColorStop(0, INK.work);
  glowing.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = glowing;
  ctx.fillRect(0, 0, 90, h);
  disc(ctx, 0, cy, 34, INK.work);
  label(ctx, `sunlight, ${fixed(sun, 0)} K: 1 photon`, 10, 14, INK.work, 'left', SMALL);
  wave(ctx, 46, cy, 0, cx - r - 54, 9, 6, INK.work, phase);
  disc(ctx, cx, cy, r, '#1d4ed8');
  ctx.fillStyle = 'rgba(52, 211, 153, 0.75)';
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.2, cy - r * 0.2, r * 0.45, r * 0.3, 0.5, 0, 2 * Math.PI);
  ctx.ellipse(cx + r * 0.3, cy + r * 0.4, r * 0.25, r * 0.35, -0.4, 0, 2 * Math.PI);
  ctx.fill();
  const count = Math.min(48, Math.round(photons));
  const length = Math.max(20, Math.min(h / 2 - r - 24, w * 0.3 - r));
  for (let k = 0; k < count; k++) {
    const angle = (2 * Math.PI * (k + 0.5)) / count - Math.PI;
    // Leave a gap where the sunlight arrives.
    if (Math.abs(angle + Math.PI) < 0.16 || Math.abs(angle - Math.PI) < 0.16) continue;
    wave(ctx, cx + (r + 5) * Math.cos(angle), cy + (r + 5) * Math.sin(angle), angle, length, 22, 2.2, INK.hot, phase);
  }
  label(ctx, `infrared, ${fixed(glow, 0)} K: ${fixed(photons, 1)} photons`, w - 10, h - 12, INK.hot, 'right', SMALL);
}
