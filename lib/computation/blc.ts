/**
 * Binary lambda calculus (John Tromp, "Binary lambda calculus and combinatory logic", 2006 and
 * later revisions) as a toy prefix-free machine for Chaitin's Ω (Chaitin, "A theory of program
 * size formally identical to information theory", Journal of the ACM 22, 1975).
 *
 * A closed lambda term in de Bruijn notation is written in bits as
 *   λM → 00 M,   M N → 01 M N,   variable i (bound by the i-th enclosing λ) → 1ⁱ0.
 * No term's code is the start of another's, so the codes are a prefix-free set of programs, and
 * Ω = Σ 2^−|p| over the closed terms p that have a normal form is a number between 0 and 1 (the
 * halting probability of this machine). It cannot be computed, but it can be approached from
 * below: enumerate terms by length, reduce each in normal order within a budget, and add 2^−|p|
 * for those that reach a normal form. Terms that come back to an earlier term exactly are proved
 * never to halt; the rest are undecided within the budget.
 */

export type Db = { t: 'var'; i: number } | { t: 'lam'; b: Db } | { t: 'app'; f: Db; a: Db };

/** Number of closed-under-depth terms of exactly n bits with d enclosing λs, memoised. */
const ZERO = BigInt(0);
const ONE = BigInt(1);

const memo = new Map<string, bigint>();
export function countTerms(n: number, d = 0): bigint {
  if (n < 2) return ZERO;
  const key = `${n},${d}`;
  const hit = memo.get(key);
  if (hit !== undefined) return hit;
  let c = ZERO;
  // A variable 1^i 0 with 1 ≤ i ≤ d has n = i + 1 bits.
  if (n - 1 >= 1 && n - 1 <= d) c += ONE;
  // λ: 2 bits then a body with one more binder.
  c += countTerms(n - 2, d + 1);
  // Application: 2 bits then two terms.
  for (let k = 2; k <= n - 4; k++) c += countTerms(k, d) * countTerms(n - 2 - k, d);
  memo.set(key, c);
  return c;
}

/** The k-th term (0-based, in a fixed order) of exactly n bits with d enclosing λs. */
export function unrank(n: number, d: number, k: bigint): Db {
  if (n - 1 >= 1 && n - 1 <= d) {
    if (k === ZERO) return { t: 'var', i: n - 1 };
    k -= ONE;
  }
  const lams = countTerms(n - 2, d + 1);
  if (k < lams) return { t: 'lam', b: unrank(n - 2, d + 1, k) };
  k -= lams;
  for (let a = 2; a <= n - 4; a++) {
    const left = countTerms(a, d);
    const right = countTerms(n - 2 - a, d);
    const block = left * right;
    if (k < block) return { t: 'app', f: unrank(a, d, k / right), a: unrank(n - 2 - a, d, k % right) };
    k -= block;
  }
  throw new Error('index out of range');
}

export function encodeDb(m: Db): string {
  if (m.t === 'var') return '1'.repeat(m.i) + '0';
  if (m.t === 'lam') return '00' + encodeDb(m.b);
  return '01' + encodeDb(m.f) + encodeDb(m.a);
}

/** Parse a bit string as one closed term (all of it), or null. */
export function decodeDb(bits: string): Db | null {
  let i = 0;
  const go = (d: number, depth: number): Db | null => {
    if (depth > 500 || i >= bits.length) return null;
    if (bits[i] === '1') {
      let n = 0;
      while (bits[i] === '1') {
        n++;
        i++;
      }
      if (bits[i] !== '0' || n > d) return null;
      i++;
      return { t: 'var', i: n };
    }
    if (bits[i + 1] === undefined) return null;
    const second = bits[i + 1];
    i += 2;
    if (second === '0') {
      const b = go(d + 1, depth + 1);
      return b && { t: 'lam', b };
    }
    const f = go(d, depth + 1);
    if (!f) return null;
    const a = go(d, depth + 1);
    return a && { t: 'app', f, a };
  };
  const m = go(0, 0);
  return m && i === bits.length ? m : null;
}

/** Print with λ and de Bruijn indices, e.g. λ(1 1). */
export function showDb(m: Db): string {
  if (m.t === 'var') return String(m.i);
  if (m.t === 'lam') return `λ${showDb(m.b)}`;
  const f = m.f.t === 'lam' ? `(${showDb(m.f)})` : showDb(m.f);
  const a = m.a.t === 'var' ? showDb(m.a) : `(${showDb(m.a)})`;
  return `${f} ${a}`;
}

function sizeDb(m: Db): number {
  return m.t === 'var' ? 1 : m.t === 'lam' ? 1 + sizeDb(m.b) : 1 + sizeDb(m.f) + sizeDb(m.a);
}

/** Add `by` to every variable at least `cutoff`. */
function shift(m: Db, by: number, cutoff = 1): Db {
  if (m.t === 'var') return m.i >= cutoff ? { t: 'var', i: m.i + by } : m;
  if (m.t === 'lam') return { t: 'lam', b: shift(m.b, by, cutoff + 1) };
  return { t: 'app', f: shift(m.f, by, cutoff), a: shift(m.a, by, cutoff) };
}

