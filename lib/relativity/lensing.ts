/**
 * Gravitational lensing in the thin-lens approximation. Angles are in units of the lens's Einstein
 * radius (for total mass 1), so a point lens bends a ray at distance r by 1/r.
 */
export type V2 = [number, number];
export type LensKind = 'point' | 'galaxy' | 'ellipse' | 'pair';
export interface Lens {
  kind: LensKind;
  /** Einstein radius. */
  strength: number;
  /** Flattening of the ellipse, 0 to 0.6. */
  flat: number;
  /** Separation of the pair. */
  gap: number;
}
const CORE = 0.03;

/** The angle by which a ray at θ (from the lens's centre) is displaced. */
export function deflection(l: Lens, x: number, y: number): V2 {
  const s = l.strength;
  switch (l.kind) {
    case 'point': {
      const k = (s * s) / Math.max(1e-6, x * x + y * y);
      return [k * x, k * y];
    }
    case 'galaxy': {
      const k = s / Math.sqrt(x * x + y * y + CORE * CORE);
      return [k * x, k * y];
    }
    case 'ellipse': {
      // Gradient of an isothermal potential stretched along x.
      const qx = 1 - l.flat;
      const qy = 1 + l.flat;
      const k = s / Math.sqrt(qx * x * x + qy * y * y + CORE * CORE);
      return [k * qx * x, k * qy * y];
    }
    case 'pair': {
      const h = l.gap / 2;
      const half = (s * s) / 2;
      const a = half / Math.max(1e-6, (x - h) ** 2 + y * y);
      const b = half / Math.max(1e-6, (x + h) ** 2 + y * y);
      return [a * (x - h) + b * (x + h), (a + b) * y];
    }
  }
}
/** 1/magnification: the determinant of the map from sky to source, by central differences. */
export function shrink(l: Lens, x: number, y: number): number {
  const h = 1e-4;
  const [ax1, ay1] = deflection(l, x + h, y);
  const [ax0, ay0] = deflection(l, x - h, y);
  const [bx1, by1] = deflection(l, x, y + h);
  const [bx0, by0] = deflection(l, x, y - h);
  const d = 2 * h;
  return (1 - (ax1 - ax0) / d) * (1 - (by1 - by0) / d) - ((bx1 - bx0) / d) * ((ay1 - ay0) / d);
}

/** The level set f = 0 on a grid, as line segments (marching squares, saddles split by the centre). */
export function zeroContour(f: (x: number, y: number) => number, x0: number, x1: number, y0: number, y1: number, nx: number, ny: number): [V2, V2][] {
  const dx = (x1 - x0) / nx;
  const dy = (y1 - y0) / ny;
  let row = Array.from({ length: nx + 1 }, (_, i) => f(x0 + i * dx, y0));
  const out: [V2, V2][] = [];
  for (let j = 0; j < ny; j++) {
    const next = Array.from({ length: nx + 1 }, (_, i) => f(x0 + i * dx, y0 + (j + 1) * dy));
    for (let i = 0; i < nx; i++) {
      const c = [row[i], row[i + 1], next[i + 1], next[i]];
      if (!c.every(Number.isFinite)) continue;
      const px = x0 + i * dx;
      const py = y0 + j * dy;
      const corner: V2[] = [[px, py], [px + dx, py], [px + dx, py + dy], [px, py + dy]];
      const cuts: (V2 | null)[] = c.map((v, k) => {
        const w = c[(k + 1) % 4];
        if (v > 0 === w > 0) return null;
        const u = v / (v - w);
        const a = corner[k];
        const b = corner[(k + 1) % 4];
        return [a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])];
      });
      const on = cuts.filter((q): q is V2 => q !== null);
      if (on.length === 2) out.push([on[0], on[1]]);
      else if (on.length === 4) {
        const middle = (c[0] + c[1] + c[2] + c[3]) / 4 > 0;
        const [a, b, d, e] = cuts as V2[];
        if (middle === c[0] > 0) out.push([a, b], [d, e]);
        else out.push([a, e], [b, d]);
      }
    }
    row = next;
  }
  return out;
}
/** Curves on the sky where images are infinitely stretched, and their outlines in the source plane (caustics). */
export function criticalCurves(l: Lens, half: number, n = 160): { sky: [V2, V2][]; source: [V2, V2][] } {
  // Right beside a point mass the determinant is hugely negative; say so rather than sample the pole.
  const bodies: V2[] = l.kind === 'point' ? [[0, 0]] : l.kind === 'pair' ? [[-l.gap / 2, 0], [l.gap / 2, 0]] : [];
  const near = Math.min(0.05, 0.2 * l.strength);
  const sky = zeroContour((x, y) => (bodies.some(([a, b]) => Math.hypot(x - a, y - b) < near) ? -1e4 : shrink(l, x + 1e-7, y + 1e-7)), -half, half, -half, half, n, n);
  const send = ([x, y]: V2): V2 => {
    const [a, b] = deflection(l, x, y);
    return [x - a, y - b];
  };
  return { sky, source: sky.map(([p, q]) => [send(p), send(q)] as [V2, V2]).filter(([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1) };
}

/** Where the images of a source at β are: every root of θ − α(θ) = β, found from a grid and polished by Newton's method. */
export function images(l: Lens, bx: number, by: number, half = 4, n = 70): { x: number; y: number; magnification: number }[] {
  const found: { x: number; y: number; magnification: number }[] = [];
  const h = (2 * half) / n;
  const F = (x: number, y: number): V2 => {
    const [a, b] = deflection(l, x, y);
    return [x - a - bx, y - b - by];
  };
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= n; j++) {
      let x = -half + (i + 0.13) * h;
      let y = -half + (j + 0.17) * h;
      const start = F(x, y);
      if (Math.hypot(...start) > 6 * h) continue;
      for (let k = 0; k < 30; k++) {
        const [fx, fy] = F(x, y);
        const e = 1e-6;
        const [gx, gy] = F(x + e, y);
        const [hx, hy] = F(x, y + e);
        const a = (gx - fx) / e;
        const c = (gy - fy) / e;
        const b = (hx - fx) / e;
        const d = (hy - fy) / e;
        const det = a * d - b * c;
        if (Math.abs(det) < 1e-12) break;
        const sx = (d * fx - b * fy) / det;
        const sy = (a * fy - c * fx) / det;
        const len = Math.hypot(sx, sy);
        const t = len > h ? h / len : 1;
        x -= t * sx;
        y -= t * sy;
        if (len < 1e-11) break;
      }
      const [rx, ry] = F(x, y);
      if (!(Math.hypot(rx, ry) < 1e-7) || found.some((q) => Math.hypot(q.x - x, q.y - y) < 1e-3)) continue;
      const m = 1 / Math.abs(shrink(l, x, y));
      // The core of a galaxy hides a faint central image; a point mass has none.
      if (m > 1e-3) found.push({ x, y, magnification: m });
    }
  }
  return found;
}

