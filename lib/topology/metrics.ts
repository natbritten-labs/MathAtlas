/**
 * Distances in the plane, their balls, the triangle inequality, and which pairs give the same
 * open sets.
 *
 * Two metrics d₁, d₂ on a set give the same topology exactly when, around every point x, every
 * d₁-ball contains a d₂-ball and every d₂-ball contains a d₁-ball. The largest d₂-ball around x
 * inside the d₁-ball of radius r has radius
 *
 *     s = inf { d₂(x, y) : d₁(x, y) ≥ r },
 *
 * which `innerRadius` estimates by sampling points y around x (directions every half degree plus
 * the directions to and from the hub, distances on a geometric scale down to 10⁻⁷). A sampled
 * infimum can only overestimate the true one, so a value at the sampling floor is reported as 0.
 */

export type P2 = readonly [number, number];

export const HUB: P2 = [0, 0];

const len = (v: P2) => Math.hypot(v[0], v[1]);
const minus = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]];
const same = (a: P2, b: P2) => a[0] === b[0] && a[1] === b[1];

/** a and b lie on one line through the hub (with a tolerance for points placed by hand). */
function collinearWithHub(a: P2, b: P2): boolean {
  const ra = minus(a, HUB);
  const rb = minus(b, HUB);
  return Math.abs(ra[0] * rb[1] - ra[1] * rb[0]) <= 1e-12 * Math.max(1, len(ra) * len(rb));
}

export type MetricId = 'euclidean' | 'taxicab' | 'max' | 'lp' | 'british-rail' | 'sncf' | 'discrete' | 'squared';

export interface PlaneMetric {
  id: MetricId;
  label: string;
  /** Whether it satisfies the axioms (for ℓᵖ this depends on p). */
  isMetric: (p: number) => boolean;
  d: (a: P2, b: P2, p: number) => number;
}

function lpNorm(v: P2, p: number): number {
  if (!Number.isFinite(p)) return Math.max(Math.abs(v[0]), Math.abs(v[1]));
  const m = Math.max(Math.abs(v[0]), Math.abs(v[1]));
  if (m === 0) return 0;
  return m * ((Math.abs(v[0]) / m) ** p + (Math.abs(v[1]) / m) ** p) ** (1 / p);
}

export const METRICS: PlaneMetric[] = [
  { id: 'euclidean', label: 'Euclidean', isMetric: () => true, d: (a, b) => len(minus(a, b)) },
  { id: 'taxicab', label: 'Taxicab', isMetric: () => true, d: (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) },
  { id: 'max', label: 'Maximum', isMetric: () => true, d: (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) },
  { id: 'lp', label: 'ℓᵖ', isMetric: (p) => p >= 1, d: (a, b, p) => lpNorm(minus(a, b), p) },
  {
    id: 'british-rail',
    label: 'British Rail',
    isMetric: () => true,
    d: (a, b) => (same(a, b) ? 0 : len(minus(a, HUB)) + len(minus(b, HUB))),
  },
  {
    id: 'sncf',
    label: 'SNCF',
    isMetric: () => true,
    d: (a, b) => (same(a, b) ? 0 : collinearWithHub(a, b) ? len(minus(a, b)) : len(minus(a, HUB)) + len(minus(b, HUB))),
  },
  { id: 'discrete', label: 'Discrete', isMetric: () => true, d: (a, b) => (same(a, b) ? 0 : 1) },
  { id: 'squared', label: 'Squared distance', isMetric: () => false, d: (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 },
];

export const metricById = (id: MetricId) => METRICS.find((m) => m.id === id)!;

/** Pieces that together make the open ball {y : d(c, y) < r}, for drawing. */
export type BallPiece =
  | { type: 'polygon'; points: P2[] }
  | { type: 'segment'; a: P2; b: P2 }
  | { type: 'point'; p: P2 }
  | { type: 'everything' };

function radialPolygon(c: P2, radiusAt: (u: P2) => number, steps = 360): P2[] {
  return Array.from({ length: steps }, (_, k) => {
    const t = (2 * Math.PI * k) / steps;
    const u: P2 = [Math.cos(t), Math.sin(t)];
    const rho = radiusAt(u);
    return [c[0] + rho * u[0], c[1] + rho * u[1]] as P2;
  });
}

export function ballPieces(id: MetricId, c: P2, r: number, p: number): BallPiece[] {
  if (r <= 0) return [];
  switch (id) {
    case 'euclidean':
    case 'taxicab':
    case 'max':
    case 'lp': {
      const m = metricById(id);
      return [{ type: 'polygon', points: radialPolygon(c, (u) => r / m.d([0, 0], u, p)) }];
    }
    case 'squared':
      return [{ type: 'polygon', points: radialPolygon(c, () => Math.sqrt(r)) }];
    case 'discrete':
      return r > 1 ? [{ type: 'everything' }] : [{ type: 'point', p: c }];
    case 'british-rail': {
      const toHub = len(minus(c, HUB));
      if (toHub === 0) return [{ type: 'polygon', points: radialPolygon(HUB, () => r) }];
      const out: BallPiece[] = [{ type: 'point', p: c }];
      if (r > toHub) out.push({ type: 'polygon', points: radialPolygon(HUB, () => r - toHub) });
      return out;
    }
    case 'sncf': {
      const v = minus(c, HUB);
      const toHub = len(v);
      if (toHub === 0) return [{ type: 'polygon', points: radialPolygon(HUB, () => r) }];
      const u: P2 = [v[0] / toHub, v[1] / toHub];
      // Along the line through c and the hub, the ball is the Euclidean interval of radius r.
      const out: BallPiece[] = [{ type: 'segment', a: [c[0] - r * u[0], c[1] - r * u[1]], b: [c[0] + r * u[0], c[1] + r * u[1]] }];
      if (r > toHub) out.push({ type: 'polygon', points: radialPolygon(HUB, () => r - toHub) });
      return out;
    }
  }
}

/** A deterministic pseudo-random generator (mulberry32), for reproducible searches. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Triangle {
  x: P2;
  y: P2;
  z: P2;
  /** d(x, z) − d(x, y) − d(y, z): positive means the triangle inequality fails. */
  excess: number;
  /** d(x, z) / (d(x, y) + d(y, z)). */
  ratio: number;
}