/** Substitute n for variable `j` in m, lowering the variables above it. */
function subst(m: Db, j: number, n: Db): Db {
  if (m.t === 'var') return m.i === j ? shift(n, j - 1) : m.i > j ? { t: 'var', i: m.i - 1 } : m;
  if (m.t === 'lam') return { t: 'lam', b: subst(m.b, j + 1, n) };
  return { t: 'app', f: subst(m.f, j, n), a: subst(m.a, j, n) };
}

/** One normal-order (leftmost outermost) β-step, or null in normal form. */
export function stepDb(m: Db): Db | null {
  if (m.t === 'var') return null;
  if (m.t === 'lam') {
    const b = stepDb(m.b);
    return b && { t: 'lam', b };
  }
  if (m.f.t === 'lam') return subst(m.f.b, 1, m.a);
  const f = stepDb(m.f);
  if (f) return { t: 'app', f, a: m.a };
  const a = stepDb(m.a);
  return a && { t: 'app', f: m.f, a };
}

export type Verdict = 'halts' | 'loops' | 'undecided';

/**
 * Reduce in normal order until a normal form ('halts'), an exact repeat of an earlier term ('loops',
 * a proof that it never halts, since normal order is deterministic), or the step or size budget
 * ('undecided').
 */
export function judge(m: Db, maxSteps = 200, maxSize = 400): { verdict: Verdict; steps: number } {
  const seen = new Set<string>();
  let cur = m;
  for (let steps = 0; steps <= maxSteps; steps++) {
    const key = encodeDb(cur);
    if (seen.has(key)) return { verdict: 'loops', steps };
    seen.add(key);
    const next = stepDb(cur);
    if (!next) return { verdict: 'halts', steps };
    if (sizeDb(next) > maxSize) return { verdict: 'undecided', steps: steps + 1 };
    cur = next;
  }
  return { verdict: 'undecided', steps: maxSteps };
}

export interface OmegaProgress {
  /** Program length being enumerated now (bits). */
  length: number;
  /** Terms of every length up to and including the finished ones. */
  terms: number;
  halting: number;
  looping: number;
  undecided: number;
  /** Σ 2^−|p| over the halting terms: a lower bound on Ω. */
  lower: number;
  /** Σ 2^−|p| over the terms proved to loop. */
  loopMass: number;
  /** Σ 2^−|p| over the undecided terms. */
  undecidedMass: number;
  /** Per length: [halting, looping, undecided] counts. */
  byLength: Map<number, [number, number, number]>;
  /** The longest-running term that halted, with its steps. */
  slowest: { code: string; steps: number } | null;
  done: boolean;
}

/** Enumerate closed terms by length up to `maxLength` bits, judging each, in chunks. */
export class OmegaSearch {
  private n = 4;
  private k = ZERO;
  private readonly p: OmegaProgress = {
    length: 4,
    terms: 0,
    halting: 0,
    looping: 0,
    undecided: 0,
    lower: 0,
    loopMass: 0,
    undecidedMass: 0,
    byLength: new Map(),
    slowest: null,
    done: false,
  };

  constructor(
    readonly maxLength = 24,
    readonly maxSteps = 200,
  ) {}

  advance(budget = 500): OmegaProgress {
    let work = 0;
    while (!this.p.done && work < budget) {
      if (this.k >= countTerms(this.n)) {
        if (this.n >= this.maxLength) {
          this.p.done = true;
          break;
        }
        this.n++;
        this.k = ZERO;
        this.p.length = this.n;
        continue;
      }
      const m = unrank(this.n, 0, this.k++);
      const { verdict, steps } = judge(m, this.maxSteps);
      work += 1 + steps;
      const w = 2 ** -this.n;
      const row = this.p.byLength.get(this.n) ?? [0, 0, 0];
      this.p.terms++;
      if (verdict === 'halts') {
        this.p.halting++;
        this.p.lower += w;
        row[0]++;
        if (!this.p.slowest || steps > this.p.slowest.steps) this.p.slowest = { code: encodeDb(m), steps };
      } else if (verdict === 'loops') {
        this.p.looping++;
        this.p.loopMass += w;
        row[1]++;
      } else {
        this.p.undecided++;
        this.p.undecidedMass += w;
        row[2]++;
      }
      this.p.byLength.set(this.n, row);
    }
    return this.progress();
  }

  progress(): OmegaProgress {
    return { ...this.p, byLength: new Map(this.p.byLength), slowest: this.p.slowest && { ...this.p.slowest } };
  }
}

/** The first `digits` bits after the binary point of x in [0, 1). */
export function binaryDigits(x: number, digits = 24): string {
  let out = '';
  let v = x;
  for (let i = 0; i < digits; i++) {
    v *= 2;
    const b = v >= 1 ? 1 : 0;
    out += b;
    v -= b;
  }
  return out;
}
