/**
 * Erdős's unit distance problem: how many pairs among n points in the plane
 * can be exactly distance 1 apart?
 *
 * Bounds, with u(n) the maximum:
 *   n^{1 + c/log log n} ≤ u(n)       Erdős 1946, from a scaled square grid
 *   u(n) ≤ O(n^{4/3})                Spencer, Szemerédi and Trotter 1984
 * Erdős conjectured the grid was essentially optimal: u(n) ≤ n^{1+o(1)}.
 * In May 2026 an OpenAI model produced a counterexample with u(n) ≥ n^{1+δ}
 * for some fixed δ > 0, which OpenAI researchers Mark Sellke and Mehtaab
 * Sawhney asked outside mathematicians to check; Will Sawin pushed the
 * exponent to 1.014 within days.
 */

export interface Pt {
  x: number;
  y: number;
}

/** All integer vectors (a, b) with a² + b² = m. */
export function latticeVectors(m: number): [number, number][] {
  const out: [number, number][] = [];
  const r = Math.floor(Math.sqrt(m));
  for (let a = -r; a <= r; a++) {
    const b2 = m - a * a;
    const b = Math.round(Math.sqrt(b2));
    if (b * b === b2) {
      out.push([a, b]);
      if (b !== 0) out.push([a, -b]);
    }
  }
  return out;
}

/** r₂(m): the number of ways to write m as a sum of two squares, signs and order counted. */
export function r2(m: number): number {
  return latticeVectors(m).length;
}

/**
 * Unordered pairs in the L×L grid at distance exactly √m. Rescale the grid by
 * 1/√m and these become unit distances.
 */
export function gridPairCount(L: number, m: number): number {
  let total = 0;
  for (const [a, b] of latticeVectors(m)) {
    const w = L - Math.abs(a);
    const h = L - Math.abs(b);
    if (w > 0 && h > 0) total += w * h;
  }
  return total / 2;
}

/** The pairs themselves, as index pairs into the row-major grid. */
export function gridPairs(L: number, m: number): [number, number][] {
  const pairs: [number, number][] = [];
  for (const [a, b] of latticeVectors(m)) {
    // Each unordered pair once: keep vectors pointing into the upper half-plane.
    if (b < 0 || (b === 0 && a < 0)) continue;
    for (let y = 0; y + b < L; y++)
      for (let x = Math.max(0, -a); x < L && x + a < L && x + a >= 0; x++)
        pairs.push([y * L + x, (y + b) * L + (x + a)]);
  }
  return pairs;
}

/** The m ≤ limit whose distance occurs most often in the L×L grid. */
export function bestGridDistance(L: number, limit: number): { m: number; pairs: number } {
  let best = { m: 1, pairs: gridPairCount(L, 1) };
  for (let m = 2; m <= limit; m++) {
    const p = gridPairCount(L, m);
    if (p > best.pairs) best = { m, pairs: p };
  }
  return best;
}

/** Exponent e with pairs = n^e. */
export function exponent(n: number, pairs: number): number {
  return n > 1 && pairs > 0 ? Math.log(pairs) / Math.log(n) : 0;
}

/**
 * Sums of unit vectors: every point Σ ε_i·u_i with ε_i ∈ {0, …, w−1} and u_i
 * the unit vector at angle θ_i. This is a window of a k-dimensional lattice,
 * projected to the plane. Points that land on top of each other are merged.
 */
export function minkowskiWindow(angles: number[], width: number): Pt[] {
  let pts: Pt[] = [{ x: 0, y: 0 }];
  for (const theta of angles) {
    const ux = Math.cos(theta);
    const uy = Math.sin(theta);
    const next: Pt[] = [];
    for (const p of pts) for (let e = 0; e < width; e++) next.push({ x: p.x + e * ux, y: p.y + e * uy });
    pts = dedupe(next);
  }
  return pts;
}

const EPS = 1e-7;

function cellKey(x: number, y: number) {
  return `${x},${y}`;
}

/** Merge points closer than 1e-7. */
function dedupe(points: Pt[]): Pt[] {
  const grid = new Map<string, Pt[]>();
  const out: Pt[] = [];
  for (const p of points) {
    const cx = Math.round(p.x / 1e-4);
    const cy = Math.round(p.y / 1e-4);
    let dup = false;
    for (let dx = -1; dx <= 1 && !dup; dx++)
      for (let dy = -1; dy <= 1 && !dup; dy++) {
        const bucket = grid.get(cellKey(cx + dx, cy + dy));
        if (bucket?.some((q) => Math.abs(q.x - p.x) < EPS && Math.abs(q.y - p.y) < EPS)) dup = true;
      }
    if (!dup) {
      out.push(p);
      const k = cellKey(cx, cy);
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k)!.push(p);
    }
  }
  return out;
}

/** Every pair at distance 1 (to within 1e-7), by bucketing into unit cells. */
export function unitPairs(points: Pt[]): [number, number][] {
  const buckets = new Map<string, number[]>();
  points.forEach((p, i) => {
    const k = cellKey(Math.floor(p.x), Math.floor(p.y));
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k)!.push(i);
  });
  const pairs: [number, number][] = [];
  points.forEach((p, i) => {
    const cx = Math.floor(p.x);
    const cy = Math.floor(p.y);
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++) {
        const bucket = buckets.get(cellKey(cx + dx, cy + dy));
        if (!bucket) continue;
        for (const j of bucket) {
          if (j <= i) continue;
          const d = Math.hypot(points[j].x - p.x, points[j].y - p.y);
          if (Math.abs(d - 1) < EPS) pairs.push([i, j]);
        }
      }
  });
  return pairs;
}

/** Milestones on the exponent axis, for the ruler demo. */
export interface Milestone {
  year: number;
  who: string;
  exponent: number;
  kind: 'lower' | 'upper' | 'conjecture';
  note: string;
}

export const UNIT_DISTANCE_MILESTONES: Milestone[] = [
  {
    year: 1946,
    who: 'Erdős',
    exponent: 1,
    kind: 'conjecture',
    note: 'Grid gives n^{1+c/log log n}; conjectured that nothing beats n^{1+ε} for every ε',
  },
  {
    year: 1984,
    who: 'Spencer, Szemerédi, Trotter',
    exponent: 4 / 3,
    kind: 'upper',
    note: 'No configuration of n points can have more than a constant times n^{4/3}',
  },
  {
    year: 2026,
    who: 'OpenAI model',
    exponent: 1 + 6.24e-38,
    kind: 'lower',
    note: 'A fixed δ > 0 with n^{1+δ}; the digested human version computes δ ≈ 6 × 10⁻³⁸',
  },
  {
    year: 2026,
    who: 'Sawin',
    exponent: 1.014,
    kind: 'lower',
    note: 'Optimised number fields push the exponent past 1.014',
  },
];
