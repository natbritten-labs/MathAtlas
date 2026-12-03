'use client';

import { normalise3, type V3 } from '@/lib/poincare/charts';
import { INK } from '../shared/canvas';

/**
 * An orthographic picture of the unit sphere (z up) seen from azimuth `az` and elevation `el`, with
 * the sphere's points coloured pixel by pixel and curves drawn on the near side solid and on the far
 * side faint.
 */

export interface SphereView {
  cx: number;
  cy: number;
  r: number;
  /** Towards the viewer, screen right, screen up. */
  d: V3;
  e1: V3;
  e2: V3;
}

const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function makeSphereView(width: number, height: number, az: number, el: number): SphereView {
  const r = Math.min(width, height) / 2 - 14;
  return {
    cx: width / 2,
    cy: height / 2,
    r: Math.max(10, r),
    d: [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)],
    e1: [-Math.sin(az), Math.cos(az), 0],
    e2: [-Math.sin(el) * Math.cos(az), -Math.sin(el) * Math.sin(az), Math.cos(el)],
  };
}

/** Screen position of a sphere point and whether it is on the near side. */
export function project(v: SphereView, p: V3): { x: number; y: number; front: boolean } {
  return { x: v.cx + v.r * dot(p, v.e1), y: v.cy - v.r * dot(p, v.e2), front: dot(p, v.d) >= 0 };
}

/** The near-side sphere point under a screen position, or the nearest point of the rim if it is outside the disc. */
export function unproject(v: SphereView, x: number, y: number): { p: V3; onDisc: boolean } {
  let a = (x - v.cx) / v.r;
  let b = (v.cy - y) / v.r;
  const r2 = a * a + b * b;
  const onDisc = r2 <= 1;
  if (!onDisc) {
    const s = 1 / Math.sqrt(r2);
    a *= s;
    b *= s;
  }
  const c = Math.sqrt(Math.max(0, 1 - a * a - b * b));
  const p: V3 = [a * v.e1[0] + b * v.e2[0] + c * v.d[0], a * v.e1[1] + b * v.e2[1] + c * v.d[1], a * v.e1[2] + b * v.e2[2] + c * v.d[2]];
  return { p: normalise3(p) ?? [0, 0, 1], onDisc };
}

const LIGHT: V3 = (() => {
  const l = Math.hypot(-0.4, 0.5, 0.75);
  return [-0.4 / l, 0.5 / l, 0.75 / l];
})();

/**
 * Paint the sphere: `colour(p)` gives an [r, g, b] for each visible point, shaded by a light from
 * the upper left. `buffer` is an offscreen canvas reused between frames.
 */
