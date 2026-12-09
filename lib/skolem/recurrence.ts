/**
 * Integer linear recurrences, run exactly in BigInt.
 *
 * Convention used throughout the module: a recurrence of order k has coefficients a₁, …, a_k and
 *   u(n + k) = a₁·u(n + k − 1) + a₂·u(n + k − 2) + … + a_k·u(n),
 * with starting values u(0), …, u(k − 1). Its characteristic polynomial is
 *   x^k − a₁x^(k−1) − … − a_k,
 * stored, like every polynomial in lib/skolem, as coefficients from the constant term up.
 */
import { ONE, ZERO, abs, digitCount } from './bigint';

export interface Recurrence {
  /** a₁, …, a_k: u(n + k) = Σ aᵢ·u(n + k − i). */
  coeffs: readonly bigint[];
  /** u(0), …, u(k − 1). */
  init: readonly bigint[];
}

/** The largest order the demos let you build. The library works for any order. */
export const MAX_ORDER = 6;

export function makeRecurrence(coeffs: readonly (number | bigint)[], init: readonly (number | bigint)[]): Recurrence {
  if (coeffs.length === 0) throw new Error('A recurrence needs at least one coefficient');
  if (init.length !== coeffs.length) throw new Error(`Order ${coeffs.length} needs ${coeffs.length} starting values, got ${init.length}`);
  return { coeffs: coeffs.map((c) => BigInt(c)), init: init.map((c) => BigInt(c)) };
}

export const order = (rec: Recurrence): number => rec.coeffs.length;

/** The characteristic polynomial, constant term first: [−a_k, …, −a₁, 1]. */
export function charPoly(coeffs: readonly bigint[]): bigint[] {
  const k = coeffs.length;
  const p: bigint[] = new Array(k + 1);
  for (let i = 0; i < k; i++) p[k - 1 - i] = -coeffs[i];
  p[k] = ONE;
  return p;
}

/** The next term from the last k terms (oldest first). */
function step(coeffs: readonly bigint[], window: readonly bigint[]): bigint {
  const k = coeffs.length;
  let s = ZERO;
  for (let i = 0; i < k; i++) s += coeffs[i] * window[k - 1 - i];
  return s;
}

export interface TermsResult {
  values: bigint[];
  /** True when the digit cap stopped the run before `count` terms. */
  truncated: boolean;
}

/**
 * u(0), …, u(count − 1), stopping early (truncated) once a term passes `maxDigits` digits so that a
 * fast-growing sequence cannot freeze the page.
 */
export function terms(rec: Recurrence, count: number, maxDigits = 3000): TermsResult {
  const k = order(rec);
  const n = Math.max(0, Math.floor(count));
  const values: bigint[] = rec.init.slice(0, Math.min(k, n));
  // Check the digit cap only every so often: digitCount is the expensive part.
  while (values.length < n) {
    const next = step(rec.coeffs, values.slice(values.length - k));
    values.push(next);
    if ((values.length & 15) === 0 && digitCount(next) > maxDigits) return { values, truncated: values.length < n };
  }
  return { values, truncated: false };
}

/** The indices n < values.length with u(n) = 0. */
export function zerosOf(values: readonly bigint[]): number[] {
  const out: number[] = [];
  values.forEach((v, i) => {
    if (v === ZERO) out.push(i);
  });
  return out;
}

/** True when the sequence is identically zero: k consecutive zeros force every later term to vanish. */
export function isZeroSequence(rec: Recurrence): boolean {
  return rec.init.every((v) => v === ZERO);
}

/* ------------------------------------------------------------------ */
/* Companion matrices                                                  */
/* ------------------------------------------------------------------ */

export type Matrix = bigint[][];

/**
 * The companion matrix M, acting on state vectors (u(n), …, u(n + k − 1))ᵀ: M times the state at n
 * is the state at n + 1. So u(n) is the first entry of Mⁿ·(u(0), …, u(k − 1))ᵀ.
 */
export function companion(coeffs: readonly bigint[]): Matrix {
  const k = coeffs.length;
  const m: Matrix = Array.from({ length: k }, () => new Array<bigint>(k).fill(ZERO));
  for (let i = 0; i < k - 1; i++) m[i][i + 1] = ONE;
  for (let j = 0; j < k; j++) m[k - 1][j] = coeffs[k - 1 - j];
  return m;
}

export function identity(k: number): Matrix {
  return Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => (i === j ? ONE : ZERO)));
}

export function matMul(a: Matrix, b: Matrix): Matrix {
  const n = a.length;
  const m = b[0].length;
  const inner = b.length;
  const out: Matrix = Array.from({ length: n }, () => new Array<bigint>(m).fill(ZERO));
  for (let i = 0; i < n; i++) {
    for (let t = 0; t < inner; t++) {
      const x = a[i][t];
      if (x === ZERO) continue;
      for (let j = 0; j < m; j++) out[i][j] += x * b[t][j];
    }
  }
  return out;
}

export function matVec(a: Matrix, v: readonly bigint[]): bigint[] {
  return a.map((row) => row.reduce((s, x, j) => s + x * v[j], ZERO));
}

