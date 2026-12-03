import { integrate, type Fn1, type Fn2 } from './numeric';

/**
 * Integration in polar coordinates. A region is described by an angle range
 * and, for each angle, a range of radii. Cutting it into polar rectangles
 * (a range of r by a range of θ) gives cells of area exactly
 * ½(r₂² − r₁²)Δθ = r̄ Δr Δθ, with r̄ the middle radius: the area element
 * dA = r dr dθ, and the reason cells far from the origin are bigger.
 */

export interface PolarRegion {
  id: string;
  label: string;
  theta: [number, number];
  rIn: Fn1;
  rOut: Fn1;
  /** a box containing the region, for drawing and the Cartesian comparison */
  box: { x0: number; x1: number; y0: number; y1: number };
  /** a symbolic description for readouts */
  text: string;
  /** the exact area, for tests and readouts */
  area: number;
}

const R = 1.5;

export const POLAR_REGIONS: PolarRegion[] = [
  {
    id: 'disc',
    label: 'Disc',
    theta: [0, 2 * Math.PI],
    rIn: () => 0,
    rOut: () => R,
    box: { x0: -R, x1: R, y0: -R, y1: R },
    text: '0 ≤ r ≤ 1.5, 0 ≤ θ ≤ 2π',
    area: Math.PI * R * R,
  },
  {
    id: 'annulus',
    label: 'Annulus',
    theta: [0, 2 * Math.PI],
    rIn: () => 0.6,
    rOut: () => R,
    box: { x0: -R, x1: R, y0: -R, y1: R },
    text: '0.6 ≤ r ≤ 1.5, 0 ≤ θ ≤ 2π',
    area: Math.PI * (R * R - 0.36),
  },
  {
    id: 'quarter',
    label: 'Quarter disc',
    theta: [0, Math.PI / 2],
    rIn: () => 0,
    rOut: () => R,
    box: { x0: 0, x1: R, y0: 0, y1: R },
    text: '0 ≤ r ≤ 1.5, 0 ≤ θ ≤ π/2',
    area: (Math.PI * R * R) / 4,
  },
  {
    id: 'cardioid',
    label: 'Cardioid',
    theta: [-Math.PI, Math.PI],
    rIn: () => 0,
    rOut: (t) => 1 + Math.cos(t),
    box: { x0: -0.25, x1: 2, y0: -1.3, y1: 1.3 },
    text: '0 ≤ r ≤ 1 + cos θ, −π ≤ θ ≤ π',
    area: 1.5 * Math.PI,
  },
  {
    id: 'petal',
    label: 'Rose petal',
    theta: [-Math.PI / 6, Math.PI / 6],
    rIn: () => 0,
    rOut: (t) => Math.max(0, Math.cos(3 * t)),
    box: { x0: 0, x1: 1, y0: -0.5, y1: 0.5 },
    text: '0 ≤ r ≤ cos 3θ, −π/6 ≤ θ ≤ π/6',
    area: Math.PI / 12,
  },
];

/** Is (x, y) inside the region? */
export function insideRegion(region: PolarRegion, x: number, y: number): boolean {
  const r = Math.hypot(x, y);
  let t = Math.atan2(y, x);
  const [t0, t1] = region.theta;
  // bring θ into [t0, t0 + 2π)
  while (t < t0) t += 2 * Math.PI;
  while (t >= t0 + 2 * Math.PI) t -= 2 * Math.PI;
  if (t > t1) return r === 0 && region.rIn(t0) === 0;
  return r >= region.rIn(t) && r <= region.rOut(t);
}

export interface PolarCell {
  t0: number;
  t1: number;
  r0: number;
  r1: number;
  /** ½(r₁² − r₀²)(θ₁ − θ₀) */
  area: number;
  /** the middle of the cell in polar coordinates */
  rm: number;
  tm: number;
}

/**
 * Cut the region into nθ wedges and each wedge into nr pieces of equal Δr,
 * using the inner and outer radii at the middle angle of the wedge.
 */
export function polarCells(region: PolarRegion, nr: number, nt: number): PolarCell[] {
  const [a, b] = region.theta;
  const dt = (b - a) / nt;
  const cells: PolarCell[] = [];
  for (let j = 0; j < nt; j++) {
    const t0 = a + j * dt;
    const t1 = t0 + dt;
    const tm = t0 + dt / 2;
    const lo = region.rIn(tm);
    const hi = region.rOut(tm);
    const dr = (hi - lo) / nr;
    if (!(dr > 0)) continue;
    for (let i = 0; i < nr; i++) {
      const r0 = lo + i * dr;
      const r1 = r0 + dr;
      cells.push({ t0, t1, r0, r1, area: 0.5 * (r1 * r1 - r0 * r0) * dt, rm: (r0 + r1) / 2, tm });
    }
  }
  return cells;
}

/** ∑ f(cell centre) · cell area: the polar Riemann sum for ∬ f dA = ∫∫ f r dr dθ. */
export function polarSum(f: Fn2, cells: readonly PolarCell[]): number {
  let sum = 0;
  for (const c of cells) sum += f(c.rm * Math.cos(c.tm), c.rm * Math.sin(c.tm)) * c.area;
  return sum;
}

/**
 * The Cartesian midpoint sum on an n × n grid over the region’s bounding box,
 * keeping the squares whose centres are inside: ∑ f · h², and how many squares.
 */
export function cartesianSum(f: Fn2, region: PolarRegion, n: number): { sum: number; count: number; hx: number; hy: number } {
  const { x0, x1, y0, y1 } = region.box;
  const hx = (x1 - x0) / n;
  const hy = (y1 - y0) / n;
  let sum = 0;
  let count = 0;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + 0.5) * hx;
      const y = y0 + (j + 0.5) * hy;
      if (!insideRegion(region, x, y)) continue;
      count++;
      sum += f(x, y);
    }
  return { sum: sum * hx * hy, count, hx, hy };
}

/** The exact integral ∫ (∫ f(r cos θ, r sin θ) r dr) dθ by adaptive quadrature. */
export function exactPolar(f: Fn2, region: PolarRegion): number {
  const [a, b] = region.theta;
  return integrate(
    (t) => {
      const c = Math.cos(t);
      const s = Math.sin(t);
      return integrate((r) => f(r * c, r * s) * r, region.rIn(t), region.rOut(t), 1e-11);
    },
    a,
    b,
    1e-9
  );
}
