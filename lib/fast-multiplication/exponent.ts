/** Turning a scheme, or an approximate one, into a bound on ω, and the laser method's first steps. */

/** Products used by nesting a scheme of rank r for n₀ × n₀ blocks `levels` times. */
export const nestedProducts = (r: number, levels: number): number => r ** levels;

/** Solve f(t) = 0 for an increasing f on [lo, hi] by bisection. */
export function solveIncreasing(f: (t: number) => number, lo: number, hi: number): number {
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Schönhage's τ-theorem for a sum of independent products: if the volumes of the pieces are V₁, V₂, … and they
 * come together (border rank) with R products, then ω ≤ 3τ where Σ Vᵢ^τ = R.
 */
export function tauBound(volumes: readonly number[], products: number): number {
  return 3 * solveIncreasing((t) => volumes.reduce((s, v) => s + v ** t, 0) - products, 0, 1);
}

/** The example above with k·n + 1 products: volumes k·n (a k × 1 by 1 × n product) and (k − 1)(n − 1). */
export const schonhageBound = (k: number, n: number) => tauBound([k * n, (k - 1) * (n - 1)], k * n + 1);

/** Coppersmith and Winograd's easy construction: ω ≤ log_q(4(q + 2)³/27). */
export const easyLaser = (q: number): number => Math.log((4 * (q + 2) ** 3) / 27) / Math.log(q);

const entropy = (p: readonly number[]) => -p.reduce((s, x) => (x > 0 ? s + x * Math.log(x) : s), 0);

/**
 * The full construction at its first level: the three kinds of pieces that hold a q-sized product each get
 * share α, the three corner pieces share β, with 3α + 3β = 1. The method keeps about e^{N·H} independent
 * copies, so (q + 2) ≥ e^{H(α + 2β, 2α, β)}·q^{ωα}, which bounds ω for every α.
 */
export function laserAt(q: number, alpha: number): number {
  const beta = 1 / 3 - alpha;
  return (Math.log(q + 2) - entropy([alpha + 2 * beta, 2 * alpha, beta])) / (alpha * Math.log(q));
}
export function bestLaser(q: number): { alpha: number; omega: number } {
  let best = { alpha: 1 / 3, omega: laserAt(q, 1 / 3) };
  for (let i = 1; i <= 3000; i++) {
    const alpha = (i / 3000) * (1 / 3);
    const omega = laserAt(q, alpha);
    if (omega < best.omega) best = { alpha, omega };
  }
  return best;
}

/** Is a set of whole numbers free of three-term arithmetic progressions? */
export function progressionFree(set: readonly number[]): boolean {
  const has = new Set(set);
  for (let i = 0; i < set.length; i++)
    for (let j = 0; j < set.length; j++) if (set[i] < set[j] && has.has(2 * set[j] - set[i])) return false;
  return true;
}

/** Numbers below n whose base-3 digits are all 0 or 1: the greedy choice, and free of progressions. */
export const ternaryFree = (n: number): number[] =>
  Array.from({ length: n }, (_, i) => i).filter((i) => !i.toString(3).includes('2'));

/** The largest progression-free subset of 0 … n − 1, by search (fine up to about 60). */
export function largestFree(n: number): number[] {
  let best: number[] = [];
  const chosen: number[] = [];
  const blocked = new Uint8Array(2 * n);
  const go = (next: number) => {
    if (chosen.length + (n - next) <= best.length) return;
    if (next === n) {
      best = chosen.slice();
      return;
    }
    if (!blocked[next]) {
      const added: number[] = [];
      for (const a of chosen) {
        const c = 2 * next - a;
        if (c < n && !blocked[c]) {
          blocked[c] = 1;
          added.push(c);
        }
      }
      chosen.push(next);
      go(next + 1);
      chosen.pop();
      for (const c of added) blocked[c] = 0;
    }
    go(next + 1);
  };
  go(0);
  return best;
}

/**
 * Behrend (1946): numbers whose digits in base 2d − 1 are all below d and whose digit vectors lie on one
 * sphere. Points on a sphere can't have one exactly midway between two others, so the set is progression-free.
 * Returns the biggest such sphere among numbers with `k` digits.
 */
export function behrend(d: number, k: number): number[] {
  const base = 2 * d - 1;
  const spheres = new Map<number, number[]>();
  const total = d ** k;
  for (let i = 0; i < total; i++) {
    let [x, value, r, p] = [i, 0, 0, 1];
    for (let t = 0; t < k; t++, p *= base, x = Math.floor(x / d)) {
      const digit = x % d;
      value += digit * p;
      r += digit * digit;
    }
    const list = spheres.get(r) ?? [];
    list.push(value);
    spheres.set(r, list);
  }
  return [...spheres.values()].reduce((a, b) => (b.length > a.length ? b : a), []).sort((a, b) => a - b);
}

/**
 * The exponent of n^a × n^b by n^b × n^c products, as claimed with a Lean proof by OpenAI on 24 November 2026
 * (not yet refereed): with the weights in decreasing order x ≥ y ≥ z,
 * ω(a, b, c) = x + y + max(0, (x + y)z − xy)² / (4xyz).
 */
export function claimedRectangular(a: number, b: number, c: number): number {
  const [x, y, z] = [a, b, c].sort((p, q) => q - p);
  const extra = Math.max(0, (x + y) * z - x * y);
  return extra ? x + y + extra ** 2 / (4 * x * y * z) : x + y;
}
