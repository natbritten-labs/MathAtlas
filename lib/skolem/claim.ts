/**
 * The bounds in SkolemProblem.lean, with numbers in them.
 *
 * The file (from the statements archive of 7 December 2026; source, hash and date in status.ts)
 * defines, for a recurrence of order N whose coefficients and starting values are at most M in
 * absolute value,
 *
 *   tower(0, x) = x,   tower(h + 1, x) = 2^tower(h, x),
 *   F = N!,   P = ((2F)^(F + 1))!,
 *   R = N²·(M + 1)^P·(2P)^N·(F·(N^N·(M + 1)^N)^N),
 *   T = (N + 1)·((F + 1)·2^2^tower(4, 2N + F + 440))·(1 + P(M + 1) + N·R + (N + 1)·((F + 1)·(2F³))·(M + 2)) + R + 1,
 *   skolemExplicit(N, M) = (N + 1)·(P·(T + 1)) + N + P,
 *   skolemPeriod(N) = P,
 *   signsExplicit(k, H) = 2^2^2^2^2^2^2^(k! + H + 490)   (x ↦ 2^x applied seven times),
 *
 * and states (proved in Lean since 12 December 2026; see status.ts) that a recurrence with a zero has one at index at most
 * skolemExplicit(N, M), that beyond that index the zeros repeat with period skolemPeriod(N), and that
 * a simple recurrence of order k with entries at most H has settled its sign by index
 * signsExplicit(k, H).
 *
 * These numbers cannot be written down, so this file measures them. The factor 2^2^tower(4, x)
 * = tower(6, x), with x = 2N + N! + 440, dominates everything else: writing
 *   log₂ skolemExplicit(N, M) = tower(5, x) + δ,
 * the correction δ (from all the other factors) is about P·log₂(M + 1), itself a gigantic number
 * for N ≥ 3, but less than tower(5, x) by an unimaginable margin. So
 *   tower(6, x) ≤ skolemExplicit(N, M) < 2^(2·tower(5, x)) ≤ tower(6, x + 1).
 * The exact evaluator below, with the tower height and the constant 440 as parameters, lets the tests
 * check the estimate against exact BigInt values for tiny parameters.
 */

const LOG10_2 = Math.log10(2);
const LOG2_E = Math.log2(Math.E);

/** tower(h, x) exactly, for small arguments only (null if it would exceed ~2²⁰⁰⁰⁰⁰ bits). */
export function towerExact(h: number, x: number): bigint | null {
  let v = BigInt(x);
  for (let i = 0; i < h; i++) {
    if (v > BigInt(200_000)) return null;
    v = BigInt(2) ** v;
  }
  return v;
}

function factorialBig(n: number): bigint {
  let f = BigInt(1);
  for (let i = 2; i <= n; i++) f *= BigInt(i);
  return f;
}

/**
 * skolemExplicit with the inner tower height and the constant 440 replaced by parameters, exactly.
 * With height 4 and constant 440 this is the definition in the file, but it can only be evaluated
 * for tiny parameters (N ≤ 1 and a low tower); returns null when too large.
 */
export function skolemExplicitExact(N: number, M: number, { height = 4, constant = 440 }: { height?: number; constant?: number } = {}): bigint | null {
  if (N > 1 && !(N === 2 && M === 0)) return null; // P = 64! makes (M + 1)^P impossible for N = 2, M ≥ 1
  const n = BigInt(N);
  const m = BigInt(M);
  const one = BigInt(1);
  const two = BigInt(2);
  const F = factorialBig(N);
  const Fn = Number(F);
  const Pbase = (two * F) ** (F + one);
  if (Pbase > BigInt(100)) return null;
  const P = factorialBig(Number(Pbase));
  if (P > BigInt(5000) && M > 0) return null;
  const R = n ** two * (m + one) ** P * (two * P) ** n * (F * (n ** n * (m + one) ** n) ** n);
  const inner = towerExact(height, 2 * N + Fn + constant);
  if (inner === null || inner > BigInt(16)) return null;
  const twoTwo = two ** (two ** inner);
  const T = (n + one) * ((F + one) * twoTwo) * (one + P * (m + one) + n * R + (n + one) * ((F + one) * (two * F ** BigInt(3))) * (m + two)) + R + one;
  return (n + one) * (P * (T + one)) + n + P;
}

