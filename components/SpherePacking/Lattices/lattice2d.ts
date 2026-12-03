/**
 * Two-dimensional lattice arithmetic shared by the lattice workshop demos.
 *
 * A lattice here is the set { m·v1 + n·v2 : m, n ∈ ℤ } for a basis (v1, v2).
 * Everything the demos display — determinant, minimum distance, kissing
 * number, Voronoi cell — is a property of that *set*, never of the particular
 * pair of vectors used to name it, and the functions below are written so the
 * numbers come out identical under any change of basis.
 */

export interface Vec2 {
  x: number;
  y: number;
}

export interface Basis {
  v1: Vec2;
  v2: Vec2;
}

/** A lattice point together with the integer coordinates that produced it. */
interface LatticePoint {
  x: number;
  y: number;
  m: number;
  n: number;
}

/**
 * Below this the basis is treated as degenerate: the two vectors are close
 * enough to parallel that the "lattice" has collapsed onto a line and every
 * derived quantity blows up.
 */
export const MIN_DETERMINANT = 0.04;

export const add = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x + b.x, y: a.y + b.y });
const sub = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x - b.x, y: a.y - b.y });
export const scale = (a: Vec2, k: number): Vec2 => ({ x: a.x * k, y: a.y * k });
const dot = (a: Vec2, b: Vec2): number => a.x * b.x + a.y * b.y;
const lenSq = (a: Vec2): number => a.x * a.x + a.y * a.y;
export const len = (a: Vec2): number => Math.hypot(a.x, a.y);

/** Signed area of the fundamental parallelogram. */
export function determinant(basis: Basis): number {
  return basis.v1.x * basis.v2.y - basis.v1.y * basis.v2.x;
}

/** The lattice combination m·v1 + n·v2. */
export function combine(basis: Basis, m: number, n: number): Vec2 {
  return {
    x: m * basis.v1.x + n * basis.v2.x,
    y: m * basis.v1.y + n * basis.v2.y,
  };
}

/**
 * Lagrange–Gauss reduction: the two-dimensional case of lattice reduction, and
 * one of the few places in the subject where the answer is exact and the
 * algorithm is three lines long. It returns the shortest basis of the same
 * lattice, so `v1` is a shortest nonzero vector.
 */
export function reduceBasis(basis: Basis): Basis {
  let a = { ...basis.v1 };
  let b = { ...basis.v2 };
  if (lenSq(a) === 0 || lenSq(b) === 0) return { v1: a, v2: b };
  if (lenSq(a) > lenSq(b)) [a, b] = [b, a];

  for (let guard = 0; guard < 64; guard++) {
    const aa = lenSq(a);
    if (aa === 0) break;
    const mu = Math.round(dot(a, b) / aa);
    b = sub(b, scale(a, mu));
    if (lenSq(b) >= aa) break;
    [a, b] = [b, a];
  }
  return { v1: a, v2: b };
}

/**
 * Distance between the two closest lattice points, which is the same as the
 * length of the shortest nonzero lattice vector. Spheres of half this radius
 * are the largest that fit without overlapping.
 */
export function minimumDistance(basis: Basis): number {
  const reduced = reduceBasis(basis);
  let best = Number.POSITIVE_INFINITY;
  for (let m = -2; m <= 2; m++) {
    for (let n = -2; n <= 2; n++) {
      if (m === 0 && n === 0) continue;
      const d = lenSq(combine(reduced, m, n));
      if (d > 1e-12 && d < best) best = d;
    }
  }
  return Number.isFinite(best) ? Math.sqrt(best) : 0;
}

/**
 * How many lattice points sit at exactly the minimum distance — the kissing
 * number of the packing. In the plane it is 2, 4 or 6, and only the hexagonal
 * lattice reaches 6. The tolerance is relative, so hitting 4 or 6 by dragging
 * is possible without pixel-perfect aim.
 */
export function kissingNumber(basis: Basis, tolerance = 0.005): number {
  const reduced = reduceBasis(basis);
  const minDist = minimumDistance(basis);
  if (minDist <= 0) return 0;
  const ceiling = minDist * (1 + tolerance);
  let count = 0;
  for (let m = -2; m <= 2; m++) {
    for (let n = -2; n <= 2; n++) {
      if (m === 0 && n === 0) continue;
      if (len(combine(reduced, m, n)) <= ceiling) count++;
    }
  }
  return count;
}

