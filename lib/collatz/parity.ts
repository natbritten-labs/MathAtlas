/**
 * Parity vectors of the shortcut map T(n) = n/2 or (3n + 1)/2 (Terras 1976; Everett 1977).
 *
 * The parity vector of length k of n lists whether n, T(n), …, Tᵏ⁻¹(n) are odd (1) or even (0).
 * Terras's key lemma: it depends only on n mod 2ᵏ, and the map from the 2ᵏ residues to the 2ᵏ
 * vectors is a bijection, so every pattern of evens and odds happens for exactly one residue class.
 * The reason: if n and r agree mod 2ʲ, with n = r + 2ʲt, then Tʲ(n) = Tʲ(r) + 3ᵐt where m counts the
 * odd steps so far, and 3ᵐ is odd, so the parity at step j is that of Tʲ(r) flipped by the parity of
 * t, the next binary digit of n.
 *
 * After k steps Tᵏ(n) = (3ᵐ/2ᵏ)·n + ρ with ρ fixed by the residue. The coefficient stopping time
 * τ(n) is the least j ≥ 1 with 3^(m_j) < 2ʲ, where m_j counts odd values among the first j: from
 * then on the coefficient is below 1, so Tʲ(n) < n for every large enough n in the class. Counting
 * the vectors that never get there gives OEIS A076227, and their share tends to 0, which is Terras's
 * theorem that almost every n has a finite stopping time.
 */

import { ONE, ZERO, shortcutStep } from './core';

/** log₂ 3. */
export const LOG2_3 = Math.log2(3);

/** The first k parities (1 = odd) of the T-orbit of n. Works for any integer n. */
export function parityVector(n: bigint, k: number): number[] {
  const out: number[] = [];
  let x = n;
  for (let j = 0; j < k; j++) {
    out.push(Number(x & ONE));
    x = shortcutStep(x);
  }
  return out;
}

/**
 * The parity vector of r (0 ≤ r < 2³⁰ or so) packed into an integer: bit j is the parity of Tʲ(r).
 * Number arithmetic, exact while values stay below 2⁵³, which holds for r < 2ᵏ with k ≤ 24.
 */
export function parityCode(r: number, k: number): number {
  let x = r;
  let code = 0;
  for (let j = 0; j < k; j++) {
    if (x % 2 === 1) {
      code += 2 ** j;
      x = (3 * x + 1) / 2;
    } else x /= 2;
  }
  return code;
}

/**
 * The unique residue r mod 2ᵏ whose first k parities are `bits` (Terras's construction): the binary
 * digit j of r is the parity of Tʲ(r so far), flipped if the wanted parity differs.
 */
export function residueForParity(bits: readonly number[]): bigint {
  let r = ZERO;
  for (let j = 0; j < bits.length; j++) {
    let x = r;
    for (let i = 0; i < j; i++) x = shortcutStep(x);
    if (Number(x & ONE) !== (bits[j] ? 1 : 0)) r += ONE << BigInt(j);
  }
  return r;
}

/** Number of odd entries among the first j of a parity vector, for j = 0..k. */
export function oddCounts(bits: readonly number[]): number[] {
  const out = [0];
  for (const b of bits) out.push(out[out.length - 1] + (b ? 1 : 0));
  return out;
}

/** True if 3ᵐ < 2ʲ. log₂ 3 is irrational, so equality never happens and a float comparison is safe here. */
export const coefficientBelowOne = (m: number, j: number) => m * LOG2_3 < j;

/** The coefficient stopping time of a parity vector: least j ≥ 1 with 3^(m_j) < 2ʲ, or null within its length. */
export function coefficientStoppingTime(bits: readonly number[]): number | null {
  let m = 0;
  for (let j = 1; j <= bits.length; j++) {
    m += bits[j - 1] ? 1 : 0;
    if (coefficientBelowOne(m, j)) return j;
  }
  return null;
}

/** Stopping time of n under T: steps until the orbit first drops below n (n ≥ 2), capped. */
export function tStoppingTime(n: bigint, maxSteps = 100_000): number | null {
  if (n < BigInt(2)) return null;
  let x = n;
  for (let k = 1; k <= maxSteps; k++) {
    x = shortcutStep(x);
    if (x < n) return k;
  }
  return null;
}

/**
 * Exact counts, for k = 0..K, of parity vectors of length k with 3^(m_j) > 2ʲ at every j = 1..k:
 * the residue classes mod 2ᵏ whose first k steps do not yet guarantee a drop (OEIS A076227).
 */