export function paintSphere(
  ctx: CanvasRenderingContext2D,
  v: SphereView,
  buffer: { current: HTMLCanvasElement | null },
  colour: (p: V3) => readonly [number, number, number],
) {
  if (typeof document === 'undefined') return;
  const n = Math.max(32, Math.min(260, Math.round(2 * v.r)));
  if (!buffer.current) buffer.current = document.createElement('canvas');
  const off = buffer.current;
  if (off.width !== n || off.height !== n) {
    off.width = n;
    off.height = n;
  }
  const octx = off.getContext('2d');
  if (!octx) return;
  const img = octx.createImageData(n, n);
  const data = img.data;
  // light fixed to the viewer: express it in world coordinates
  const lw: V3 = [
    LIGHT[0] * v.e1[0] + LIGHT[1] * v.e2[0] + LIGHT[2] * v.d[0],
    LIGHT[0] * v.e1[1] + LIGHT[1] * v.e2[1] + LIGHT[2] * v.d[1],
    LIGHT[0] * v.e1[2] + LIGHT[1] * v.e2[2] + LIGHT[2] * v.d[2],
  ];
  for (let row = 0; row < n; row++) {
    const b = 1 - (2 * (row + 0.5)) / n;
    for (let col = 0; col < n; col++) {
      const a = (2 * (col + 0.5)) / n - 1;
      const r2 = a * a + b * b;
      const k = 4 * (row * n + col);
      if (r2 > 1) {
        data[k + 3] = 0;
        continue;
      }
      const c = Math.sqrt(1 - r2);
      const p: V3 = [a * v.e1[0] + b * v.e2[0] + c * v.d[0], a * v.e1[1] + b * v.e2[1] + c * v.d[1], a * v.e1[2] + b * v.e2[2] + c * v.d[2]];
      const shade = 0.4 + 0.6 * Math.max(0, dot(p, lw));
      const rgb = colour(p);
      data[k] = rgb[0] * shade;
      data[k + 1] = rgb[1] * shade;
      data[k + 2] = rgb[2] * shade;
      data[k + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(off, v.cx - v.r, v.cy - v.r, 2 * v.r, 2 * v.r);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(v.cx, v.cy, v.r, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

/** Draw a curve of sphere points: near side in `colour`, far side faint and dashed (or hidden). */
export function sphereCurve(
  ctx: CanvasRenderingContext2D,
  v: SphereView,
  pts: readonly V3[],
  colour: string,
  width = 1.5,
  options: { closed?: boolean; back?: boolean } = {},
) {
  const list = options.closed && pts.length ? [...pts, pts[0]] : pts;
  for (const front of options.back === false ? [true] : [false, true]) {
    ctx.save();
    ctx.strokeStyle = colour;
    ctx.lineWidth = front ? width : Math.max(1, width * 0.6);
    ctx.globalAlpha = front ? 1 : 0.28;
    if (!front) ctx.setLineDash([3, 4]);
    ctx.beginPath();
    let pen = false;
    for (const p of list) {
      const s = project(v, p);
      if (s.front === front) {
        if (pen) ctx.lineTo(s.x, s.y);
        else ctx.moveTo(s.x, s.y);
        pen = true;
      } else {
        pen = false;
      }
    }
    ctx.stroke();
    ctx.restore();
  }
}

/** Points of the circle of latitude `lat` (radians). */
export function latitudeCircle(lat: number, n = 96): V3[] {
  const out: V3[] = [];
  for (let k = 0; k < n; k++) {
    const t = (2 * Math.PI * k) / n;
    out.push([Math.cos(lat) * Math.cos(t), Math.cos(lat) * Math.sin(t), Math.sin(lat)]);
  }
  return out;
}

/** Points of the meridian at longitude `lon`, pole to pole. */
export function meridian(lon: number, n = 64): V3[] {
  const out: V3[] = [];
  for (let k = 0; k <= n; k++) {
    const lat = -Math.PI / 2 + (Math.PI * k) / n;
    out.push([Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)]);
  }
  return out;
}

/** A great circle: the points with coordinate `axis` equal to 0. */
export function coordinateCircle(axis: 0 | 1 | 2, n = 96): V3[] {
  const out: V3[] = [];
  for (let k = 0; k < n; k++) {
    const t = (2 * Math.PI * k) / n;
    const a = Math.cos(t);
    const b = Math.sin(t);
    out.push(axis === 0 ? [0, a, b] : axis === 1 ? [a, 0, b] : [a, b, 0]);
  }
  return out;
}

/** A small circle of angular radius rho round p: the "little shape" carried onto the maps. */
export function ringAround(p: V3, rho: number, n = 48): V3[] {
  let east: V3 = [-p[1], p[0], 0];
  const l = Math.hypot(east[0], east[1]);
  east = l > 1e-6 ? [east[0] / l, east[1] / l, 0] : [1, 0, 0];
  const north: V3 = [p[1] * east[2] - p[2] * east[1], p[2] * east[0] - p[0] * east[2], p[0] * east[1] - p[1] * east[0]];
  const out: V3[] = [];
  for (let k = 0; k < n; k++) {
    const t = (2 * Math.PI * k) / n;
    const c = Math.cos(rho);
    const s = Math.sin(rho);
    out.push([
      c * p[0] + s * (Math.cos(t) * east[0] + Math.sin(t) * north[0]),
      c * p[1] + s * (Math.cos(t) * east[1] + Math.sin(t) * north[1]),
      c * p[2] + s * (Math.cos(t) * east[2] + Math.sin(t) * north[2]),
    ]);
  }
  return out;
}

export const hexRgb = (c: string): [number, number, number] => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];

export const SURFACE_RGB = hexRgb(INK.surface);