/** Total magnification of a point source by a single point mass, Einstein's formula of 1936. */
export const pointMagnification = (u: number) => (u * u + 2) / (u * Math.sqrt(u * u + 4));

/**
 * A magnification map by shooting rays backwards: every ray crossing the lens plane lands somewhere
 * in the source plane, and the crowding of rays is the magnification. Work is done in strips so a
 * page can stay responsive.
 */
export interface RayMap {
  size: number;
  half: number;
  counts: Float32Array;
  /** Rays per cell for no lens. */
  base: number;
  done: number;
  total: number;
}
export function startRayMap(size: number, half: number, perCell: number): RayMap {
  // The lens plane is searched out to a margin that covers all bright images.
  const reach = half + 2.2;
  const total = Math.round((2 * reach) / ((2 * half) / size / Math.sqrt(perCell)));
  const step = (2 * reach) / total;
  const cell = (2 * half) / size;
  return { size, half, counts: new Float32Array(size * size), base: (cell * cell) / (step * step), done: 0, total };
}
export function shootRays(map: RayMap, bodies: readonly { x: number; y: number; m: number }[], rows: number): void {
  const reach = map.half + 2.2;
  const step = (2 * reach) / map.total;
  const k = map.size / (2 * map.half);
  const end = Math.min(map.total, map.done + rows);
  for (let j = map.done; j < end; j++) {
    const y = -reach + (j + 0.5) * step;
    for (let i = 0; i < map.total; i++) {
      const x = -reach + (i + 0.5) * step;
      let bx = x;
      let by = y;
      for (const b of bodies) {
        const dx = x - b.x;
        const dy = y - b.y;
        const q = b.m / (dx * dx + dy * dy + 1e-12);
        bx -= q * dx;
        by -= q * dy;
      }
      const u = Math.floor((bx + map.half) * k);
      const v = Math.floor((by + map.half) * k);
      if (u >= 0 && v >= 0 && u < map.size && v < map.size) map.counts[v * map.size + u]++;
    }
  }
  map.done = end;
}
/** Mean magnification over a disc-shaped star of radius ρ at (x, y), or NaN outside the map. */
export function readMap(map: RayMap, x: number, y: number, rho: number): number {
  const k = map.size / (2 * map.half);
  const cx = (x + map.half) * k - 0.5;
  const cy = (y + map.half) * k - 0.5;
  const r = Math.max(0.7, rho * k);
  let s = 0;
  let n = 0;
  for (let v = Math.ceil(cy - r); v <= cy + r; v++) {
    for (let u = Math.ceil(cx - r); u <= cx + r; u++) {
      if ((u - cx) ** 2 + (v - cy) ** 2 > r * r) continue;
      if (u < 0 || v < 0 || u >= map.size || v >= map.size) return NaN;
      s += map.counts[v * map.size + u];
      n++;
    }
  }
  return n ? s / n / map.base : NaN;
}
