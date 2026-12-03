import { integrate, type Fn1 } from './numeric';

/**
 * Volumes by slicing: disks and washers, cylindrical shells, and solids with
 * known cross-sections. A plane region is described by a top and a bottom
 * curve over [a, b]; everything is computed numerically so that any region
 * can be used, and the tests check the classical closed forms.
 */

export interface PlaneRegion {
  top: Fn1;
  bottom: Fn1;
  a: number;
  b: number;
}

/**
 * Outer and inner radius of the washer at x when the region is revolved about
 * the horizontal line y = k. If the region straddles the axis the slice is a
 * full disk, whose radius is the farther edge.
 */
export function washerRadii(region: PlaneRegion, x: number, k: number): [number, number] {
  const p = region.top(x) - k;
  const q = region.bottom(x) - k;
  const R = Math.max(Math.abs(p), Math.abs(q));
  if (p * q <= 0) return [R, 0];
  return [R, Math.min(Math.abs(p), Math.abs(q))];
}

/** The exact volume π∫(R² − r²) dx about y = k, by adaptive quadrature. */
export function washerVolume(region: PlaneRegion, k: number): number {
  return (
    Math.PI *
    integrate(
      (x) => {
        const [R, r] = washerRadii(region, x, k);
        return R * R - r * r;
      },
      region.a,
      region.b,
      1e-11
    )
  );
}

/** N washers sampled at the midpoints of N equal slices, about y = k. */
export function washerSum(region: PlaneRegion, k: number, n: number): number {
  const dx = (region.b - region.a) / n;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const [R, r] = washerRadii(region, region.a + (i + 0.5) * dx, k);
    s += R * R - r * r;
  }
  return Math.PI * s * dx;
}

/**
 * The exact volume 2π∫|x − h|(top − bottom) dx of the region revolved about
 * the vertical line x = h, which must not cut through the region.
 */
export function shellVolume(region: PlaneRegion, h: number): number {
  return 2 * Math.PI * integrate((x) => Math.abs(x - h) * (region.top(x) - region.bottom(x)), region.a, region.b, 1e-11);
}

/**
 * N cylindrical shells about x = h. The shell over [xᵢ, xᵢ₊₁] has the height
 * at its midpoint, and its volume π(r₂² − r₁²)·height is exactly 2π·r·Δx·height
 * with r the midpoint radius.
 */
export function shellSum(region: PlaneRegion, h: number, n: number): number {
  const dx = (region.b - region.a) / n;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const x = region.a + (i + 0.5) * dx;
    s += Math.abs(x - h) * (region.top(x) - region.bottom(x));
  }
  return 2 * Math.PI * s * dx;
}

/** The lowest and highest points of the region, sampled. */
export function regionYRange(region: PlaneRegion, samples = 400): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i <= samples; i++) {
    const x = region.a + ((region.b - region.a) * i) / samples;
    lo = Math.min(lo, region.bottom(x));
    hi = Math.max(hi, region.top(x));
  }
  return [lo, hi];
}

/**
 * The horizontal cut of the region at height y, as a list of x-intervals.
 * Found by scanning and refining each crossing by bisection.
 */
export function regionCutAtHeight(region: PlaneRegion, y: number, samples = 300): [number, number][] {
  const inside = (x: number) => region.bottom(x) <= y && y <= region.top(x);
  const refine = (lo: number, hi: number) => {
    // inside(lo) !== inside(hi); return the crossing
    const want = inside(lo);
    for (let i = 0; i < 40; i++) {
      const m = (lo + hi) / 2;
      if (inside(m) === want) lo = m;
      else hi = m;
    }
    return (lo + hi) / 2;
  };
  const out: [number, number][] = [];
  const { a, b } = region;
  let prevX = a;
  let prevIn = inside(a);
  let start = prevIn ? a : NaN;
  for (let i = 1; i <= samples; i++) {
    const x = a + ((b - a) * i) / samples;
    const now = inside(x);
    if (now !== prevIn) {
      const c = refine(prevX, x);
      if (now) start = c;
      else out.push([start, c]);
    }
    prevX = x;
    prevIn = now;
  }
  if (prevIn) out.push([start, b]);
  return out;
}

/**
 * The same solid as `shellSum`, revolved about x = h, cut instead into N
 * horizontal washers. Each cut of the region is a union of x-intervals, and
 * each interval sweeps out an annulus. Returns the volume and the slices.
 */
export function horizontalWasherSum(
  region: PlaneRegion,
  h: number,
  n: number
): { volume: number; slices: { y: number; rings: [number, number][] }[]; dy: number } {
  const [lo, hi] = regionYRange(region);
  const dy = (hi - lo) / n;
  let volume = 0;
  const slices: { y: number; rings: [number, number][] }[] = [];
  for (let j = 0; j < n; j++) {
    const y = lo + (j + 0.5) * dy;
    const rings = regionCutAtHeight(region, y).map(([x0, x1]): [number, number] => {
      const r0 = Math.abs(x0 - h);
      const r1 = Math.abs(x1 - h);
      return [Math.min(r0, r1), Math.max(r0, r1)];
    });
    for (const [r, R] of rings) volume += Math.PI * (R * R - r * r) * dy;
    slices.push({ y, rings });
  }
  return { volume, slices, dy };
}

export type SectionShape = 'square' | 'triangle' | 'semicircle';

/** The area of a cross-section whose base, lying in the floor, has width w. */
export function sectionArea(shape: SectionShape, w: number): number {
  if (shape === 'square') return w * w;
  if (shape === 'triangle') return (Math.sqrt(3) / 4) * w * w;
  return (Math.PI * w * w) / 8;
}

/** Cavalieri’s volume ∫A(x) dx for cross-sections of the given shape over a base of width w(x). */
export function crossSectionVolume(width: Fn1, a: number, b: number, shape: SectionShape): number {
  return integrate((x) => sectionArea(shape, width(x)), a, b, 1e-11);
}

/** N slabs, each with the cross-section at its midpoint. */
export function crossSectionSum(width: Fn1, a: number, b: number, shape: SectionShape, n: number): number {
  const dx = (b - a) / n;
  let s = 0;
  for (let i = 0; i < n; i++) s += sectionArea(shape, width(a + (i + 0.5) * dx));
  return s * dx;
}

/** The disk cut from a hemisphere of radius R (flat side down) at height z. */
export function hemisphereSliceArea(R: number, z: number): number {
  return Math.PI * Math.max(0, R * R - z * z);
}

/**
 * The ring cut at height z from a cylinder of radius and height R with a cone
 * removed (apex at the bottom centre, base the cylinder’s top). Archimedes’
 * observation: this always equals the hemisphere’s slice.
 */
export function cylinderMinusConeSliceArea(R: number, z: number): number {
  const r = Math.min(R, Math.max(0, z));
  return Math.PI * (R * R - r * r);
}
