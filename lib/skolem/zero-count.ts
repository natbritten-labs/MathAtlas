/**
 * How many zeros can a non-degenerate recurrence have?
 *
 * Two things live here. First, the general bounds of Schmidt (1999), Evertse, Schlickewei and Schmidt
 * (2002), Allen (2007) and Amoroso and Viada (2011), computed as iterated logarithms so that numbers
 * like exp exp exp(30) never overflow. Second, a census of every order-3 integer recurrence in a
 * small box: run each one to a horizon, skip the degenerate ones with the exact test from
 * lib/skolem/degenerate.ts, and count the zeros. Beukers (1991) proved that a non-degenerate
 * order-3 rational recurrence has at most six zeros, and that up to trivial transformations
 * Berstel’s sequence is the only one with six.
 */
import { ZERO } from './bigint';
import { isDegenerate } from './degenerate';
import { type Recurrence, backwardScaled, makeRecurrence, terms } from './recurrence';

/* ------------------------------------------------------------------ */
/* The general bounds                                                  */
/* ------------------------------------------------------------------ */

const LOG10E = Math.LOG10E;
const LOG10_LOG10E = Math.log10(Math.LOG10E);

/**
 * A huge number N, held by its natural-log iterates: ln[i] is ln applied i + 1 times, so ln[0] = ln N,
 * ln[1] = ln ln N, ln[2] = ln ln ln N. Entries can be Infinity when they overflow a double; at least
 * the deepest one is finite.
 */
export interface Tower {
  ln: [number, number, number];
}

/** A tower from ln ln ln N. */
export function towerFromLn3(x: number): Tower {
  const l2 = Math.exp(x);
  return { ln: [Math.exp(l2), l2, x] };
}

/** A tower from ln ln N. */
export function towerFromLn2(x: number): Tower {
  return { ln: [Math.exp(x), x, x > 0 ? Math.log(x) : -Infinity] };
}

/**
 * log₁₀ applied `level` times (1, 2 or 3) to N, computed from the natural-log iterates without
 * overflow: log₁₀ N = ln N·log₁₀e, and log₁₀ log₁₀ N = ln ln N·log₁₀e + log₁₀(log₁₀e), and so on.
 * Where a level is not finite in double precision the next one is used, with an error below
 * 10⁻³⁰⁰. Returns −Infinity when the iterate is not defined (the logarithm of a number ≤ 0).
 */
export function towerLog10(t: Tower, level: 1 | 2 | 3): number {
  const [l0, l1, l2] = t.ln;
  const g1 = Number.isFinite(l0) ? l0 * LOG10E : Infinity;
  const g2 = Number.isFinite(l0) ? (g1 > 0 ? Math.log10(g1) : -Infinity) : l1 * LOG10E + LOG10_LOG10E;
  if (level === 1) return g1;
  if (level === 2) return g2;
  if (Number.isFinite(g2)) return g2 > 0 ? Math.log10(g2) : -Infinity;
  return l2 * LOG10E + LOG10_LOG10E;
}

/** log₁₀ iterated `level` times for an ordinary positive number; −Infinity where undefined. */
export function iteratedLog10(x: number, level: 1 | 2 | 3): number {
  let v = x;
  for (let i = 0; i < level; i++) v = v > 0 ? Math.log10(v) : -Infinity;
  return v;
}

export type BoundId = 'schmidt' | 'ess' | 'allen' | 'amoroso-viada';

export interface ZeroBound {
  id: BoundId;
  author: string;
  year: number;
  /** The bound as published, for display. */
  formula: string;
  /** Which sequences it covers. */
  scope: string;
  citation: string;
  /** The smallest order it is stated for. */
  minOrder: number;
}