export function triangleOf(m: PlaneMetric, p: number, x: P2, y: P2, z: P2): Triangle {
  const direct = m.d(x, z, p);
  const via = m.d(x, y, p) + m.d(y, z, p);
  return { x, y, z, excess: direct - via, ratio: via > 0 ? direct / via : direct > 0 ? Infinity : 1 };
}

/**
 * Look for a triple breaking the triangle inequality: random triples in [−1, 1]², some structured
 * ones (collinear, along the axes, through the hub), then a short random hill-climb on the worst.
 */
export function searchViolation(m: PlaneMetric, p: number, seed = 1, tries = 3000): Triangle {
  const rand = rng(seed);
  const pt = (): P2 => [2 * rand() - 1, 2 * rand() - 1];
  const candidates: [P2, P2, P2][] = [
    [[0, 0], [1, 0], [1, 1]],
    [[0, 0], [0.5, 0], [1, 0]],
    [[-1, 0], [0, 0], [1, 0]],
    [[0.3, 0.4], [0, 0], [0.6, 0.8]],
  ];
  for (let k = 0; k < tries; k++) candidates.push([pt(), pt(), pt()]);
  let best = triangleOf(m, p, ...candidates[0]);
  for (const c of candidates) {
    const t = triangleOf(m, p, ...c);
    if (t.excess > best.excess) best = t;
  }
  let step = 0.2;
  for (let k = 0; k < 1500; k++) {
    const jitter = (q: P2): P2 => [q[0] + step * (2 * rand() - 1), q[1] + step * (2 * rand() - 1)];
    const t = triangleOf(m, p, jitter(best.x), jitter(best.y), jitter(best.z));
    if (t.excess > best.excess) best = t;
    if (k % 300 === 299) step /= 2;
  }
  return best;
}

const SAMPLING_FLOOR = 1e-6;

/** Unit directions every degree, plus the directions to and from the hub. */
function directionsAround(x: P2): P2[] {
  const dirs: P2[] = [];
  for (let k = 0; k < 360; k++) dirs.push([Math.cos((Math.PI * k) / 180), Math.sin((Math.PI * k) / 180)]);
  const toHub = minus(HUB, x);
  const h = len(toHub);
  if (h > 0) dirs.push([toHub[0] / h, toHub[1] / h], [-toHub[0] / h, -toHub[1] / h]);
  return dirs;
}

const RADII = Array.from({ length: 161 }, (_, k) => 1e-7 * 10 ** ((8 * k) / 160));

/**
 * The largest s with B₂(x, s) ⊆ B₁(x, r), estimated from samples: the least d₂(x, y) among sampled
 * y with d₁(x, y) ≥ r. Along each direction the distances run on a geometric scale from 10⁻⁷ to
 * 10, and the first crossing of d₁ = r is refined by bisection. Values below SAMPLING_FLOOR · r
 * are returned as 0: no ball fits. If no sampled y reaches d₁-distance r, returns Infinity.
 */
export function innerRadius(m1: PlaneMetric, m2: PlaneMetric, p: number, x: P2, r: number): number {
  let s = Infinity;
  const at = (u: P2, t: number): P2 => [x[0] + t * u[0], x[1] + t * u[1]];
  const consider = (y: P2) => {
    if (!same(y, x) && m1.d(x, y, p) >= r) s = Math.min(s, m2.d(x, y, p));
  };
  for (const u of directionsAround(x)) {
    let prev = 0;
    let refined = false;
    for (const t of RADII) {
      const y = at(u, t);
      if (!same(y, x) && m1.d(x, y, p) >= r) {
        if (!refined) {
          // Refine the first crossing along this ray.
          let lo = prev;
          let hi = t;
          for (let k = 0; k < 30; k++) {
            const mid = (lo + hi) / 2;
            if (mid > 0 && m1.d(x, at(u, mid), p) >= r) hi = mid;
            else lo = mid;
          }
          consider(at(u, hi));
          refined = true;
        }
        consider(y);
      }
      prev = t;
    }
  }
  consider(HUB);
  if (Number.isFinite(s) && s < SAMPLING_FLOOR * Math.max(r, 1e-3)) return 0;
  return s;
}

/** p-adic valuation of a non-zero integer. */
export function valuation(n: number, p: number): number {
  if (n === 0) return Infinity;
  let v = 0;
  let m = Math.abs(n);
  while (m % p === 0) {
    m /= p;
    v++;
  }
  return v;
}

/** The p-adic distance |a − b|ₚ = p^(−v), with v the number of times p divides a − b. */
export function padicDistance(a: number, b: number, p: number): number {
  return a === b ? 0 : p ** -valuation(a - b, p);
}

/** The integers in [0, n) within p-adic distance < r of c. */
export function padicBall(c: number, r: number, p: number, n: number): number[] {
  const out: number[] = [];
  for (let k = 0; k < n; k++) if (padicDistance(c, k, p) < r) out.push(k);
  return out;
}
