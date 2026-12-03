'use client';

import type { Complex } from '@/lib/qft/complex';
import { sig } from '../Vacuum/plot';

export const MARGIN = { left: 52, right: 14, top: 26, bottom: 40 };

/**
 * Contour of an n × n field at one level by marching squares. Returns line
 * segments [x₁, y₁, x₂, y₂] in lattice coordinates, with site (i, j) at (i, j).
 */
export function contourSegments(phi: Float64Array, n: number, level: number): number[][] {
  const out: number[][] = [];
  const cross = (a: number, b: number) => (level - a) / (b - a);
  for (let y = 0; y < n - 1; y++) {
    for (let x = 0; x < n - 1; x++) {
      const a = phi[x + n * y];
      const b = phi[x + 1 + n * y];
      const c = phi[x + 1 + n * (y + 1)];
      const d = phi[x + n * (y + 1)];
      const code = (a > level ? 1 : 0) | (b > level ? 2 : 0) | (c > level ? 4 : 0) | (d > level ? 8 : 0);
      if (code === 0 || code === 15) continue;
      const top: [number, number] = [x + cross(a, b), y];
      const right: [number, number] = [x + 1, y + cross(b, c)];
      const bottom: [number, number] = [x + cross(d, c), y + 1];
      const left: [number, number] = [x, y + cross(a, d)];
      const add = (p: [number, number], q: [number, number]) => out.push([p[0], p[1], q[0], q[1]]);
      switch (code) {
        case 1:
        case 14:
          add(left, top);
          break;
        case 2:
        case 13:
          add(top, right);
          break;
        case 3:
        case 12:
          add(left, right);
          break;
        case 4:
        case 11:
          add(right, bottom);
          break;
        case 6:
        case 9:
          add(top, bottom);
          break;
        case 7:
        case 8:
          add(left, bottom);
          break;
        case 5:
          add(left, top);
          add(right, bottom);
          break;
        case 10:
          add(top, right);
          add(left, bottom);
          break;
      }
    }
  }
  return out;
}

/** A complex number as "a + bi" with true minus signs. */
export function complexText(z: Complex, digits = 3): string {
  const im = Math.abs(z.im);
  if (im < 5 * 10 ** -(digits + 3) * Math.max(1, Math.abs(z.re))) return sig(z.re, digits);
  return `${sig(z.re, digits)} ${z.im < 0 ? '−' : '+'} ${sig(im, digits)}i`;
}

/** An arrow from (x₁, y₁) to (x₂, y₂) in pixels. */
export function arrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  colour: string,
  width = 2.5,
  head = 9,
) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length < 1) return;
  const h = Math.min(head, length * 0.6);
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2 - h * 0.7 * Math.cos(angle), y2 - h * 0.7 * Math.sin(angle));
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - h * Math.cos(angle - 0.42), y2 - h * Math.sin(angle - 0.42));
  ctx.lineTo(x2 - h * Math.cos(angle + 0.42), y2 - h * Math.sin(angle + 0.42));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Tick label for a log₁₀ axis: 10 to a power, written for canvas `label`/axes. */
export const powerOfTen = (v: number) => `10^${v}`.replace('-', '−');

/** Integer ticks covering a log₁₀ range, thinned to at most about `target`. */
export function logTicks(lo: number, hi: number, target = 5): number[] {
  const first = Math.ceil(lo - 1e-9);
  const last = Math.floor(hi + 1e-9);
  const step = Math.max(1, Math.ceil((last - first + 1) / target));
  const out: number[] = [];
  for (let v = first; v <= last; v += step) out.push(v);
  return out;
}