/**
 * The nearest nonzero lattice vectors, sorted by length. These are the only
 * neighbours that can contribute a face to the Voronoi cell.
 */
function nearestVectors(basis: Basis, howMany = 18): Vec2[] {
  const reduced = reduceBasis(basis);
  const out: Vec2[] = [];
  for (let m = -3; m <= 3; m++) {
    for (let n = -3; n <= 3; n++) {
      if (m === 0 && n === 0) continue;
      const v = combine(reduced, m, n);
      if (lenSq(v) > 1e-12) out.push(v);
    }
  }
  out.sort((p, q) => lenSq(p) - lenSq(q));
  return out.slice(0, howMany);
}

/**
 * Every lattice point falling inside an axis-aligned rectangle centred on the
 * origin. The integer ranges come from inverting the basis and mapping the
 * rectangle's corners, so a wildly sheared basis costs no extra work and
 * misses nothing.
 */
export function latticePointsInRect(
  basis: Basis,
  halfWidth: number,
  halfHeight: number,
  pad = 0,
): LatticePoint[] {
  const d = determinant(basis);
  if (Math.abs(d) < 1e-9) return [{ x: 0, y: 0, m: 0, n: 0 }];

  const w = halfWidth + pad;
  const h = halfHeight + pad;
  const corners: Array<[number, number]> = [
    [-w, -h],
    [w, -h],
    [w, h],
    [-w, h],
  ];

  let mMin = Infinity;
  let mMax = -Infinity;
  let nMin = Infinity;
  let nMax = -Infinity;
  for (const [cx, cy] of corners) {
    const m = (basis.v2.y * cx - basis.v2.x * cy) / d;
    const n = (-basis.v1.y * cx + basis.v1.x * cy) / d;
    mMin = Math.min(mMin, m);
    mMax = Math.max(mMax, m);
    nMin = Math.min(nMin, n);
    nMax = Math.max(nMax, n);
  }

  const m0 = Math.floor(mMin) - 1;
  const m1 = Math.ceil(mMax) + 1;
  const n0 = Math.floor(nMin) - 1;
  const n1 = Math.ceil(nMax) + 1;

  // A pathological basis could ask for millions of points; cap the work.
  if ((m1 - m0) * (n1 - n0) > 40000) return [{ x: 0, y: 0, m: 0, n: 0 }];

  const points: LatticePoint[] = [];
  for (let m = m0; m <= m1; m++) {
    for (let n = n0; n <= n1; n++) {
      const p = combine(basis, m, n);
      if (Math.abs(p.x) <= w && Math.abs(p.y) <= h) {
        points.push({ x: p.x, y: p.y, m, n });
      }
    }
  }
  return points;
}

/**
 * The theta function of the lattice, normalised by its determinant so the
 * value depends only on shape and not on scale:
 *
 *     Θ(L) = Σ exp(−π·|v|² / |det L|)   over nonzero lattice vectors v
 *
 * Montgomery proved in 1988 that the hexagonal lattice is the unique minimiser
 * of this quantity among all planar lattices of a given determinant, for every
 * positive parameter at once. That makes it the ideal thing to descend: it is
 * smooth (unlike the minimum distance, which is a min of norms and has
 * corners), and its bottom is exactly the packing we are hunting for.
 */
function thetaEnergy(basis: Basis): number {
  const d = Math.abs(determinant(basis));
  if (d < 1e-6) return Number.POSITIVE_INFINITY;
  let sum = 0;
  for (let m = -4; m <= 4; m++) {
    for (let n = -4; n <= 4; n++) {
      if (m === 0 && n === 0) continue;
      sum += Math.exp((-Math.PI * lenSq(combine(basis, m, n))) / d);
    }
  }
  return sum;
}

/** Rescale a basis so its determinant has the requested magnitude. */
function normaliseDeterminant(basis: Basis, target: number): Basis {
  const d = Math.abs(determinant(basis));
  if (d < 1e-9) return basis;
  const k = Math.sqrt(target / d);
  return { v1: scale(basis.v1, k), v2: scale(basis.v2, k) };
}