/** Mᵉ by repeated squaring. */
export function matPow(m: Matrix, e: number | bigint): Matrix {
  let n = BigInt(e);
  if (n < ZERO) throw new Error('Negative matrix power');
  let result = identity(m.length);
  let base = m;
  while (n > ZERO) {
    if (n & ONE) result = matMul(result, base);
    n >>= ONE;
    if (n > ZERO) base = matMul(base, base);
  }
  return result;
}

/** u(n) by repeated squaring of the companion matrix: about log₂ n matrix products. */
export function nthTerm(rec: Recurrence, n: number | bigint): bigint {
  const k = order(rec);
  const idx = BigInt(n);
  if (idx < BigInt(k)) return rec.init[Number(idx)];
  return matVec(matPow(companion(rec.coeffs), idx), rec.init as bigint[])[0];
}

/** The largest |entry| of a matrix, for display. */
export function maxEntry(m: Matrix): bigint {
  let best = ZERO;
  for (const row of m) for (const x of row) if (abs(x) > best) best = abs(x);
  return best;
}

/* ------------------------------------------------------------------ */
/* A zero search far beyond exact arithmetic                           */
/* ------------------------------------------------------------------ */

/**
 * Four primes just below 2²⁶. Working modulo each keeps every product under 2⁵², so the search runs
 * in ordinary floating-point arithmetic. A term that is nonzero modulo any one of them is certainly
 * nonzero; a term that vanishes modulo all four is a candidate zero, to be checked exactly.
 */
export const SEARCH_PRIMES: readonly number[] = [67108859, 67108837, 67108819, 67108777];

function residue(x: bigint, p: number): number {
  const r = Number(x % BigInt(p));
  return r < 0 ? r + p : r;
}

/**
 * A resumable zero search modulo the four SEARCH_PRIMES. Call `advance(steps)` repeatedly (from an
 * animation frame) and read `checked` and `candidates`. Absence of zeros up to `checked` is proved,
 * not guessed: every term up to there is nonzero modulo at least one prime.
 */
export class ModularZeroSearch {
  private readonly k: number;
  private readonly a: number[][];
  private readonly state: number[][];
  /** Every index below this has been tested. */
  checked = 0;
  /** Indices where the term vanished modulo every prime. */
  readonly candidates: number[] = [];

  constructor(rec: Recurrence) {
    this.k = order(rec);
    this.a = SEARCH_PRIMES.map((p) => rec.coeffs.map((c) => residue(c, p)));
    this.state = SEARCH_PRIMES.map((p) => rec.init.map((c) => residue(c, p)));
  }

  advance(steps: number): void {
    const { k } = this;
    for (let s = 0; s < steps; s++) {
      // state[q][0] is u(checked) mod the q-th prime.
      let allZero = true;
      for (let q = 0; q < SEARCH_PRIMES.length; q++) {
        if (this.state[q][0] !== 0) {
          allZero = false;
          break;
        }
      }
      if (allZero) this.candidates.push(this.checked);
      for (let q = 0; q < SEARCH_PRIMES.length; q++) {
        const p = SEARCH_PRIMES[q];
        const st = this.state[q];
        const a = this.a[q];
        let next = 0;
        for (let i = 0; i < k; i++) next = (next + a[i] * st[k - 1 - i]) % p;
        for (let i = 0; i < k - 1; i++) st[i] = st[i + 1];
        st[k - 1] = next;
      }
      this.checked++;
    }
  }
}

/* ------------------------------------------------------------------ */
/* Running the recurrence backwards                                    */
/* ------------------------------------------------------------------ */

/**
 * When a_k ≠ 0 the recurrence runs backwards too: a_k·u(n) = u(n + k) − a₁u(n + k − 1) − … −
 * a_(k−1)u(n + 1). The terms u(−1), u(−2), … are rationals with denominators powers of a_k. Returns
 * Vₘ = a_kᵐ·u(−m) for m = 0, …, depth, which are integers, so u(−m) = 0 exactly when Vₘ = 0.
 * Returns null when a_k = 0.
 */
export function backwardScaled(rec: Recurrence, depth: number): bigint[] | null {
  const k = order(rec);
  const ak = rec.coeffs[k - 1];
  if (ak === ZERO) return null;
  // u(j) for j ≥ 0 that the backward steps need: u(0), …, u(k − 1).
  const V: bigint[] = [rec.init[0]];
  const powers: bigint[] = [ONE];
  for (let m = 1; m <= depth; m++) powers.push(powers[m - 1] * ak);
  // value(j) scaled by a_k^(m−1), for the step computing V(m).
  const scaledAt = (j: number, m: number): bigint => {
    if (j >= 0) return rec.init[j] * powers[m - 1];
    const mp = -j;
    return V[mp] * powers[m - 1 - mp];
  };
  for (let m = 1; m <= depth; m++) {
    const n = -m;
    let s = scaledAt(n + k, m);
    for (let i = 1; i <= k - 1; i++) s -= rec.coeffs[i - 1] * scaledAt(n + k - i, m);
    V.push(s);
  }
  return V;
}

/** The zeros among u(−1), …, u(−depth), as negative integers (empty when a_k = 0). */
export function negativeZeros(rec: Recurrence, depth: number): number[] {
  const V = backwardScaled(rec, depth);
  if (!V) return [];
  const out: number[] = [];
  for (let m = 1; m < V.length; m++) if (V[m] === ZERO) out.push(-m);
  return out;
}