/** log₂(n!) by Stirling’s series (exact enough for n ≥ 1; exact sum for small n). */
function log2Factorial(n: number): number {
  if (n < 2) return 0;
  if (n <= 1000) {
    let s = 0;
    for (let i = 2; i <= n; i++) s += Math.log2(i);
    return s;
  }
  return n * Math.log2(n) - n * LOG2_E + 0.5 * Math.log2(2 * Math.PI * n) + LOG2_E / (12 * n);
}

export interface PeriodSize {
  /** F = N! */
  F: number;
  /** log₂ of the base (2F)^(F+1). */
  log2Base: number;
  /** log₂ P, or Infinity when it overflows a double (N ≥ 6). */
  log2P: number;
  /** log₂ log₂ P, always finite. */
  log2log2P: number;
  /** P exactly, when it is small enough to print (N ≤ 2). */
  exact: bigint | null;
}

/** The size of skolemPeriod(N) = ((2·N!)^(N!+1))!. */
export function periodSize(N: number): PeriodSize {
  const NN = Math.max(1, Math.min(8, Math.floor(N)));
  let F = 1;
  for (let i = 2; i <= NN; i++) F *= i;
  const log2Base = (F + 1) * Math.log2(2 * F);
  let exact: bigint | null = null;
  if (log2Base <= 7) exact = factorialBig(Math.round(2 ** log2Base));
  let log2P: number;
  let log2log2P: number;
  if (log2Base < 1000) {
    const m = 2 ** log2Base;
    log2P = log2Factorial(Math.round(m) === m ? m : Math.round(m));
    if (log2Base > 50) log2P = m * (log2Base - LOG2_E); // Stirling’s leading terms; the rest is negligible
    log2log2P = Math.log2(log2P);
  } else {
    log2P = Infinity;
    // log₂ P ≈ m(log₂ m − log₂ e), m = 2^log2Base
    log2log2P = log2Base + Math.log2(log2Base - LOG2_E);
  }
  return { F, log2Base, log2P, log2log2P, exact };
}

export interface BoundSize {
  N: number;
  M: number;
  /** The top of the tower: x = 2N + N! + constant (440 in the file). */
  x: number;
  /** skolemExplicit lies between tower(height, x) and tower(height, x + 1). */
  height: number;
  /** δ in log₂ B = tower(height − 1, x) + δ, when it fits in a double; else Infinity. */
  delta: number;
  /** log₂ δ, when it fits in a double; else Infinity. */
  log2Delta: number;
  /** log₂ log₂ δ, always finite. */
  log2log2Delta: number;
  /** log₁₀ applied `height` times to the bound: ≈ x·log₁₀2 + log₁₀log₁₀2. */
  iteratedLog10: number;
  period: PeriodSize;
}

/** log₂(2^a + 2^b), safely. */
const log2Add = (a: number, b: number): number => {
  if (a === -Infinity) return b;
  if (b === -Infinity) return a;
  const hi = Math.max(a, b);
  return hi + Math.log2(1 + 2 ** (Math.min(a, b) - hi));
};

/**
 * The size of skolemExplicit(N, M), for 1 ≤ N ≤ 8 and M ≥ 0. With the defaults this is the file’s
 * definition; `height` and `constant` are the inner tower height (4) and the constant (440), exposed
 * so the tests can compare with exact values for tiny parameters.
 */
