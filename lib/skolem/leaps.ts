/**
 * The long line of dolphins in the module’s opening picture: one for each term of a recurrence.
 *
 * Every sign, and so every zero, is settled in whole numbers. A term far along the line has millions
 * of digits, so it is held as a BigInt of a few hundred bits, a power of two, and a bound on what was
 * cut off. The sign counts as known only when the number is larger than that bound. If it is not,
 * the sum is done again with more bits, and in the end with all of them.
 *
 * Two things make a few hundred bits enough:
 *  - u(N + j) = Σᵢ Fᵢ(j)·u(N + i), where the Fᵢ are the sequences that start 0, …, 1, …, 0. The Fᵢ(j)
 *    are exact, so one power of the companion matrix serves a whole stretch of the line.
 *  - A degenerate recurrence is first split into its classes n ≡ r (mod L), none of them degenerate.
 *    Otherwise a small class could drown in the bits cut off from a large one. A class that vanishes
 *    k times running vanishes for ever, which is the proof that a chain of zeros never ends.
 *
 * Only the height of a dolphin uses floating point: its number divided by A·n^d·ρⁿ, the size that the
 * largest characteristic roots give at that place. The sign and the zero never come from there.
 */
import { ZERO, abs, digitCount, sign } from './bigint';
import { cabs } from './complex';
import { analyseDegeneracy, subsequence } from './degenerate';
import { analyseDominant, minimalRecurrence } from './dominant';
import { type Matrix, ModularZeroSearch, type Recurrence, companion, identity, makeRecurrence, nthTerm, order, terms } from './recurrence';

/** The furthest place the line can be asked for */
export const LAST_PLACE = 999_999_999;

/** What is known about one term */
export interface Leap {
  /** Exact */
  sign: -1 | 0 | 1;
  /** |u(n)| over the usual size at that place: 1 is as large as they come, roughly */
  share: number;
  /** log₁₀|u(n)|, −Infinity for zero */
  log10: number;
}

/* ---- numbers with a few hundred bits ---- */

/** Each entry stands for itself times 2^shift, and is at most `slack` of those units out */
interface Rough { rows: Matrix; shift: number; slack: bigint }

const bitLength = (x: bigint): number => (x === ZERO ? 0 : abs(x).toString(16).length * 4);

const largest = (rows: Matrix): bigint => rows.reduce((m, row) => row.reduce((a, x) => (abs(x) > a ? abs(x) : a), m), ZERO);

function cut({ rows, shift, slack }: Rough, bits: number): Rough {
  const extra = bitLength(largest(rows)) - bits;
  if (extra <= 0) return { rows, shift, slack };
  const by = BigInt(extra);
  return { rows: rows.map((row) => row.map((x) => x >> by)), shift: shift + extra, slack: (slack >> by) + BigInt(2) };
}

function times(a: Rough, b: Rough, bits: number): Rough {
  const rows = a.rows.map((row) => b.rows[0].map((_, j) => row.reduce((s, x, t) => s + x * b.rows[t][j], ZERO)));
  const slack = BigInt(b.rows.length) * (largest(a.rows) * b.slack + largest(b.rows) * a.slack + a.slack * b.slack);
  return cut({ rows, shift: a.shift + b.shift, slack }, bits);
}

const STRETCH = 256;
const BITS = 256;

/** One sequence that is not degenerate */
class Strand {
  /** Fᵢ(j) */
  private readonly basis: bigint[][];
  private readonly powers = new Map<number, Rough[]>();

  constructor(private readonly rec: Recurrence) {
    const k = order(rec);
    this.basis = Array.from({ length: k }, (_, i) => terms(makeRecurrence(rec.coeffs, rec.init.map((_, j) => (i === j ? 1 : 0))), STRETCH, Infinity).values);
  }

  /** (u(N), …, u(N + k − 1)) */
  private state(N: number, bits: number): Rough {
    const squares = this.powers.get(bits) ?? [{ rows: companion(this.rec.coeffs), shift: 0, slack: ZERO }];
    this.powers.set(bits, squares);
    let product: Rough = { rows: identity(order(this.rec)), shift: 0, slack: ZERO };
    for (let b = 0, left = N; left > 0; b++, left = Math.floor(left / 2)) {
      if (squares.length <= b) squares.push(times(squares[b - 1], squares[b - 1], bits));
      if (left % 2) product = times(squares[b], product, bits);
    }
    return times(product, { rows: this.rec.init.map((x) => [x]), shift: 0, slack: ZERO }, bits);
  }

