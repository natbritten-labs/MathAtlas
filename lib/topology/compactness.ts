/**
 * Compactness on the real line, computed.
 *
 *  - Open covers by intervals: what a family leaves uncovered, and a greedy search for a finite
 *    subcover. On an interval of the line the greedy rule (from the left, always take the member
 *    reaching furthest right among those containing the current point) finds a finite subcover
 *    whenever one exists, and its failure is a certificate that none does.
 *  - The Lebesgue number of a cover of [a, b].
 *  - Bolzano–Weierstrass: bisection that keeps the half holding more of the remaining terms.
 *  - Extreme values of a piecewise linear function on an interval with or without its endpoints.
 */

export interface OpenInterval {
  lo: number;
  hi: number;
}

export interface Space {
  lo: number;
  hi: number;
  loClosed: boolean;
  hiClosed: boolean;
}

export interface Gap {
  lo: number;
  hi: number;
  loClosed: boolean;
  hiClosed: boolean;
}

const inside = (u: OpenInterval, x: number) => u.lo < x && x < u.hi;

/** The parts of the space no member of the family covers. */
export function uncovered(space: Space, cover: OpenInterval[]): Gap[] {
  // Merge the open intervals into disjoint open intervals.
  const sorted = cover.filter((u) => u.lo < u.hi).slice().sort((a, b) => a.lo - b.lo);
  const merged: OpenInterval[] = [];
  for (const u of sorted) {
    const last = merged[merged.length - 1];
    if (last && u.lo < last.hi) last.hi = Math.max(last.hi, u.hi);
    else merged.push({ ...u });
  }
  const gaps: Gap[] = [];
  const push = (g: Gap) => {
    if (g.hi > g.lo || (g.hi === g.lo && g.loClosed && g.hiClosed)) gaps.push(g);
  };
  // cur is the left end of the part not yet accounted for; curClosed says whether cur itself is
  // in the space and uncovered.
  let cur = space.lo;
  let curClosed = space.loClosed;
  for (const u of merged) {
    if (cur > space.hi) break;
    if (u.hi <= cur) continue;
    if (u.lo >= cur) {
      // u.lo is not in u; it is uncovered if it lies in the space.
      const hiClosed = u.lo > space.hi ? space.hiClosed : u.lo < space.hi || space.hiClosed;
      push({ lo: cur, hi: Math.min(u.lo, space.hi), loClosed: curClosed, hiClosed });
    }
    cur = u.hi;
    curClosed = true; // the right end of an open interval is not in it
  }
  if (cur < space.hi || (cur === space.hi && curClosed && space.hiClosed)) push({ lo: cur, hi: space.hi, loClosed: curClosed, hiClosed: space.hiClosed });
  return gaps;
}

export interface SubcoverResult {
  /** Indices into the cover of the members chosen, left to right. */
  chosen: number[];
  /** True when the chosen members cover the space. */
  covers: boolean;
  /** Where the greedy walk got stuck, if it did. */
  stuckAt: number | null;
  /** Why it got stuck. */
  reason: 'covered' | 'gap' | 'left-end' | 'right-end' | 'unbounded';
}

/**
 * Greedy finite subcover. At an open left end a, it needs a member with lo ≤ a (else every finite
 * subfamily misses (a, min lo]); at a closed end, one containing a. It then repeatedly takes, among
 * members containing the right end reached so far, the one reaching furthest. At an open right end
 * b it needs a member with hi ≥ b.
 */
export function greedySubcover(space: Space, cover: OpenInterval[], maxSteps = 10_000): SubcoverResult {
  if (!Number.isFinite(space.lo) || !Number.isFinite(space.hi)) {
    const left = cover.findIndex((u) => u.lo === -Infinity && (u.hi === Infinity || u.hi > space.lo));
    const right = cover.findIndex((u) => u.hi === Infinity);
    if (!Number.isFinite(space.lo) && left < 0) return { chosen: [], covers: false, stuckAt: null, reason: 'unbounded' };
    if (!Number.isFinite(space.hi) && right < 0) return { chosen: [], covers: false, stuckAt: null, reason: 'unbounded' };
  }
  const startOk = (u: OpenInterval) => (space.loClosed ? inside(u, space.lo) : u.lo <= space.lo && u.hi > space.lo);
  const reach = (i: number) => cover[i].hi;
  let first = -1;
  cover.forEach((u, i) => {
    if (startOk(u) && (first < 0 || reach(i) > reach(first))) first = i;
  });
  if (first < 0) return { chosen: [], covers: false, stuckAt: space.lo, reason: 'left-end' };
  const chosen = [first];
  let right = cover[first].hi;
  const done = () => right > space.hi || (right === space.hi && !space.hiClosed);
  for (let step = 0; step < maxSteps && !done(); step++) {
    let next = -1;
    cover.forEach((u, i) => {
      if (inside(u, right) && (next < 0 || reach(i) > reach(next))) next = i;
    });
    if (next < 0 || cover[next].hi <= right) {
      const atEnd = right === space.hi;
      return { chosen, covers: false, stuckAt: right, reason: atEnd ? 'right-end' : 'gap' };
    }
    chosen.push(next);
    right = cover[next].hi;
  }
  return { chosen, covers: done(), stuckAt: done() ? null : right, reason: done() ? 'covered' : 'gap' };
}

