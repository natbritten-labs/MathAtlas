/**
 * Littlewood’s conjecture (about 1930): for all real α and β,
 *   liminf_{q → ∞} q·‖qα‖·‖qβ‖ = 0.
 * Open. Einsiedler, Katok and Lindenstrauss (Annals of Mathematics 164, 2006) proved that the pairs
 * for which it fails form a set of Hausdorff dimension zero. The p-adic version of de Mathan and
 * Teulié (2004) asks the same of q·|q|_p·‖qα‖ for a single α.
 *
 * Fractional parts are tracked in double-double fixed point: α’s fractional part is split as
 * k/10¹⁵ + r with k an integer and |r| < 10⁻¹⁵, so q·k is exact and q·r stays tiny for q ≤ 10⁷.
 */
import { computeRoot, floorDiv, pow10, ratioToNumber, type Interval } from './real';
import { numberValue, type NumberId } from './numbers';

const S15 = 1e15;

export interface SplitReal {
  k: number;
  r: number;
}

/** Split the fractional part of α as k/10¹⁵ + r. */
export function splitReal(alpha: Interval): SplitReal {
  const mid2 = alpha.lo + alpha.hi;
  const twoS = BigInt(2) * alpha.scale;
  const frac = mid2 - floorDiv(mid2, twoS) * twoS; // fractional part · 2S
  const k = floorDiv(frac * pow10(15), twoS);
  const rest = frac * pow10(15) - k * twoS; // (frac·10¹⁵ − k)·2S
  return { k: Number(k), r: ratioToNumber(rest, twoS) / S15 };
}

/** A running sweep of q·‖qα‖·‖qβ‖ (or, with p set, q·|q|_p·‖qα‖) that can be advanced in chunks. */
export interface LittlewoodState {
  q: number;
  accA: number;
  accB: number;
  best: number;
  records: { q: number; value: number }[];
}

export function startLittlewood(): LittlewoodState {
  return { q: 0, accA: 0, accB: 0, best: Infinity, records: [] };
}

export const MAX_LITTLEWOOD_Q = 10_000_000;

function frac(acc: number, q: number, r: number): number {
  let f = acc / S15 + q * r;
  f -= Math.floor(f);
  return f;
}

/** The p-adic absolute value |q|_p = p^(−v_p(q)). */
export function padicAbs(q: number, p: number): number {
  if (!(p >= 2)) return 1;
  let v = 1;
  while (q % p === 0 && q > 0) {
    q /= p;
    v /= p;
  }
  return v;
}

/**
 * Advance the sweep by up to `steps` values of q (never past qMax). With `p` given, β is ignored
 * and the product is q·|q|_p·‖qα‖.
 */
export function stepLittlewood(state: LittlewoodState, a: SplitReal, b: SplitReal | null, p: number | null, steps: number, qMax: number): boolean {
  const end = Math.min(qMax, MAX_LITTLEWOOD_Q, state.q + Math.max(1, Math.floor(steps)));
  for (let q = state.q + 1; q <= end; q++) {
    state.accA += a.k;
    if (state.accA >= S15) state.accA -= S15;
    const fa = frac(state.accA, q, a.r);
    const da = Math.min(fa, 1 - fa);
    let value: number;
    if (p) value = q * padicAbs(q, p) * da;
    else {
      state.accB += b!.k;
      if (state.accB >= S15) state.accB -= S15;
      const fb = frac(state.accB, q, b!.r);
      value = q * da * Math.min(fb, 1 - fb);
    }
    if (value < state.best) {
      state.best = value;
      state.records.push({ q, value });
    }
  }
  state.q = end;
  return end < Math.min(qMax, MAX_LITTLEWOOD_Q);
}

/** q·‖qα‖ for q = 1..Q, for plotting one factor at a time (Q capped at 5000). */
export function factorSeries(a: SplitReal, Q: number): number[] {
  const n = Math.max(1, Math.min(5000, Math.floor(Number.isFinite(Q) ? Q : 1)));
  const out: number[] = [];
  let acc = 0;
  for (let q = 1; q <= n; q++) {
    acc += a.k;
    if (acc >= S15) acc -= S15;
    const f = frac(acc, q, a.r);
    out.push(q * Math.min(f, 1 - f));
  }
  return out;
}

/** The fractional parts ({qα}, {qβ}) for q = 1..Q (Q capped at 20 000): the orbit on the torus. */
export function orbitPoints(a: SplitReal, b: SplitReal, Q: number): [number, number][] {
  const n = Math.max(1, Math.min(20_000, Math.floor(Number.isFinite(Q) ? Q : 1)));
  const out: [number, number][] = [];
  let accA = 0;
  let accB = 0;
  for (let q = 1; q <= n; q++) {
    accA += a.k;
    if (accA >= S15) accA -= S15;
    accB += b.k;
    if (accB >= S15) accB -= S15;
    out.push([frac(accA, q, a.r), frac(accB, q, b.r)]);
  }
  return out;
}

/** The exponent of p in q. */
export function padicValuation(q: number, p: number): number {
  if (!(p >= 2)) return 0;
  let v = 0;
  while (q > 0 && q % p === 0) {
    q /= p;
    v++;
  }
  return v;
}

export interface LittlewoodPair {
  id: string;
  label: string;
  a: string;
  b: string;
  note: string;
}

/**
 * Pairs to try. Each entry names two numbers by id from numbers.ts, or 'cbrt4' for ∛4 = (∛2)².
 * Cassels and Swinnerton-Dyer (1955) proved the conjecture for pairs from one cubic field, such as
 * (∛2, ∛4); for the others it is open.
 */
export const LITTLEWOOD_PAIRS: readonly LittlewoodPair[] = [
  { id: 'sqrt2-sqrt3', label: '√2, √3', a: 'sqrt2', b: 'sqrt3', note: 'Two badly approximable numbers from different quadratic fields: open.' },
  { id: 'phi-sqrt2', label: 'φ, √2', a: 'phi', b: 'sqrt2', note: 'The worst approximable number with another quadratic irrational: open.' },
  { id: 'cbrt2-cbrt4', label: '∛2, ∛4', a: 'cbrt2', b: 'cbrt4', note: 'One cubic field: proved by Cassels and Swinnerton-Dyer (1955).' },
  { id: 'sqrt2-pi', label: '√2, π', a: 'sqrt2', b: 'pi', note: 'π is not known to be badly approximable or not; nothing special is known about the pair.' },
];

/** The split fractional part of a number named by id (any NumberId, or 'cbrt4'), from 60 digits. */
export function splitById(id: string): SplitReal {
  return splitReal(id === 'cbrt4' ? computeRoot(4, 3, 60) : numberValue(id as NumberId, 60));
}