  private sum(state: Rough, j: number): { value: bigint; slack: bigint } {
    let [value, slack] = [ZERO, ZERO];
    this.basis.forEach((F, i) => { value += F[j] * state.rows[i][0]; slack += abs(F[j]) * state.slack; });
    return { value, slack };
  }

  private weigh(value: bigint, shift: number): { sign: -1 | 0 | 1; log2: number } {
    const spare = Math.max(0, bitLength(value) - 60);
    return { sign: sign(value), log2: value === ZERO ? -Infinity : Math.log2(Number(abs(value) >> BigInt(spare))) + spare + shift };
  }

  /** The terms at N, …, N + STRETCH − 1, with N a multiple of STRETCH */
  stretch(N: number): { sign: -1 | 0 | 1; log2: number }[] {
    const state = this.state(N, BITS);
    return Array.from({ length: STRETCH }, (_, j) => {
      let { value, slack } = this.sum(state, j);
      let shift = state.shift;
      for (let bits = BITS * 4; slack > ZERO && abs(value) <= slack; bits *= 4) {
        if (bits > 70_000) { [value, slack, shift] = [nthTerm(this.rec, N + j), ZERO, 0]; break; }
        const finer = this.state(N, bits);
        ({ value, slack } = this.sum(finer, j));
        shift = finer.shift;
      }
      return this.weigh(value, shift);
    });
  }
}

/* ---- the line ---- */

/** Terms of one recurrence at any place up to LAST_PLACE, with exact signs */
export class Leaps {
  /** From place `from` on, the terms split into `period` classes, and those in `chains` are zero for ever */
  readonly from: number;
  readonly period: number;
  readonly chains: ReadonlySet<number>;
  private readonly strands: (Strand | null)[] = [];
  private readonly first: bigint[];
  private readonly kept = new Map<string, { sign: -1 | 0 | 1; log2: number }[]>();
  /** log₂ of the usual size at place n is size + degree·log₂ n + n·growth */
  private readonly size: number = 0;
  private readonly degree: number = 0;
  private readonly growth: number = 0;

  constructor(readonly rec: Recurrence) {
    const k = order(rec);
    // A root at 0 touches only the first terms
    let s = 0;
    while (s < k && rec.coeffs[k - 1 - s] === ZERO) s++;
    this.from = s;
    this.first = rec.init.slice(0, s);
    const chains = new Set<number>();
    this.chains = chains;
    const tail = s === k ? null : makeRecurrence(rec.coeffs.slice(0, k - s), terms(rec, k, Infinity).values.slice(s));
    if (!tail) {
      this.period = 1;
      chains.add(0);
      this.strands.push(null);
      return;
    }
    this.period = analyseDegeneracy(tail.coeffs).period;
    for (let r = 0; r < this.period; r++) {
      const part = minimalRecurrence(this.period === 1 ? tail : subsequence(tail, this.period, r));
      this.strands.push(part && new Strand(part));
      if (!part) chains.add(r);
    }
    const { dominant } = analyseDominant(tail);
    if (!dominant.length) return;
    const most = Math.max(...dominant.flatMap((p) => p.poly.map((c) => cabs(c))));
    const degrees = dominant.map((p) => p.poly.reduce((d, c, j) => (cabs(c) > 1e-9 * most ? j : d), -1));
    this.degree = Math.max(0, ...degrees);
    const sum = dominant.reduce((a, p, i) => a + (degrees[i] === this.degree ? cabs(p.poly[this.degree]) : 0), 0);
    this.growth = Math.log2(dominant[0].root.modulus);
    this.size = Math.log2(sum || 1) - s * this.growth;
  }