export const ZERO_BOUNDS: readonly ZeroBound[] = [
  {
    id: 'schmidt',
    author: 'Schmidt',
    year: 1999,
    formula: 'exp exp exp(3t log t)',
    scope: 'non-degenerate, order t',
    citation: 'W. M. Schmidt, “The zero multiplicity of linear recurrence sequences”, Acta Math. 182 (1999)',
    minOrder: 2,
  },
  {
    id: 'ess',
    author: 'Evertse, Schlickewei and Schmidt',
    year: 2002,
    formula: 'exp((6t)³ᵗ)',
    scope: 'simple and non-degenerate, order t ≥ 3',
    citation: 'J.-H. Evertse, H. P. Schlickewei and W. M. Schmidt, Annals of Math. 155 (2002)',
    minOrder: 3,
  },
  {
    id: 'allen',
    author: 'Allen',
    year: 2007,
    formula: 'exp exp exp(√(11t) log t)',
    scope: 'non-degenerate, order t',
    citation: 'P. B. Allen, J. Number Theory 126 (2007)',
    minOrder: 2,
  },
  {
    id: 'amoroso-viada',
    author: 'Amoroso and Viada',
    year: 2011,
    formula: '(8kᵃ)^(8k⁶ᵃ)',
    scope: 'non-degenerate, k distinct roots of multiplicity ≤ a',
    citation: 'F. Amoroso and E. Viada, Acta Arith. 147 (2011), Theorem 1.2',
    minOrder: 2,
  },
];

/** Amoroso and Viada’s bound (8kᵃ)^(8k^(6a)) as a tower: ln ln N = ln 8 + 6a·ln k + ln(ln 8 + a·ln k). */
export function amorosoViadaTower(k: number, a: number): Tower {
  const inner = Math.log(8) + a * Math.log(k);
  return towerFromLn2(Math.log(8) + 6 * a * Math.log(k) + Math.log(inner));
}

/**
 * The largest Amoroso–Viada bound over the root patterns an order-t sequence can have: k distinct
 * roots with largest multiplicity a need k + a − 1 ≤ t. The bound grows in both k and a, so the
 * maximum is on that line; it is found by trying every split.
 */
export function amorosoViadaWorst(t: number): { tower: Tower; k: number; a: number } {
  let best = { tower: amorosoViadaTower(t, 1), k: t, a: 1 };
  for (let a = 1; a <= t; a++) {
    const k = t - a + 1;
    const tower = amorosoViadaTower(k, a);
    if (towerLog10(tower, 2) > towerLog10(best.tower, 2)) best = { tower, k, a };
  }
  return best;
}

/** The bound of each paper at order t, as a tower; null where it is not stated for that order. */
export function boundTower(id: BoundId, t: number, { simple = false }: { simple?: boolean } = {}): Tower | null {
  const b = ZERO_BOUNDS.find((x) => x.id === id);
  if (!b || t < b.minOrder) return null;
  switch (id) {
    case 'schmidt':
      return towerFromLn3(3 * t * Math.log(t));
    case 'allen':
      return towerFromLn3(Math.sqrt(11 * t) * Math.log(t));
    case 'ess':
      // ln N = (6t)^(3t), so ln ln N = 3t·ln(6t).
      return towerFromLn2(3 * t * Math.log(6 * t));
    case 'amoroso-viada':
      return simple ? amorosoViadaTower(t, 1) : amorosoViadaWorst(t).tower;
  }
}

/**
 * How many decimal digits N has, as display text: “617”, “8.61 × 10¹⁰” or “10^8,548” (written with a
 * single caret so the page can typeset it as a power). Uses log₁₀ log₁₀ N, or its logarithm when that
 * is itself too big to print.
 */
export function describeDigits(t: Tower): string {
  const g2 = towerLog10(t, 2);
  if (!Number.isFinite(g2)) return `10^(${sci(towerLog10(t, 3))})`;
  if (g2 < 6) return Math.floor(10 ** towerLog10(t, 2) + 1e-9 + 1).toLocaleString('en-US');
  if (g2 < 15) return sci(10 ** g2);
  return `10^${g2 < 1e6 ? Math.round(g2).toLocaleString('en-US') : `(${sci(g2)})`}`;
}

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const supDigits = (n: number) =>
  String(n)
    .split('')
    .map((d) => (d === '-' ? '⁻' : SUP[Number(d)]))
    .join('');

