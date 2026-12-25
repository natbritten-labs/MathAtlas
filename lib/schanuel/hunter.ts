/** The relation hunter: suspects come from a lattice, verdicts from exact arithmetic. */
import { NeedMoreDigits, Reals, type CBall } from './ball';
import { combine, huntRelation } from './lattice';
import { add, fromRat, isZero, make, mul, numText, ONE, value, type Num } from './tower';
import { absBig, rat } from './rational';

const B0 = BigInt(0);
const B1 = BigInt(1);
const B2 = BigInt(2);
const B10 = BigInt(10);
const B40 = BigInt(40);

export interface Item {
  num: Num;
  name: string;
}
export const MOST_ITEMS = 15;

const isSum = (s: string) => {
  let t = s;
  for (let u = ''; u !== t; ) [u, t] = [t, t.replace(/\([^()]*\)/g, '')];
  return / [+−] /.test(t) || t.startsWith('−');
};
const bracket = (s: string) => (/[ ·]/.test(s) || s.startsWith('−') ? `(${s})` : s);
/** The numbers themselves (degree 0), or every product of them up to a degree, with 1. */
export function itemsFor(nums: readonly Num[], degree: number): Item[] {
  if (degree === 0) return nums.map((num) => ({ num, name: numText(num) }));
  const out: Item[] = [];
  const grow = (k: number, left: number, num: Num, parts: string[]) => {
    if (k === nums.length) {
      if (out.length > MOST_ITEMS) return;
      out.push({ num, name: parts.length ? parts.join('·') : '1' });
      return;
    }
    const base = bracket(numText(nums[k]));
    let [p, q] = [num, [] as string[]];
    for (let j = 0; j <= left; j++) {
      grow(k + 1, left - j, p, [...parts, ...q]);
      p = mul(p, nums[k]);
      // A power of a power needs brackets of its own.
      q = [j + 1 === 1 ? base : `${base.includes('^') && !base.startsWith('(') ? `(${base})` : base}^${j + 1}`];
    }
  };
  grow(0, degree, ONE, []);
  const order = (s: string) => (s === '1' ? 0 : s.length);
  return out.sort((a, b) => order(a.name) - order(b.name));
}

/** Decimal digits carried by the values that the hunt works from. */
const CARRIED = 260;
export function valuesOf(items: readonly Item[]): { R: Reals; values: CBall[] } {
  const R = Reals.forDigits(CARRIED);
  return { R, values: items.map((x) => value(R, x.num)) };
}

export interface Suspect {
  relation: bigint[];
  atLeast: bigint;
  digits: number;
  /** Exact arithmetic says zero; careful numerics say not zero; or neither could decide. */
  verdict: 'true' | 'false' | 'open';
  /** The size of the sum as a power of ten, when it is not zero. */
  power: number | null;
}
export const largest = (v: readonly bigint[]): bigint => v.reduce((a, x) => (absBig(x) > a ? absBig(x) : a), B0);

export function hunt(items: readonly Item[], at: { R: Reals; values: CBall[] }, digits: number): Suspect {
  const { relation, atLeast } = huntRelation(at.R, at.values, digits);
  const exact = relation.reduce((s, k, i) => (k ? add(s, mul(fromRat(rat(k)), items[i].num)) : s), make([]));
  if (isZero(exact)) return { relation, atLeast, digits, verdict: 'true', power: null };
  const sum = combine(at.R, relation, at.values);
  if (at.R.cTouchesZero(sum)) return { relation, atLeast, digits, verdict: 'open', power: null };
  const log = (b: { m: bigint }) => (b.m ? String(absBig(b.m)).length - at.R.bits * Math.log10(2) - 1 : -Infinity);
  return { relation, atLeast, digits, verdict: 'false', power: Math.floor(Math.max(log(sum.re), log(sum.im)) + 1e-9) };
}
export { NeedMoreDigits };

/** The sum as text: 1 − 10·x^2 + x^4. */
export function relationText(relation: readonly bigint[], items: readonly Item[], show: (n: bigint) => string): string {
  const parts: string[] = [];
  relation.forEach((k, i) => {
    if (!k) return;
    const [a, name] = [absBig(k), items[i].name];
    const body = name === '1' ? show(a) : `${a === B1 ? '' : `${show(a)}·`}${isSum(name) ? `(${name})` : name}`;
    parts.push(`${k < B0 ? (parts.length ? ' − ' : '−') : parts.length ? ' + ' : ''}${body}`);
  });
  return parts.join('');
}

export interface Spike {
  d: number;
  /** e^(π√d) rounded. */
  near: bigint;
  /** log₁₀ of the distance to it. */
  power: number;
}
/** How close e^(π√d) comes to a whole number, for d = from … to. */
export function spikes(from: number, to: number): Spike[] {
  const R = Reals.forDigits(75);
  const one = B1 << R.P;
  const out: Spike[] = [];
  for (let d = from; d <= to; d++) {
    const x = R.exp(R.mul(R.pi(), R.sqrt(R.int(d))));
    const near = (x.m + one / B2) / one;
    const off = absBig(x.m - near * one);
    if (off <= x.r) throw new NeedMoreDigits();
    out.push({ d, near, power: Math.log10(Number((off * B10 ** B40) / one)) - 40 });
  }
  return out;
}

export type Pair = readonly [q: number, y: number];
export interface Lean {
  basis: readonly [Pair, Pair];
  what: 'start' | 'subtract' | 'swap' | 'done';
  times: number;
}
/**
 * Gauss's reduction of the plane lattice of all (q, S(qα − p)), one move at a time. Its short vectors are the
 * fractions p/q that fit α well for their size.
 */
export function leanSteps(alpha: number, S: number): Lean[] {
  let [a, b]: [Pair, Pair] = [[0, S], [1, S * alpha]];
  const out: Lean[] = [{ basis: [a, b], what: 'start', times: 0 }];
  const norm = ([x, y]: Pair) => x * x + y * y;
  for (let k = 0; k < 60; k++) {
    const m = Math.round((a[0] * b[0] + a[1] * b[1]) / norm(a));
    if (m) {
      b = [b[0] - m * a[0], b[1] - m * a[1]];
      out.push({ basis: [a, b], what: 'subtract', times: m });
    }
    if (norm(b) >= norm(a) * (1 - 1e-12)) break;
    [a, b] = [b, a];
    out.push({ basis: [a, b], what: 'swap', times: 0 });
  }
  out.push({ ...out[out.length - 1], what: 'done', times: 0 });
  return out;
}