function fromParams(p: number[]): Basis {
  return { v1: { x: p[0], y: p[1] }, v2: { x: p[2], y: p[3] } };
}

/**
 * One step of steepest descent on the theta energy, with a short line search
 * so the step shrinks automatically as the optimum is approached. The
 * determinant is restored afterwards, so the lattice changes shape on screen
 * without changing size.
 *
 * Returns `null` when no step improves the energy — the signal that the
 * descent has arrived.
 */
export function descendTowardHexagonal(basis: Basis, maxStep = 0.008): Basis | null {
  const target = Math.abs(determinant(basis));
  if (target < 1e-6) return null;

  const params = [basis.v1.x, basis.v1.y, basis.v2.x, basis.v2.y];
  const scaleUnit = Math.sqrt(target);
  const h = 1e-4 * scaleUnit;
  const base = thetaEnergy(basis);
  if (!Number.isFinite(base)) return null;

  const gradient = params.map((_, i) => {
    const forward = params.slice();
    const backward = params.slice();
    forward[i] += h;
    backward[i] -= h;
    return (thetaEnergy(fromParams(forward)) - thetaEnergy(fromParams(backward))) / (2 * h);
  });

  const gNorm = Math.hypot(...gradient);
  if (!Number.isFinite(gNorm) || gNorm < 1e-12) return null;

  for (const fraction of [1, 0.5, 0.25, 0.1, 0.04, 0.015]) {
    const step = (fraction * maxStep * scaleUnit) / gNorm;
    const trial = normaliseDeterminant(
      fromParams(params.map((p, i) => p - step * gradient[i])),
      target,
    );
    if (thetaEnergy(trial) < base - 1e-12) return trial;
  }
  return null;
}

/** A small random shake, used to break the perfect symmetry of the square. */
export function jitter(basis: Basis, amount: number, random: () => number = Math.random): Basis {
  const s = Math.sqrt(Math.abs(determinant(basis))) * amount;
  return {
    v1: { x: basis.v1.x + (random() - 0.5) * s, y: basis.v1.y + (random() - 0.5) * s },
    v2: { x: basis.v2.x + (random() - 0.5) * s, y: basis.v2.y + (random() - 0.5) * s },
  };
}

/**
 * Clip a convex polygon to the half-plane { p : p·normal ≤ offset }.
 * Sutherland–Hodgman, one edge at a time.
 */
function clipHalfPlane(polygon: Vec2[], normal: Vec2, offset: number): Vec2[] {
  if (polygon.length === 0) return polygon;
  const out: Vec2[] = [];
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    const da = dot(a, normal) - offset;
    const db = dot(b, normal) - offset;
    if (da <= 0) out.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      const t = da / (da - db);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  return out;
}

/**
 * The Voronoi cell of the origin: every point closer to the origin than to any
 * other lattice point. For a lattice this is exactly the intersection of the
 * half-planes p·v ≤ |v|²/2, one per nearby lattice vector v — no general
 * Voronoi machinery required, and the result is exact.
 */
export function voronoiCell(basis: Basis, extent = 40): Vec2[] {
  let polygon: Vec2[] = [
    { x: -extent, y: -extent },
    { x: extent, y: -extent },
    { x: extent, y: extent },
    { x: -extent, y: extent },
  ];
  for (const v of nearestVectors(basis)) {
    polygon = clipHalfPlane(polygon, v, lenSq(v) / 2);
    if (polygon.length === 0) break;
  }
  return polygon;
}

/** Area of a simple polygon, by the shoelace formula. */
export function polygonArea(polygon: Vec2[]): number {
  let sum = 0;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) / 2;
}

/** Named starting points used by the presets in several demos. */
export const PRESET_BASES: Record<'square' | 'hexagonal' | 'skewed', Basis> = {
  square: { v1: { x: 1, y: 0 }, v2: { x: 0, y: 1 } },
  hexagonal: { v1: { x: 1, y: 0 }, v2: { x: 0.5, y: Math.sqrt(3) / 2 } },
  skewed: { v1: { x: 1.45, y: 0 }, v2: { x: 0.24, y: 0.56 } },
};
