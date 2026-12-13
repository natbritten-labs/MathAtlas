/**
 * Irrational numbers a and b with aᵇ rational, in a family where everything can be decided.
 *
 * The family: a = 2^(p + q√2) and b = r + s√2 with p, q, r, s rational. Then
 * aᵇ = 2^((p + q√2)(r + s√2)), and exponents multiply exactly in ℚ(√2):
 *   (p + q√2)(r + s√2) = (pr + 2qs) + (ps + qr)√2.
 *
 * What is known about a number 2^(x + y√2):
 *  - y = 0: it is 2ˣ, rational exactly when x is an integer. Elementary: if 2^(m/n) = u/v in
 *    lowest terms then 2ᵐvⁿ = uⁿ, and comparing powers of 2 forces n | m.
 *  - y ≠ 0: the exponent is a real quadratic irrational. Then 2^(x + y√2) is transcendental, so
 *    irrational: Kuzmin (1930) for real quadratic exponents, Gelfond and Schneider (1934) for
 *    every irrational algebraic exponent. Without those theorems the question is open, and the
 *    demo says “not known” in its elementary mode.
 *
 * b = r + s√2 is irrational exactly when s ≠ 0, because √2 is irrational.
 */

export interface Frac {
  n: number;
  d: number;
}

const gcd = (a: number, b: number): number => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
};

export function frac(n: number, d = 1): Frac {
  if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) throw new Error('bad fraction');
  const g = gcd(n, d);
  const sign = d < 0 ? -1 : 1;
  return { n: (sign * n) / g + 0, d: (sign * d) / g };
}

const add = (a: Frac, b: Frac) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
const mul = (a: Frac, b: Frac) => frac(a.n * b.n, a.d * b.d);
const isZero = (a: Frac) => a.n === 0;
const isInteger = (a: Frac) => a.d === 1;

/** x + y√2 with x, y rational. */
export interface QuadSurd {
  x: Frac;
  y: Frac;
}

export const surd = (x: Frac, y: Frac): QuadSurd => ({ x, y });

/** (p + q√2)(r + s√2) = (pr + 2qs) + (ps + qr)√2, exactly. */
export function multiplySurds(a: QuadSurd, b: QuadSurd): QuadSurd {
  return {
    x: add(mul(a.x, b.x), mul(frac(2), mul(a.y, b.y))),
    y: add(mul(a.x, b.y), mul(a.y, b.x)),
  };
}

function fracText(a: Frac): string {
  return a.d === 1 ? String(a.n) : `${a.n}/${a.d}`;
}

/** “p + q√2” written compactly: “1/2 − √2”, “√2/2”, “3”. */
export function surdText(a: QuadSurd): string {
  const { x, y } = a;
  if (isZero(y)) return fracText(x);
  const absY = frac(Math.abs(y.n), y.d);
  const root = absY.n === 1 && absY.d === 1 ? '√2' : absY.d === 1 ? `${absY.n}√2` : absY.n === 1 ? `√2/${absY.d}` : `${absY.n}√2/${absY.d}`;
  if (isZero(x)) return y.n < 0 ? `−${root}` : root;
  return `${fracText(x)} ${y.n < 0 ? '−' : '+'} ${root}`;
}

export type Knowledge = 'elementary' | 'transcendence';
export type Status = 'rational' | 'irrational' | 'not known';

interface Verdict {
  status: Status;
  /** Why: the argument or theorem that settles it, or why it is open. */
  reason: string;
}

/** Is 2^(x + y√2) rational? */
function powerOfTwoStatus(e: QuadSurd, knowledge: Knowledge): Verdict {
  if (isZero(e.y)) {
    if (isInteger(e.x)) return { status: 'rational', reason: `2^${fracText(e.x)} is ${e.x.n >= 0 ? 'a whole number' : 'a fraction'}` };
    return { status: 'irrational', reason: `2^${fracText(e.x)} is irrational: a fractional power of 2 (unique factorisation)` };
  }
  if (knowledge === 'transcendence') return { status: 'irrational', reason: 'transcendental by Kuzmin (1930) and Gelfond–Schneider (1934)' };
  return { status: 'not known', reason: 'an irrational exponent: elementary methods cannot decide this' };
}

