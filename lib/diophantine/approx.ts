/**
 * How well a number is approximated by fractions: sweeps over q, Dirichlet’s pigeonhole, and the
 * solutions of |α − p/q| < q^(−μ).
 *
 * Fractional parts are kept in fixed point (BigInt numerators over the interval’s scale), so q·α
 * is exact to far more digits than a double holds.
 */
import { approximants, convergents, type Fraction } from './cf';
import { distanceToInteger, floorDiv, log10Error, ONE, ratioToNumber, TWO, ZERO, type Interval } from './real';

/** Hard caps that keep every sweep responsive in the browser. */
export const MAX_SWEEP_Q = 20_000;
export const MAX_PIGEON_Q = 200;

export interface SweepPoint {
  q: number;
  p: bigint;
  /** q·‖qα‖ = q²·|α − p/q|. */
  scaled: number;
  /** True when this q set a new record for ‖qα‖ (a best approximation of the second kind). */
  record: boolean;
}

/** q·‖qα‖ for every q from 1 to Q (clamped to MAX_SWEEP_Q). Records are the convergents. */
export function sweep(alpha: Interval, Q: number): SweepPoint[] {
  const n = Math.max(1, Math.min(MAX_SWEEP_Q, Math.floor(Number.isFinite(Q) ? Q : 1)));
  const twoS = TWO * alpha.scale;
  const step = alpha.lo + alpha.hi; // 2Sα
  let acc = ZERO;
  let best = Infinity;
  const out: SweepPoint[] = [];
  for (let q = 1; q <= n; q++) {
    acc += step;
    const p = floorDiv(acc + alpha.scale, twoS);
    const dist = Math.abs(ratioToNumber(acc - p * twoS, twoS));
    const record = dist < best;
    if (record) best = dist;
    out.push({ q, p, scaled: q * dist, record });
  }
  return out;
}

export interface PigeonResult {
  /** {kα} for k = 0..Q. */
  parts: number[];
  /** Box index ⌊Q·{kα}⌋ for each k. */
  boxes: number[];
  /** The first two k (i < j) found in the same box. */
  pair: [number, number];
  q: number;
  p: bigint;
  /** ‖qα‖, which the pigeonhole guarantees is below 1/Q. */
  dist: number;
}

/**
 * Dirichlet’s argument: Q + 1 fractional parts {0·α}, …, {Q·α} in Q boxes of width 1/Q, so two
 * share a box; their difference q = j − i ≤ Q has ‖qα‖ < 1/Q.
 */
export function pigeonhole(alpha: Interval, Q: number): PigeonResult {
  const n = Math.max(1, Math.min(MAX_PIGEON_Q, Math.floor(Number.isFinite(Q) ? Q : 1)));
  const twoS = TWO * alpha.scale;
  const step = alpha.lo + alpha.hi;
  const parts: number[] = [];
  const boxes: number[] = [];
  const seen = new Map<number, number>();
  let pair: [number, number] | null = null;
  let acc = ZERO;
  for (let k = 0; k <= n; k++) {
    const frac = ratioToNumber(acc - floorDiv(acc, twoS) * twoS, twoS);
    const f = Math.min(Math.max(frac, 0), 1 - 1e-15);
    parts.push(f);
    const box = Math.min(n - 1, Math.floor(f * n));
    boxes.push(box);
    if (!pair && seen.has(box)) pair = [seen.get(box)!, k];
    if (!seen.has(box)) seen.set(box, k);
    acc += step;
  }
  const [i, j] = pair ?? [0, 1];
  const q = j - i;
  const { p, dist } = distanceToInteger(alpha, BigInt(q));
  return { parts, boxes, pair: [i, j], q, p, dist };
}

export interface ExponentSolution extends Fraction {
  /** −log|α − p/q| / log q: the exponent this fraction achieves. */
  exponent: number;
  log10q: number;
  log10err: number;
}

export interface ExponentCount {
  solutions: ExponentSolution[];
  /** Denominators below this were checked one by one; above it, only convergents can qualify. */
  bruteLimit: number;
  /** False when the precision ran out before the requested horizon. */
  complete: boolean;
  /** log₁₀ of the largest q examined. */
  reachedLog10: number;
}

const BRUTE_CAP = 200_000;

/**
 * Every fraction p/q in lowest terms with 2 ≤ q ≤ 10^log10Q and |α − p/q| < q^(−μ), for μ > 2.
 *
 * Legendre: if |α − p/q| < 1/(2q²) then p/q is a convergent. Since q^(−μ) < 1/(2q²) exactly when
 * q^(μ−2) > 2, only convergents need checking above q₀ = 2^(1/(μ−2)); below q₀ every q is tried
 * (up to a cap, beyond which the count is marked incomplete). `terms` must be the certain partial
 * quotients of α, and the interval precise enough for the convergents used.
 */