/** x as “8.61 × 10¹⁰”, or plainly when below 10⁶. */
function sci(x: number): string {
  if (x < 1e6) return x < 100 ? x.toFixed(1) : Math.round(x).toLocaleString('en-US');
  const e = Math.floor(Math.log10(x));
  return `${(x / 10 ** e).toFixed(2)} × 10${supDigits(e)}`;
}

/* ------------------------------------------------------------------ */
/* A census of small order-3 recurrences                               */
/* ------------------------------------------------------------------ */

/** Two primes below 2²⁶: products stay below 2⁵², so the census runs in ordinary arithmetic. */
const P1 = 67108859;
const P2 = 67108837;

const modP = (x: number, p: number) => ((x % p) + p) % p;

export interface CensusSettings {
  /** Coefficients a₁, a₂, a₃ range over −coeffRange, …, coeffRange (a₃ ≠ 0). */
  coeffRange: number;
  /** Starting values range over −initRange, …, initRange. */
  initRange: number;
  /** Count the zeros among u(0), …, u(horizon − 1). */
  horizon: number;
}

export interface CensusRecord {
  coeffs: [number, number, number];
  init: [number, number, number];
  zeros: number[];
}

/** One normalised class per sequence: see `isNormalised`. */
export interface CensusState {
  settings: CensusSettings;
  /** Position in the enumeration. */
  cursor: number;
  total: number;
  done: boolean;
  /** Sequences examined (after normalisation). */
  examined: number;
  /** Skipped: the coefficients have a root-of-unity ratio (exact test). */
  degenerate: number;
  /** Skipped: the starting values make it satisfy a recurrence of order below 3. */
  lowerOrder: number;
  /** histogram[z] = number of non-degenerate sequences with exactly z zeros below the horizon. */
  histogram: number[];
  /** Sequences with the most zeros so far (up to `keep`). */
  records: CensusRecord[];
  /** Sequences with at least four zeros, kept for display (capped). */
  many: CensusRecord[];
}

const KEEP = 24;

/**
 * Trivial symmetries are normalised away so that each family is counted once:
 *  - u and c·u have the same zeros, so the starting values must have gcd 1 and their first nonzero
 *    entry positive;
 *  - u(n) and (−1)ⁿu(n) have the same zeros; the second has coefficients (−a₁, a₂, −a₃), so we keep
 *    a₁ > 0, or a₁ = 0 and a₃ > 0.
 * Shifts n → n + s are not normalised (they change which zeros fall at n ≥ 0).
 */
export function isNormalised(coeffs: readonly number[], init: readonly number[]): boolean {
  const [a1, , a3] = coeffs;
  if (a3 === 0) return false;
  if (a1 < 0 || (a1 === 0 && a3 < 0)) return false;
  const first = init.find((v) => v !== 0);
  if (first === undefined || first < 0) return false;
  let g = 0;
  for (const v of init) g = gcdNum(g, Math.abs(v));
  return g === 1;
}

const gcdNum = (a: number, b: number): number => (b === 0 ? a : gcdNum(b, a % b));

export function newCensus(settings: CensusSettings): CensusState {
  const B = Math.max(1, Math.floor(settings.coeffRange));
  const C = Math.max(1, Math.floor(settings.initRange));
  const span = (2 * B + 1) ** 3 * (2 * C + 1) ** 3;
  return {
    settings: { coeffRange: B, initRange: C, horizon: Math.max(8, Math.floor(settings.horizon)) },
    cursor: 0,
    total: span,
    done: false,
    examined: 0,
    degenerate: 0,
    lowerOrder: 0,
    histogram: [],
    records: [],
    many: [],
  };
}