  private raw(n: number): { sign: -1 | 0 | 1; log2: number } {
    if (n < this.from) return { sign: sign(this.first[n]), log2: this.first[n] === ZERO ? -Infinity : Math.log2(Math.abs(Number(this.first[n]))) };
    const r = (n - this.from) % this.period;
    const strand = this.strands[r];
    if (!strand) return { sign: 0, log2: -Infinity };
    const m = (n - this.from - r) / this.period;
    const N = m - (m % STRETCH);
    const key = `${r}:${N}`;
    let stretch = this.kept.get(key);
    if (!stretch) {
      stretch = strand.stretch(N);
      if (this.kept.size > 80) this.kept.delete(this.kept.keys().next().value!);
      this.kept.set(key, stretch);
    }
    return stretch[m - N];
  }

  at(n: number): Leap {
    const { sign: s, log2 } = this.raw(n);
    const usual = this.size + this.degree * Math.log2(Math.max(1, n)) + n * this.growth;
    return { sign: s, share: s === 0 ? 0 : Math.max(Number.MIN_VALUE, 2 ** Math.min(200, log2 - usual)), log10: log2 * Math.LOG10E * Math.LN2 };
  }

  /** Whether the zero at n belongs to a chain that never ends */
  chained(n: number): boolean { return n >= this.from && this.chains.has((n - this.from) % this.period); }

  /** The term itself, while it is short enough to be written out */
  exact(n: number): bigint | null {
    if (this.at(n).log10 > 17.5) return null;
    return n < 3000 ? terms(this.rec, n + 1, Infinity).values[n] : nthTerm(this.rec, n);
  }

  /** How many digits it has */
  digits(n: number): number {
    const x = this.exact(n);
    return x === null ? Math.floor(this.at(n).log10) + 1 : digitCount(x);
  }
}

/* ---- heights ---- */

/** In metres. Nothing but a zero may come nearer to the surface than `air` above it or `water` below it. */
export const REACH = { air: 0.5, water: 0.68, top: 2.45 } as const;

/**
 * How high above the sea the middle of a dolphin is drawn, or how deep below. It keeps the sign, is 0
 * only for an exact zero, and a larger share is always further from the surface.
 */
export function lift(s: -1 | 0 | 1, share: number): number {
  if (s === 0) return 0;
  const least = s > 0 ? REACH.air : REACH.water;
  return s * (least + ((REACH.top - least) * 1.4 * share) / (share + 0.4));
}

/** A number this small for its place is a near miss */
export const NEAR_MISS = 0.02;

/** The first near miss after place n, or the nearest to one within reach if there is none */
export function nextNearMiss(line: Leaps, n: number, reach = 1500): number | null {
  let [best, least] = [null as number | null, Infinity];
  for (let m = n + 1; m <= Math.min(LAST_PLACE, n + reach); m++) {
    const { sign: s, share } = line.at(m);
    if (s === 0 || share >= least) continue;
    [best, least] = [m, share];
    if (share < NEAR_MISS) break;
  }
  return best;
}

/* ---- the hunt for zeros ---- */

/**
 * Goes along the line from place 0 and finds every zero. A term that is not divisible by one of four
 * primes is not zero, and the few that are divisible by all four are looked at exactly.
 */
export class ZeroHunt {
  /** Every place below this has been settled */
  checked = 0;
  /** Zeros outside the chains */
  readonly strays: number[] = [];
  private readonly search: ModularZeroSearch;
  private seen = 0;

  constructor(private readonly line: Leaps, readonly until = 1_000_000) { this.search = new ModularZeroSearch(line.rec); }

  get done() { return this.checked >= this.until; }

  advance(steps: number): void {
    this.search.advance(Math.min(steps, this.until - this.checked));
    const { candidates } = this.search;
    for (; this.seen < candidates.length; this.seen++) {
      const n = candidates[this.seen];
      if (!this.line.chained(n) && this.line.at(n).sign === 0) this.strays.push(n);
    }
    this.checked = this.search.checked;
  }

  /** The first zero after place n among those settled, or null */
  after(n: number): number | null {
    const stray = this.strays.find((z) => z > n) ?? Infinity;
    let chain = Infinity;
    for (let m = Math.max(n + 1, this.line.from); m < Math.max(n + 1, this.line.from) + this.line.period; m++) if (this.line.chained(m)) { chain = m; break; }
    const next = Math.min(stray, chain);
    return Number.isFinite(next) && next <= LAST_PLACE ? next : null;
  }
}