/** Is r + s√2 rational? Always decidable: exactly when s = 0. */
function surdStatus(b: QuadSurd): Verdict {
  return isZero(b.y) ? { status: 'rational', reason: 'no √2 part' } : { status: 'irrational', reason: 'a nonzero rational multiple of √2 plus a rational' };
}

export interface PairVerdict {
  a: Verdict;
  b: Verdict;
  power: Verdict;
  /** The exponent of 2 in aᵇ. */
  exponent: QuadSurd;
  /** a and b certified irrational and aᵇ certified rational. */
  witness: boolean;
}

/** a = 2^α, b, and aᵇ = 2^(αb), each classified under the chosen knowledge. */
export function classifyPair(alpha: QuadSurd, b: QuadSurd, knowledge: Knowledge): PairVerdict {
  const exponent = multiplySurds(alpha, b);
  const a = powerOfTwoStatus(alpha, knowledge);
  const bv = surdStatus(b);
  const power = powerOfTwoStatus(exponent, knowledge);
  return { a, b: bv, power, exponent, witness: a.status === 'irrational' && bv.status === 'irrational' && power.status === 'rational' };
}

/** Halves from −limit to limit, the values the demo’s sliders take. */
const halves = (limit: number) => Array.from({ length: 4 * limit + 1 }, (_, k) => frac(k - 2 * limit, 2));

/**
 * Every certified witness with p, q, r, s in halves from −limit to limit. In elementary mode the
 * list is always empty: a certified irrational a needs q = 0, an irrational b needs s ≠ 0, and
 * then aᵇ has exponent with √2-part ps ≠ 0 unless p = 0, when a = 1.
 */
export function familyWitnesses(limit: number, knowledge: Knowledge): { alpha: QuadSurd; b: QuadSurd; exponent: QuadSurd }[] {
  const values = halves(Math.max(0, Math.min(3, Math.floor(limit))));
  const out: { alpha: QuadSurd; b: QuadSurd; exponent: QuadSurd }[] = [];
  for (const p of values)
    for (const q of values)
      for (const r of values)
        for (const s of values) {
          const alpha = surd(p, q);
          const b = surd(r, s);
          const v = classifyPair(alpha, b, knowledge);
          if (v.witness) out.push({ alpha, b, exponent: v.exponent });
        }
  return out;
}

/** The largest odd factor of m, and whether m is a power of 2. */
function oddPart(m: number): number {
  let x = m;
  while (x > 1 && x % 2 === 0) x /= 2;
  return x;
}

export interface ConstructiveWitness {
  m: number;
  /** b = log₂(m²) = 2 log₂ m is irrational exactly when m is not a power of 2. */
  bIrrational: boolean;
  /** An odd factor of m above 1, the certificate: 2ᵘ = m²ᵛ would make an even number odd. */
  oddFactor: number;
  /** For a power of 2, m = 2ʲ and b = 2j. */
  exponentIfRational: number | null;
}

/**
 * √2^(log₂ m²) = 2^(log₂ m) = m. With a = √2 (irrational) this is a constructive witness whenever
 * b = log₂ m² is irrational, that is whenever m is not a power of 2. Proof: if log₂ m² = u/v
 * then 2ᵘ = m²ᵛ, and an odd factor of m divides the right side but not the left (u ≥ 1 as m ≥ 2).
 */
export function constructiveWitness(mInput: number): ConstructiveWitness {
  const m = Math.max(2, Math.min(1_000_000, Math.floor(Number.isFinite(mInput) ? mInput : 2)));
  const odd = oddPart(m);
  const bIrrational = odd > 1;
  return { m, bIrrational, oddFactor: odd, exponentIfRational: bIrrational ? null : 2 * Math.round(Math.log2(m)) };
}