/** Decode an enumeration index into coefficients and starting values. */
function decode(index: number, B: number, C: number): { coeffs: [number, number, number]; init: [number, number, number] } {
  const wb = 2 * B + 1;
  const wc = 2 * C + 1;
  let i = index;
  const init: number[] = [];
  for (let j = 0; j < 3; j++) {
    init.push((i % wc) - C);
    i = Math.floor(i / wc);
  }
  const coeffs: number[] = [];
  for (let j = 0; j < 3; j++) {
    coeffs.push((i % wb) - B);
    i = Math.floor(i / wb);
  }
  return { coeffs: coeffs as [number, number, number], init: init as [number, number, number] };
}

/**
 * The Hankel determinant det[u(i + j)], 0 ≤ i, j ≤ 2. It vanishes exactly when the sequence satisfies
 * a recurrence of order below 3, so a nonzero value means the sequence genuinely has order 3.
 */
export function hankel3(coeffs: readonly number[], init: readonly number[]): bigint {
  const u = terms(makeRecurrence(coeffs, init), 5).values;
  const [a, b, c, d, e] = u;
  return a * (c * e - d * d) - b * (b * e - c * d) + c * (b * d - c * c);
}

/** The zeros of an order-3 recurrence below the horizon: found modulo two primes, confirmed exactly. */
export function zerosBelow(coeffs: readonly number[], init: readonly number[], horizon: number): number[] {
  let x0 = modP(init[0], P1), x1 = modP(init[1], P1), x2 = modP(init[2], P1);
  let y0 = modP(init[0], P2), y1 = modP(init[1], P2), y2 = modP(init[2], P2);
  const a1 = modP(coeffs[0], P1), a2 = modP(coeffs[1], P1), a3 = modP(coeffs[2], P1);
  const b1 = modP(coeffs[0], P2), b2 = modP(coeffs[1], P2), b3 = modP(coeffs[2], P2);
  const candidates: number[] = [];
  for (let n = 0; n < horizon; n++) {
    if (x0 === 0 && y0 === 0) candidates.push(n);
    const xn = (((a1 * x2) % P1) + ((a2 * x1) % P1) + ((a3 * x0) % P1)) % P1;
    const yn = (((b1 * y2) % P2) + ((b2 * y1) % P2) + ((b3 * y0) % P2)) % P2;
    x0 = x1; x1 = x2; x2 = xn;
    y0 = y1; y1 = y2; y2 = yn;
  }
  if (!candidates.length) return [];
  const last = candidates[candidates.length - 1];
  const exact = terms(makeRecurrence(coeffs, init), last + 1, 1e6).values;
  return candidates.filter((n) => exact[n] === ZERO);
}

/** Advance the census by up to `steps` enumeration indices. Mutates and returns the state. */
export function advanceCensus(state: CensusState, steps: number, degenerateCache: Map<string, boolean>): CensusState {
  const { coeffRange: B, initRange: C, horizon } = state.settings;
  const end = Math.min(state.total, state.cursor + steps);
  for (let idx = state.cursor; idx < end; idx++) {
    const { coeffs, init } = decode(idx, B, C);
    if (!isNormalised(coeffs, init)) continue;
    const key = coeffs.join(',');
    let deg = degenerateCache.get(key);
    if (deg === undefined) {
      deg = isDegenerate(coeffs.map((c) => BigInt(c)));
      degenerateCache.set(key, deg);
    }
    if (deg) {
      state.degenerate++;
      continue;
    }
    if (hankel3(coeffs, init) === ZERO) {
      state.lowerOrder++;
      continue;
    }
    state.examined++;
    const zeros = zerosBelow(coeffs, init, horizon);
    const z = zeros.length;
    while (state.histogram.length <= z) state.histogram.push(0);
    state.histogram[z]++;
    const rec: CensusRecord = { coeffs, init, zeros };
    if (z >= 4 && state.many.length < 400) state.many.push(rec);
    const best = state.records.length ? state.records[0].zeros.length : -1;
    if (z > best) state.records = [rec];
    else if (z === best && state.records.length < KEEP) state.records = [...state.records, rec]; // a new array, so memos keyed on it see the change
  }
  state.cursor = end;
  state.done = end >= state.total;
  return state;
}