export function countExponentSolutions(alpha: Interval, terms: readonly bigint[], mu: number, log10Q: number): ExponentCount {
  const m = Number.isFinite(mu) ? Math.max(2.0001, Math.min(20, mu)) : 2.5;
  const L = Number.isFinite(log10Q) ? Math.max(0.5, Math.min(1000, log10Q)) : 3;
  const q0 = 2 ** (1 / (m - 2));
  const bruteLimit = Math.min(BRUTE_CAP, Math.floor(q0) + 1, Math.floor(10 ** Math.min(L, 6)));
  const solutions: ExponentSolution[] = [];
  const seen = new Set<string>();
  const add = (p: bigint, q: bigint) => {
    if (q < TWO) return;
    const key = `${p}/${q}`;
    if (seen.has(key)) return;
    const le = log10Error(alpha, p, q);
    const lq = Math.log10(Number(q) || 0) || log10Big(q);
    if (le < -m * lq) {
      seen.add(key);
      solutions.push({ p, q, exponent: -le / lq, log10q: lq, log10err: le });
    }
  };
  for (let q = 2; q <= bruteLimit; q++) {
    const Q = BigInt(q);
    const { p } = distanceToInteger(alpha, Q);
    if (gcdBig(p, Q) === ONE) add(p, Q);
  }
  // Convergents need about 2·log₁₀ q digits of α to be judged; stop where the precision ends.
  // The count is complete when brute force covered everything below q₀ (or the whole horizon)
  // and the convergents ran past the horizon while still certain.
  const scaleDigits = alpha.scale.toString().length - 1;
  const bruteCovered = bruteLimit >= Math.min(q0, 10 ** L) - 1;
  let reached = Math.log10(Math.max(1, bruteLimit));
  let passedHorizon = bruteLimit >= 10 ** L;
  for (const c of convergents(terms)) {
    const lq = log10Big(c.q);
    if (lq > L) {
      passedHorizon = true;
      break;
    }
    if (2 * lq + 8 > scaleDigits) break;
    if (c.q > BigInt(bruteLimit)) add(c.p, c.q);
    reached = Math.max(reached, lq);
  }
  const complete = bruteCovered && passedHorizon;
  solutions.sort((a, b) => (a.q < b.q ? -1 : a.q > b.q ? 1 : 0));
  return { solutions, bruteLimit, complete, reachedLog10: Math.min(L, reached) };
}

/** The exponent −log|α − pₙ/qₙ| / log qₙ achieved by each convergent with qₙ ≥ 2. */
export function convergentExponents(alpha: Interval, terms: readonly bigint[]): { n: number; log10q: number; exponent: number }[] {
  const scaleDigits = alpha.scale.toString().length - 1;
  const out: { n: number; log10q: number; exponent: number }[] = [];
  convergents(terms).forEach((c, n) => {
    if (c.q < TWO) return;
    const lq = log10Big(c.q);
    if (2 * lq + 8 > scaleDigits) return;
    const le = log10Error(alpha, c.p, c.q);
    if (Number.isFinite(le)) out.push({ n, log10q: lq, exponent: -le / lq });
  });
  return out;
}

/**
 * Best approximations of the first kind with denominator ≤ qMax: fractions closer to α than every
 * fraction with a smaller denominator. They are the convergents and some semiconvergents.
 */
export function bestApproximationsFirstKind(alpha: Interval, terms: readonly bigint[], qMax: bigint): (Fraction & { kind: 'convergent' | 'semi'; log10err: number })[] {
  const out: (Fraction & { kind: 'convergent' | 'semi'; log10err: number })[] = [];
  let best = Infinity;
  for (const a of approximants(terms, qMax)) {
    const le = log10Error(alpha, a.p, a.q);
    if (le < best - 1e-12) {
      best = le;
      // Two candidates can share q = 1 (a₀ and a₀ + 1); only the closer is a best approximation.
      if (out.length && out[out.length - 1].q === a.q) out.pop();
      out.push({ p: a.p, q: a.q, kind: a.kind, log10err: le });
    }
  }
  return out;
}

export function log10Big(n: bigint): number {
  const s = (n < ZERO ? -n : n).toString();
  if (s.length <= 15) return Math.log10(Number(s));
  return Math.log10(Number(s.slice(0, 15))) + s.length - 15;
}

function gcdBig(a: bigint, b: bigint): bigint {
  a = a < ZERO ? -a : a;
  b = b < ZERO ? -b : b;
  while (b !== ZERO) [a, b] = [b, a % b];
  return a;
}