export function survivorCounts(K: number): bigint[] {
  let alive: bigint[] = [ONE]; // alive[m] = surviving words with m ones
  const out: bigint[] = [ONE];
  for (let j = 1; j <= K; j++) {
    const next: bigint[] = new Array(j + 1).fill(ZERO);
    for (let m = 0; m < alive.length; m++) {
      if (alive[m] === ZERO) continue;
      next[m] += alive[m];
      next[m + 1] += alive[m];
    }
    let total = ZERO;
    for (let m = 0; m <= j; m++) {
      if (coefficientBelowOne(m, j)) next[m] = ZERO;
      total += next[m];
    }
    alive = next;
    out.push(total);
  }
  return out;
}

/**
 * The share of residues mod 2ᵏ, for k = 0..K, whose first k steps guarantee a drop (1 − A076227/2ᵏ),
 * in floating point so K can be in the thousands.
 */
export function guaranteedDropShare(K: number): number[] {
  const Kc = Math.max(0, Math.min(5000, Math.floor(K)));
  let alive = [1];
  const out = [0];
  for (let j = 1; j <= Kc; j++) {
    const next = new Array(j + 1).fill(0);
    for (let m = 0; m < alive.length; m++) {
      const p = alive[m] / 2;
      if (p === 0) continue;
      next[m] += p;
      next[m + 1] += p;
    }
    let total = 0;
    for (let m = 0; m <= j; m++) {
      if (coefficientBelowOne(m, j)) next[m] = 0;
      total += next[m];
    }
    alive = next;
    out.push(1 - total);
  }
  return out;
}

export interface BijectionCheck {
  k: number;
  /** Next residue to examine; done when next = 2ᵏ. */
  next: number;
  /** seen[code] = 1 once some residue has that parity vector. */
  seen: Uint8Array;
  distinct: number;
  collisions: number;
  /** byOdd[m] = residues whose vector has m odd entries (should be the binomial C(k, m)). */
  byOdd: number[];
  /** Residues whose first k steps guarantee a drop (coefficient stopping time ≤ k). */
  guaranteed: number;
}

/** The largest k the live bijection check runs for. */
export const MAX_CHECK_K = 20;

/** Start checking Terras's bijection mod 2ᵏ (1 ≤ k ≤ MAX_CHECK_K). */
export function startBijectionCheck(k: number): BijectionCheck {
  const K = Math.max(1, Math.min(MAX_CHECK_K, Math.floor(k)));
  return { k: K, next: 0, seen: new Uint8Array(2 ** K), distinct: 0, collisions: 0, byOdd: new Array(K + 1).fill(0), guaranteed: 0 };
}

export const bijectionRunning = (c: BijectionCheck) => c.next < 2 ** c.k;

/** Examine up to `budget` more residues. */
export function advanceBijectionCheck(c: BijectionCheck, budget = 40_000): BijectionCheck {
  const end = Math.min(2 ** c.k, c.next + Math.max(1, budget));
  let { distinct, collisions, guaranteed } = c;
  const byOdd = c.byOdd.slice();
  for (let r = c.next; r < end; r++) {
    let x = r;
    let code = 0;
    let m = 0;
    let dropped = false;
    for (let j = 0; j < c.k; j++) {
      if (x % 2 === 1) {
        code += 2 ** j;
        m++;
        x = (3 * x + 1) / 2;
      } else x /= 2;
      if (!dropped && coefficientBelowOne(m, j + 1)) dropped = true;
    }
    if (c.seen[code]) collisions++;
    else {
      c.seen[code] = 1;
      distinct++;
    }
    byOdd[m]++;
    if (dropped) guaranteed++;
  }
  return { ...c, next: end, distinct, collisions, byOdd, guaranteed };
}

/** Run a whole check synchronously. */
export function runBijectionCheck(k: number): BijectionCheck {
  let c = startBijectionCheck(k);
  while (bijectionRunning(c)) c = advanceBijectionCheck(c, 1 << 20);
  return c;
}

/** Binomial coefficient C(n, k) as a Number (exact for the sizes used here). */
export function binomial(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let b = 1;
  for (let i = 1; i <= Math.min(k, n - k); i++) b = (b * (n - i + 1)) / i;
  return Math.round(b);
}

/** Stopping times under T of every n from 2 to N (index n), in Number arithmetic; N ≤ 10⁷. */
export function tStoppingTimesUpTo(N: number): Uint16Array {
  const M = Math.max(2, Math.min(10_000_000, Math.floor(N)));
  const out = new Uint16Array(M + 1);
  for (let n = 2; n <= M; n++) {
    let x = n;
    let k = 0;
    do {
      x = x % 2 === 0 ? x / 2 : (3 * x + 1) / 2;
      k++;
    } while (x >= n);
    out[n] = k;
  }
  return out;
}