/** Run a whole census synchronously (for tests and small boxes). */
export function runCensus(settings: CensusSettings): CensusState {
  const s = newCensus(settings);
  const cache = new Map<string, boolean>();
  while (!s.done) advanceCensus(s, 50000, cache);
  return s;
}

/* ------------------------------------------------------------------ */
/* Is it Berstel’s sequence in disguise?                               */
/* ------------------------------------------------------------------ */

export const BERSTEL: Recurrence = makeRecurrence([2, -4, 4], [0, 0, 1]);

/**
 * Berstel’s sequence run backwards and rescaled: the integer sequence with w(n) proportional to
 * 2ⁿ·u(13 − n). Reversing u(n + 3) = 2u(n + 2) − 4u(n + 1) + 4u(n)
 * gives coefficients 1, −1/2, 1/4, and multiplying by 2ⁿ clears the denominators: 2, −2, 2. Its zeros
 * are 13 minus Berstel’s: 0, 7, 9, 12, 13 and −39.
 */
export const BERSTEL_REVERSED: Recurrence = makeRecurrence([2, -2, 2], [0, 2, 1]);

export interface TrivialRelation {
  /** v(n) is proportional to u(n + shift), or to (−1)ⁿu(n + shift) when twisted. */
  shift: number;
  twisted: boolean;
}

/**
 * Whether v is a trivial transform of u: v(n) = c·(±1)ⁿ·u(n + s) for a rational c ≠ 0 and a shift s
 * in [minShift, maxShift]. Negative shifts use u run backwards (lib/skolem/recurrence.ts,
 * backwardScaled), so a shift that starts before u(0) is recognised too. Both must have order 3.
 */
export function trivialRelation(v: Recurrence, u: Recurrence, minShift = -12, maxShift = 80): TrivialRelation | null {
  const k = u.coeffs.length;
  if (v.coeffs.length !== k) return null;
  const twist = (cs: readonly bigint[]) => cs.map((c, i) => (i % 2 === 0 ? -c : c));
  for (const twisted of [false, true]) {
    const target = twisted ? twist(u.coeffs) : u.coeffs;
    if (!target.every((c, i) => c === v.coeffs[i])) continue;
    // Values of u, scaled to integers, on a window starting at s.
    const forward = terms(u, maxShift + k + 1, 1e6).values;
    const back = backwardScaled(u, Math.max(0, -minShift)) ?? null;
    const ak = u.coeffs[k - 1];
    for (let s = minShift; s <= maxShift; s++) {
      const w: bigint[] = [];
      for (let j = 0; j < k; j++) {
        const n = s + j;
        if (n >= 0) {
          // Scale by a_k^(−s) when s < 0 so every entry is an integer.
          let x = forward[n];
          for (let t = 0; t < -s; t++) x *= ak;
          w.push(x);
        } else {
          if (!back) break;
          // u(n) = V_m / a_kᵐ with m = −n; times a_k^(−s) gives V_m·a_k^(j).
          let x = back[-n];
          for (let t = 0; t < j; t++) x *= ak;
          w.push(x);
        }
      }
      if (w.length < k) continue;
      const ww = twisted ? w.map((x, j) => (j % 2 === 1 ? -x : x)) : w;
      if (proportional(ww, v.init)) return { shift: s, twisted };
    }
  }
  return null;
}

/** Are two integer vectors nonzero multiples of each other? */
function proportional(a: readonly bigint[], b: readonly bigint[]): boolean {
  if (a.every((x) => x === ZERO) || b.every((x) => x === ZERO)) return false;
  for (let i = 0; i < a.length; i++) for (let j = 0; j < a.length; j++) if (a[i] * b[j] !== a[j] * b[i]) return false;
  return true;
}