/** The gap principle: two solutions q₁ ≤ q₂ of |α − p/q| < q^(−2−δ) force q₂ > q₁^(1+δ)/2. */
export function gapPrincipleHolds(log10q1: number, log10q2: number, delta: number): boolean {
  return log10q2 > (1 + delta) * log10q1 - Math.log10(2) - 1e-9;
}

/**
 * Evertse’s bound on the number of “large” solutions (max(|p|, q) ≥ max(H(α), 2)) of
 * |α − p/q| < max(|p|, q)^(−2−δ), for α of degree d and 0 < δ ≤ 1:
 *   2²⁵ · δ⁻³ · log(2d) · log(δ⁻¹ · log(2d)).
 * J.-H. Evertse, “On the quantitative Subspace Theorem”, arXiv:1008.2268, Theorem 1.1.
 */
export function evertseLargeCount(d: number, delta: number): number {
  const dd = Math.max(2, Math.floor(Number.isFinite(d) ? d : 2));
  const de = Math.max(1e-4, Math.min(1, Number.isFinite(delta) ? delta : 1));
  const l = Math.log(2 * dd);
  return 2 ** 25 * de ** -3 * l * Math.max(Math.log(l / de), 1e-9);
}

export interface NearestFraction {
  q: number;
  p: bigint;
  /** α − p/q, signed, as a double. */
  signed: number;
  /** q²·|α − p/q|: below 1 means p/q beats Dirichlet’s 1/q². */
  scaled: number;
}

/** The fraction with denominator q nearest α (q clamped to [1, MAX_SWEEP_Q]). */
export function nearestFraction(alpha: Interval, q: number): NearestFraction {
  const n = Math.max(1, Math.min(MAX_SWEEP_Q, Math.floor(Number.isFinite(q) ? q : 1)));
  const { p, signed } = distanceToInteger(alpha, BigInt(n));
  // distanceToInteger measures qα − p; divide by q for α − p/q.
  return { q: n, p, signed: signed / n, scaled: n * Math.abs(signed) };
}

export interface ConvergentRow extends Fraction {
  n: number;
  /** The partial quotient aₙ. */
  a: bigint;
  /** log₁₀|α − pₙ/qₙ|. */
  log10err: number;
  /** +1 when pₙ/qₙ is below α, −1 when above. */
  side: 1 | -1;
  /** qₙ²·|α − pₙ/qₙ|, always below 1. */
  scaled: number;
  /** Legendre’s criterion: |α − p/q| < 1/(2q²). */
  legendre: boolean;
}

/**
 * The first `count` convergents (at most the certain ones, and only while the interval is precise
 * enough to judge them), with their errors, the side of α they fall on, and Legendre’s test.
 */
export function convergentTable(alpha: Interval, terms: readonly bigint[], count: number): ConvergentRow[] {
  const n = Math.max(1, Math.min(terms.length, Math.floor(Number.isFinite(count) ? count : 1)));
  const scaleDigits = alpha.scale.toString().length - 1;
  const out: ConvergentRow[] = [];
  const conv = convergents(terms.slice(0, n));
  for (let i = 0; i < conv.length; i++) {
    const { p, q } = conv[i];
    const lq = log10Big(q);
    if (2 * lq + 8 > scaleDigits) break;
    const le = log10Error(alpha, p, q);
    if (!Number.isFinite(le)) break;
    const mid = alpha.lo + alpha.hi;
    const side: 1 | -1 = TWO * p * alpha.scale < q * mid ? 1 : -1;
    const ls = le + 2 * lq;
    out.push({ n: i, p, q, a: terms[i], log10err: le, side, scaled: 10 ** ls, legendre: ls < -Math.log10(2) });
  }
  return out;
}

/** How many q in 1..Q have q²·|α − p/q| < 1 for the nearest p (Q clamped to MAX_SWEEP_Q). */
export function dirichletHits(points: readonly SweepPoint[]): number {
  let c = 0;
  for (const pt of points) if (pt.scaled < 1) c++;
  return c;
}

/**
 * Best approximations of the first kind found by brute force: the q ≤ Q (Q clamped to
 * MAX_SWEEP_Q) whose nearest fraction is closer to α than the nearest fraction of every smaller
 * denominator. A check on the continued-fraction shortcut in bestApproximationsFirstKind.
 */
export function bruteBestFirstKind(alpha: Interval, Q: number): { q: number; p: bigint; log10err: number }[] {
  const out: { q: number; p: bigint; log10err: number }[] = [];
  let best = Infinity;
  for (const pt of sweep(alpha, Q)) {
    const le = Math.log10(Math.max(pt.scaled, 1e-300)) - 2 * Math.log10(pt.q);
    if (le < best - 1e-12) {
      best = le;
      out.push({ q: pt.q, p: pt.p, log10err: le });
    }
  }
  return out;
}