export function skolemBoundSize(N: number, M: number, { height = 4, constant = 440 }: { height?: number; constant?: number } = {}): BoundSize {
  const NN = Math.max(1, Math.min(8, Math.floor(Number.isFinite(N) ? N : 1)));
  const MM = Math.max(0, Math.min(1e9, Math.floor(Number.isFinite(M) ? M : 0)));
  const period = periodSize(NN);
  const F = period.F;
  const x = 2 * NN + F + constant;
  const lM = Math.log2(MM + 1);
  const lP = period.log2P;
  const Lp = period.log2log2P;
  let delta = Infinity;
  let log2Delta = Infinity;
  let log2log2Delta: number;
  const PlMFinite = Number.isFinite(lP) && (lM === 0 || lP + Math.log2(lM) < 1020);
  if (PlMFinite) {
    // log₂ R = 2 log₂ N + P·log₂(M + 1) + N·log₂(2P) + log₂ F + N²·log₂ N + N²·log₂(M + 1)
    const PlM = lM === 0 ? 0 : 2 ** (lP + Math.log2(lM));
    const log2R = 2 * Math.log2(NN) + PlM + NN * (1 + lP) + Math.log2(F) + NN * NN * (Math.log2(NN) + lM);
    // S = 1 + P(M + 1) + N·R + (N + 1)(F + 1)(2F³)(M + 2)
    let log2S = 0;
    log2S = log2Add(log2S, lP + lM);
    log2S = log2Add(log2S, Math.log2(NN) + log2R);
    log2S = log2Add(log2S, Math.log2(NN + 1) + Math.log2(F + 1) + 1 + 3 * Math.log2(F) + Math.log2(MM + 2));
    // log₂ B = log₂(N + 1) + log₂ P + log₂ T, log₂ T = log₂(N + 1) + log₂(F + 1) + tower(height + 1, x) + log₂ S
    delta = 2 * Math.log2(NN + 1) + lP + Math.log2(F + 1) + log2S;
    log2Delta = Math.log2(delta);
    log2log2Delta = Math.log2(log2Delta);
  } else if (Number.isFinite(lP)) {
    // M ≥ 1 and P·log₂(M + 1) overflows: it swamps every other term of δ.
    log2Delta = lP + Math.log2(lM);
    log2log2Delta = Math.log2(log2Delta);
  } else if (lM > 0) {
    // log₂ δ ≈ log₂ P + log₂ log₂(M + 1), and log₂ P = 2^Lp is beyond a double.
    log2log2Delta = Lp;
  } else {
    // M = 0: δ ≈ (N + 2)·log₂ P, so log₂ δ ≈ Lp + log₂(N + 2).
    log2Delta = Lp + Math.log2(NN + 2);
    log2log2Delta = Math.log2(log2Delta);
  }
  return { N: NN, M: MM, x, height: height + 2, delta, log2Delta, log2log2Delta, iteratedLog10: x * LOG10_2 + Math.log10(LOG10_2), period };
}

/** The size of signsExplicit(k, H) = tower(7, k! + H + 490). */
export function signsBoundSize(k: number, H: number): { x: number; height: number; iteratedLog10: number } {
  const kk = Math.max(1, Math.min(12, Math.floor(Number.isFinite(k) ? k : 1)));
  const HH = Math.max(0, Math.min(1e9, Math.floor(Number.isFinite(H) ? H : 0)));
  let F = 1;
  for (let i = 2; i <= kk; i++) F *= i;
  const x = F + HH + 490;
  return { x, height: 7, iteratedLog10: x * LOG10_2 + Math.log10(LOG10_2) };
}

/**
 * The super-logarithm to base 2: how many times log₂ must be applied to bring y down to at most 1,
 * plus a fractional part (slog(y) = y − 1 on (0, 1]). Each exponential adds exactly 1:
 * slog(2^y) = 1 + slog(y). The scale on which a search and the claimed bounds can share an axis.
 */
export function slog2(y: number): number {
  if (!(y > 0)) return -1;
  let v = y;
  let s = 0;
  while (v > 1) {
    v = Math.log2(v);
    s++;
    if (s > 64) break;
  }
  return s + (v - 1);
}

/** slog₂ of a number given by its log₂ (for numbers too large for a double). */
export const slog2FromLog2 = (log2y: number): number => (log2y > 0 ? 1 + slog2(log2y) : slog2(2 ** log2y));

/** slog₂ of tower(h, x). */
export const slog2Tower = (h: number, x: number): number => h + slog2(x);

/** The minimum M for a recurrence: the largest |coefficient| or |starting value|. */
export function heightOf(coeffs: readonly (number | bigint)[], init: readonly (number | bigint)[]): number {
  let m = 0;
  for (const v of [...coeffs, ...init]) m = Math.max(m, Math.abs(Number(v)));
  return m;
}

/**
 * The two list conventions in the statement files, for a recurrence u(n + k) = a₁u(n + k − 1) + … +
 * a_k·u(n) in this module’s convention. SkolemProblem.lean’s recSeq multiplies the most recent term
 * by the first entry (c₀ = a₁); listRecurrence and IsLinearRecurrence multiply the oldest term by
 * the first entry (a₀ = a_k).
 */
export function leanLists(coeffs: readonly number[], init: readonly number[]): { recSeqList: [number[], number[]]; listRecurrence: [number[], number[]] } {
  return { recSeqList: [[...coeffs], [...init]], listRecurrence: [[...coeffs].reverse(), [...init]] };
}
