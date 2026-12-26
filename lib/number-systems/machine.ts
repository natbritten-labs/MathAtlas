/** What a computer calls a number: small formats in full, neighbours of a double, and one sum done in several arithmetics. */
import { addQ, cmpQ, exact, mulQ, q, subQ, toNumber, type Q } from '@/lib/real-analysis/rational';
import { about, divIv, iv, mulIv, subIv, type Iv } from '@/lib/real-analysis/interval';

const divQ = (a: Q, b: Q): Q => q(a.n * b.d, a.d * b.n);

/* ------------------------------------------------------------------------- formats small enough to list */

export interface Tiny { exponent: number; fraction: number }
/** All finite values of a format with one sign bit, `exponent` and `fraction` bits, by IEEE 754's rules, positive ones only. */
export function positives({ exponent, fraction }: Tiny): number[] {
  const bias = 2 ** (exponent - 1) - 1;
  const out: number[] = [];
  for (let e = 0; e < 2 ** exponent - 1; e++)
    for (let f = 0; f < 2 ** fraction; f++) out.push(e === 0 ? f * 2 ** (1 - bias - fraction) : (2 ** fraction + f) * 2 ** (e - bias - fraction));
  return out;
}
/** Nearest value of a list, ties to the one with an even place in the list. Beyond the largest by half a step: null. */
export function snap(list: readonly number[], x: number): number | null {
  const v = Math.abs(x);
  const top = list[list.length - 1];
  if (v >= top + (top - list[list.length - 2]) / 2) return null;
  let [lo, hi] = [0, list.length - 1];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (list[m] <= v) lo = m; else hi = m; }
  const [a, b] = [v - list[lo], list[hi] - v];
  const k = v >= list[hi] ? hi : a < b || (a === b && lo % 2 === 0) ? lo : hi;
  return x < 0 ? -list[k] : list[k];
}
/** The share of sums x + y, over all pairs of the format, that come out exact, rounded or too large. */
export function sumReport(list: readonly number[]): { exact: number; rounded: number; over: number } {
  const [set, out] = [new Set(list), { exact: 0, rounded: 0, over: 0 }];
  for (const x of list) for (const y of list) {
    const s = x + y;
    if (set.has(s)) out.exact++;
    else if (snap(list, s) === null) out.over++;
    else out.rounded++;
  }
  return out;
}

/* --------------------------------------------------------------------------------- doubles close up */

const view = typeof DataView === 'undefined' ? null : new DataView(new ArrayBuffer(8));
/** The place of a double in the order of all doubles. */
export function rankOf(x: number): bigint {
  view!.setFloat64(0, x);
  const b = view!.getBigInt64(0);
  return b >= BigInt(0) ? b : -(b & BigInt('0x7fffffffffffffff'));
}
export function doubleAt(rank: bigint): number {
  const m = rank < BigInt(0) ? -rank : rank;
  view!.setBigInt64(0, m);
  const v = view!.getFloat64(0);
  return rank < BigInt(0) ? -v : v;
}
export const singleAt = (x: number, steps: number): number => {
  const v = new DataView(new ArrayBuffer(4));
  v.setFloat32(0, x);
  const bits = v.getInt32(0);
  const rank = (bits >= 0 ? bits : -(bits & 0x7fffffff)) + steps;
  v.setInt32(0, Math.abs(rank));
  return rank < 0 ? -v.getFloat32(0) : v.getFloat32(0);
};
/** The doubles, or singles, around a value, as exact fractions. */
export function neighbours(x: number, count: number, single = false): { value: number; exact: Q }[] {
  const base = single ? Math.fround(x) : x;
  const r = rankOf(base);
  return Array.from({ length: 2 * count + 1 }, (_, i) => {
    const v = single ? singleAt(base, i - count) : doubleAt(r + BigInt(i - count));
    return { value: v, exact: exact(v) };
  });
}
export const gapAt = (x: number, single = false): number => { const n = neighbours(Math.abs(x), 1, single); return n[2].value - n[1].value; };

/* ------------------------------------------------------------------- one recurrence, three arithmetics */

export interface RaceRow { n: number; double: number; low: number; high: number; exact: number; digits: number }
export interface Race { id: string; name: string; rule: string; about: string; limit: string; rows: (most: number) => RaceRow[] }
type Step<T> = (now: T, before: T, n: number) => T;
function run(first: [Q, Q | null], float: Step<number>, frac: Step<Q>, inter: Step<Iv | null>, most: number): RaceRow[] {
  const rows: RaceRow[] = [];
  const s0 = first[0];
  const s1 = first[1] ?? first[0];
  const start = (a: Q): Iv => { const v = toNumber(a); return cmpQ(exact(v), a) === 0 ? iv(v) : about(v); };
  let [fa, fb] = [toNumber(s0), toNumber(s1)];
  let [ea, eb] = [s0, s1];
  let [ia, ib]: [Iv | null, Iv | null] = [start(s0), start(s1)];
  const put = (n: number, f: number, e: Q, i: Iv | null) => rows.push({ n, double: f, low: i ? i.lo : -Infinity, high: i ? i.hi : Infinity, exact: toNumber(e), digits: String(e.d).length });
  put(0, fa, ea, ia);
  if (first[1]) put(1, fb, eb, ib);
  for (let n = rows.length; n <= most; n++) {
    [fa, fb] = [fb, float(fb, fa, n)];
    [ea, eb] = [eb, frac(eb, ea, n)];
    [ia, ib] = [ib, ib && ia ? inter(ib, ia, n) : null];
    if (ib && !(Number.isFinite(ib.lo) && Number.isFinite(ib.hi))) ib = null;
    put(n, fb, eb, ib);
  }
  return rows;
}
const I = (n: number) => iv(n);
export const RACES: readonly Race[] = [
  {
    id: 'muller', name: 'The wrong limit', rule: 'Start with 11/2 and 61/11. Next = 111 − (1130 − 3000/previous)/current.',
    about: 'Jean-Michel Muller’s example of 1989. In exact arithmetic it settles at 6.', limit: '6',
    rows: (most) => run([q(11, 2), q(61, 11)], (x, y) => 111 - (1130 - 3000 / y) / x, (x, y) => subQ(q(111), divQ(subQ(q(1130), divQ(q(3000), y)), x)), (x, y) => { const a = y && divIv(I(3000), y); const b = a && x && divIv(subIv(I(1130), a), x); return b ? subIv(I(111), b) : null; }, most),
  },
  {
    id: 'fourfold', name: 'Doubling the error', rule: 'Start with 1/10. Next = 4 × current − 0.3, then again and again.',
    about: 'Exactly, 4 × 0.1 − 0.3 is 0.1 for ever. The rounded 0.1 is a little off, and each step makes the error four times as large.', limit: '1/10',
    rows: (most) => run([q(1, 10), null], (x) => 4 * x - 0.3, (x) => subQ(mulQ(q(4), x), q(3, 10)), (x) => x && subIv(mulIv(I(4), x), about(0.3)), most),
  },
  {
    id: 'tenths', name: 'Adding tenths', rule: 'Start with 0. Next = current + 0.1.',
    about: 'The errors here only add up, so the damage stays small.', limit: 'n/10',
    rows: (most) => run([q(0), null], (x) => x + 0.1, (x) => addQ(x, q(1, 10)), (x) => x && subIv(x, about(-0.1)), most),
  },
];