/**
 * The Lebesgue number of a cover of [a, b]: the largest δ such that every subinterval of length
 * less than δ lies inside one member. For a left end s, the best member containing s reaches
 * R(s) = max { hi : lo < s < hi }, and intervals from s of length up to R(s) − s fit (all of them if
 * R(s) > b). R is a step function, so R(s) − s is least just before a point c where R changes, an
 * endpoint of some member or b itself, where it tends to max { hi : lo < c ≤ hi } − c.
 * Returns 0 if the family does not cover [a, b], Infinity if one member contains all of [a, b].
 */
export function lebesgueNumber(a: number, b: number, cover: OpenInterval[]): number {
  if (uncovered({ lo: a, hi: b, loClosed: true, hiClosed: true }, cover).length) return 0;
  const candidates = new Set<number>([b]);
  for (const u of cover) for (const c of [u.lo, u.hi]) if (c > a && c <= b) candidates.add(c);
  let worst = Infinity;
  for (const c of candidates) {
    let best = -Infinity;
    for (const u of cover) if (u.lo < c && c <= u.hi) best = Math.max(best, u.hi);
    if (best > b) continue;
    worst = Math.min(worst, best - c);
  }
  return Math.max(0, worst);
}

/* ---------- Bolzano–Weierstrass ---------- */

export interface SequenceSpec {
  id: string;
  label: string;
  term: (n: number) => number;
  /** A bound M with every term in [−M, M]. */
  bound: number;
  /** Synthetic data is labelled as such. */
  synthetic?: boolean;
}

function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const RANDOM_TERMS = (() => {
  const r = seeded(20261211);
  return Array.from({ length: 20000 }, () => 2 * r() - 1);
})();

export const SEQUENCES: SequenceSpec[] = [
  { id: 'sin', label: 'sin n', term: (n) => Math.sin(n), bound: 1 },
  { id: 'alternating', label: '(−1)ⁿ + 1/n', term: (n) => (n % 2 === 0 ? 1 : -1) + 1 / n, bound: 2 },
  { id: 'sqrt2', label: 'n√2 mod 1', term: (n) => n * Math.SQRT2 - Math.floor(n * Math.SQRT2), bound: 1 },
  { id: 'random', label: 'Random (synthetic)', term: (n) => RANDOM_TERMS[(n - 1) % RANDOM_TERMS.length], bound: 1, synthetic: true },
];

export interface BWStep {
  lo: number;
  hi: number;
  /** Index of the subsequence term chosen in [lo, hi]. */
  index: number;
  value: number;
  /** Terms after the previous chosen index lying in [lo, hi], among the first N. */
  remaining: number;
}

/**
 * Bisection on the first N terms (indices 1…N). Starting from [−M, M], keep the closed half that
 * contains more terms after the last chosen index (the left on a tie), and choose the first such
 * term as the next member of the subsequence. Stops after maxSteps or when a half is empty.
 */
export function bolzanoWeierstrass(seq: SequenceSpec, N: number, maxSteps = 16): BWStep[] {
  const terms = Array.from({ length: N }, (_, i) => seq.term(i + 1));
  let lo = -seq.bound;
  let hi = seq.bound;
  let last = 0;
  const steps: BWStep[] = [];
  for (let s = 0; s < maxSteps; s++) {
    const mid = (lo + hi) / 2;
    let left = 0;
    let right = 0;
    for (let i = last; i < N; i++) {
      if (terms[i] >= lo && terms[i] <= mid) left++;
      if (terms[i] >= mid && terms[i] <= hi) right++;
    }
    if (left === 0 && right === 0) break;
    if (left >= right) hi = mid;
    else lo = mid;
    let index = -1;
    for (let i = last; i < N; i++) {
      if (terms[i] >= lo && terms[i] <= hi) {
        index = i;
        break;
      }
    }
    if (index < 0) break;
    steps.push({ lo, hi, index: index + 1, value: terms[index], remaining: Math.max(left, right) });
    last = index + 1;
  }
  return steps;
}

/* ---------- Extreme values ---------- */

export interface Extremes {
  sup: number;
  inf: number;
  /** Where the supremum is attained, or null if it is only approached. */
  supAt: number | null;
  infAt: number | null;
}

/**
 * Supremum and infimum of the piecewise linear function through (xs, ys) on the interval from
 * xs[0] to the last x, with or without its endpoints, optionally with the value at one knot
 * replaced (a removable jump). Exact: the extremes of a piecewise linear function are at knots, and
 * a value is attained only at a point that belongs to the domain and takes that value.
 */
export function extremes(xs: number[], ys: number[], loClosed: boolean, hiClosed: boolean, override?: { index: number; y: number }): Extremes {
  const n = xs.length;
  const attained: { x: number; y: number }[] = [];
  const approached: number[] = [];
  for (let i = 0; i < n; i++) {
    const inDomain = (i > 0 && i < n - 1) || (i === 0 && loClosed) || (i === n - 1 && hiClosed);
    if (override && override.index === i) {
      approached.push(ys[i]);
      if (inDomain) attained.push({ x: xs[i], y: override.y });
    } else if (inDomain) attained.push({ x: xs[i], y: ys[i] });
    else approached.push(ys[i]);
  }
  const all = [...attained.map((a) => a.y), ...approached];
  const sup = Math.max(...all);
  const inf = Math.min(...all);
  const eps = 1e-12;
  const supHit = attained.find((a) => Math.abs(a.y - sup) <= eps);
  const infHit = attained.find((a) => Math.abs(a.y - inf) <= eps);
  return { sup, inf, supAt: supHit ? supHit.x : null, infAt: infHit ? infHit.x : null };
}
