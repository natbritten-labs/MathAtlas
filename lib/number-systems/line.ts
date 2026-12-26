/** A number line that can be magnified for ever: places are whole multiples of 2^−BITS. */
import { absBig, bitLength, decimalQ, exact, powBig, q, simplestBetween, toNumber, type Q } from '@/lib/real-analysis/rational';
import { encloseWell, tryNumber } from '@/lib/real-analysis/digits';

/** Enough for a magnification of ten to the power 200. */
export const BITS = 760;
export const DEEPEST = 200;
const [B0, B1] = [BigInt(0), BigInt(1)];
const UNIT = B1 << BigInt(BITS);
export type Place = bigint;
export const placeOf = (x: Q): Place => (x.n << BigInt(BITS)) / x.d;
export const asQ = (x: Place): Q => q(x, UNIT);
/** Half the width of the window at depth z, which is 10^−z times 4. */
export function halfWidth(depth: number): Place {
  const whole = Math.floor(depth);
  const m = BigInt(Math.round(2 ** 40 * 4 * 10 ** (whole - depth)));
  return ((m << BigInt(BITS - 40)) / powBig(10, Math.max(0, whole))) * (whole < 0 ? powBig(10, -whole) : B1);
}
/** Position in the window: −1 at the near edge, 1 at the far one. */
export function within(x: Place, centre: Place, half: Place): number {
  const d = x - centre;
  const s = Math.max(0, bitLength(absBig(half)) - 60);
  return Number(d >> BigInt(s)) / Number(half >> BigInt(s));
}
export function shifted(centre: Place, half: Place, by: number): Place {
  return centre + (half * BigInt(Math.round(by * 2 ** 30))) / BigInt(2 ** 30);
}
export interface Mark { value: Q; at: number; rank: number }
/** The fractions with the smallest denominators in the window, by splitting it at the simplest one again and again. */
export function simplest(centre: Place, half: Place, levels = 4): Mark[] {
  const out: Mark[] = [];
  const go = (lo: Q, hi: Q, rank: number) => {
    if (rank === levels) return;
    // Open interval: move the ends in by a hair, so that a fraction already found is not found again.
    const nudge = q(BigInt(1), BigInt(1) << BigInt(BITS - 4));
    const a = { n: lo.n * nudge.d + nudge.n * lo.d, d: lo.d * nudge.d };
    const b = { n: hi.n * nudge.d - nudge.n * hi.d, d: hi.d * nudge.d };
    if (a.n * b.d >= b.n * a.d) return;
    const m = simplestBetween(a, b);
    out.push({ value: m, at: within(placeOf(m), centre, half), rank });
    go(lo, m, rank + 1);
    go(m, hi, rank + 1);
  };
  go(asQ(centre - half), asQ(centre + half), 0);
  return out;
}
/** Ticks at round decimals, between four and forty of them. */
export function decimals(centre: Place, half: Place, depth: number): { at: number; text: string; bold: boolean }[] {
  const p = Math.max(0, Math.floor(depth + 0.7));
  const ten = powBig(10, p);
  const out: { at: number; text: string; bold: boolean }[] = [];
  const first = (((centre - half) * ten) >> BigInt(BITS)) - B1;
  const last = (((centre + half) * ten) >> BigInt(BITS)) + B1;
  for (let k = first; k <= last && out.length < 90; k++) {
    const v = q(k, ten);
    const at = within(placeOf(v), centre, half);
    if (at >= -1 && at <= 1) out.push({ at, text: decimalQ(v, p), bold: k % BigInt(10) === B0 });
  }
  return out;
}
export interface Star { id: string; source: string; text: string; kind: 'fraction' | 'algebraic' | 'transcendental' | 'unknown'; why: string }
export const STARS: readonly Star[] = [
  { id: 'root2', source: 'sqrt(2)', text: '√2', kind: 'algebraic', why: 'a solution of x² = 2' },
  { id: 'gold', source: '(1+sqrt(5))/2', text: 'φ', kind: 'algebraic', why: 'the golden ratio, a solution of x² = x + 1' },
  { id: 'cube', source: '2^(1/3)', text: '∛2', kind: 'algebraic', why: 'a solution of x³ = 2' },
  { id: 'pi', source: 'pi', text: 'π', kind: 'transcendental', why: 'a solution of no equation with whole numbers (Lindemann, 1882)' },
  { id: 'e', source: 'e', text: 'e', kind: 'transcendental', why: 'a solution of no equation with whole numbers (Hermite, 1873)' },
  { id: 'third', source: '1/3', text: '1/3', kind: 'fraction', why: 'a fraction, a solution of 3x = 1' },
  { id: 'near', source: '22/7', text: '22/7', kind: 'fraction', why: 'a fraction close to π, a solution of 7x = 22' },
  { id: 'liouville', source: '', text: 'L', kind: 'transcendental', why: 'Liouville’s number, with a 1 in places 1, 2, 6, 24, 120 and so on (1844)' },
];
const known = new Map<string, Place>();
export function starPlace(s: Star): Place {
  let v = known.get(s.id);
  if (v === undefined) {
    if (s.id === 'liouville') {
      // Later ones lie far beyond the deepest view.
      v = [1, 2, 6, 24, 120].reduce((t, k) => t + placeOf(q(1, powBig(10, k))), B0);
    } else v = readPlace(s.source) as Place;
    known.set(s.id, v);
  }
  return v;
}
/** A number the reader typed. */
export function readPlace(source: string): Place | string {
  try {
    return placeOf(exact(source));
  } catch { /* not a plain decimal: read it as a formula */ }
  const r = tryNumber(source);
  if (r.error !== null) return r.error;
  try {
    const v = encloseWell(r.expr, BITS + 8);
    const mid = (v.lo + v.hi) >> BigInt(9);
    return absBig(mid) > UNIT * BigInt(1_000_000) ? 'Choose a number between −1,000,000 and 1,000,000' : mid;
  } catch (err) {
    return err instanceof Error ? err.message : 'This number is not understood';
  }
}
/** The decimal digits that all points of the window share, and how many there are after the point. */
export function sharedDigits(centre: Place, half: Place, places: number): string {
  const [a, b] = [decimalQ(asQ(centre - half), places), decimalQ(asQ(centre + half), places)];
  let k = 0;
  while (k < a.length && a[k] === b[k]) k++;
  return a.slice(0, k);
}
export const digitsAt = (centre: Place, places: number): string => decimalQ(asQ(centre), places);
export { toNumber, type Q };

/* ------------------------------------------------------------------------------ cutting by hand */

export type Side = 'L' | 'R';
export interface Cut { lo: { n: number; d: number }; hi: { n: number; d: number }; ask: { n: number; d: number } }
/**
 * Decide for one fraction after another on which side of your number it lies, always the simplest fraction that
 * is still open. 'R' means that the number lies above the fraction. Starts between 0/1 and 1/0.
 */
export function cutBy(word: string): Cut {
  let [lo, hi] = [{ n: 0, d: 1 }, { n: 1, d: 0 }];
  for (const c of word) {
    const m = { n: lo.n + hi.n, d: lo.d + hi.d };
    if (c === 'R') lo = m; else hi = m;
  }
  return { lo, hi, ask: { n: lo.n + hi.n, d: lo.d + hi.d } };
}
/** Lengths of the runs R, L, R, … : the continued fraction of the number being cut out. */
export function runLengths(word: string): number[] {
  const out: number[] = [];
  let want: Side = 'R';
  let k = 0;
  while (k < word.length) {
    let n = 0;
    while (word[k + n] === want) n++;
    out.push(n);
    k += n;
    want = want === 'R' ? 'L' : 'R';
  }
  return out;
}
/** If `period` were repeated for ever after `start`, the number is (a + b√D)/c, exactly. */
export function foreverSurd(start: string, period: string): { a: number; b: number; D: number; c: number; value: number } | null {
  if (!/L/.test(period) || !/R/.test(period)) return null;
  type M = [number, number, number, number];
  const step = (w: string): M => {
    // Columns hi | lo, as the walk through the tree keeps them.
    let [hn, hd, ln, ld] = [1, 0, 0, 1];
    for (const c of w) { if (c === 'R') { ln += hn; ld += hd; } else { hn += ln; hd += ld; } }
    return [hn, ln, hd, ld];
  };
  // x = (p x + r)/(s x + t) fixes the tail.
  const [p, r, s, t] = step(period);
  const D0 = (p - t) ** 2 + 4 * r * s;
  const [P, R, S, T] = step(start);
  // tail y = ((p − t) + √D0) / 2s; x = (P y + R)/(S y + T)
  const u = p - t;
  const [n0, n1, m0, m1] = [P * u + 2 * s * R, P, S * u + 2 * s * T, S];
  let [a, b, c] = [n0 * m0 - n1 * m1 * D0, n1 * m0 - n0 * m1, m0 * m0 - m1 * m1 * D0];
  let D = D0;
  for (let k = 2; k * k <= D; k++) while (D % (k * k) === 0) { D /= k * k; b *= k; }
  const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : Math.abs(x));
  const g = gcd(gcd(a, b), c) * (c < 0 ? -1 : 1) || 1;
  [a, b, c] = [a / g + 0, b / g + 0, c / g];
  if (![a, b, c, D].every(Number.isSafeInteger)) return null;
  return { a, b, D, c, value: (a + b * Math.sqrt(D)) / c };
}
/** A block at the end of the word that has just been repeated at least three times. */
export function repeatingTail(word: string): { start: string; period: string } | null {
  for (let p = 1; p <= Math.floor(word.length / 3); p++) {
    const block = word.slice(-p);
    if (!/L/.test(block) || !/R/.test(block)) continue;
    let k = 1;
    while (word.slice(word.length - (k + 1) * p, word.length - k * p) === block) k++;
    if (k >= 3) return { start: word.slice(0, word.length - k * p), period: block };
  }
  return null;
}

/* -------------------------------------------------------------------------- decimals with a tail */

/** "0.1(6)" in a base from 2 to 10: digits, then a block that repeats for ever. */
export function readTail(source: string, base = 10): { value: Q; start: string; cycle: string } | string {
  const m = /^(\d{0,6})(?:\.(\d{0,12})(?:\((\d{1,8})\))?)?$/.exec(source.trim());
  if (!m || !(m[1] + (m[2] ?? '') + (m[3] ?? ''))) return 'Write it like 0.25 or 0.1(6), with the part that repeats in brackets';
  const [, whole, start = '', cycle = ''] = m;
  if ([...(whole + start + cycle)].some((c) => Number(c) >= base)) return `In base ${base} the digits go up to ${base - 1}`;
  const read = (s: string) => [...s].reduce((v, c) => v * BigInt(base) + BigInt(Number(c)), B0);
  const shift = powBig(base, start.length);
  let value = q(read(whole + start), shift);
  if (cycle) {
    const tail = q(read(cycle), shift * (powBig(base, cycle.length) - B1));
    value = q(value.n * tail.d + tail.n * value.d, value.d * tail.d);
  }
  return { value, start: `${whole || '0'}.${start}`, cycle };
}
/** The first digits of such a numeral, cut off. */
export const cutOff = (start: string, cycle: string, places: number): string => {
  const [whole, dec = ''] = start.split('.');
  let s = dec;
  while (cycle && s.length < places) s += cycle;
  return `${whole}.${s.slice(0, places).padEnd(places, '0')}`;
};
/** The other name of a number whose digits end: 0.25 is 0.24999… */
export function otherName(start: string, cycle: string, base = 10): string | null {
  const nines = String(base - 1);
  const digits = start.replace('.', '');
  const dec = start.split('.')[1] ?? '';
  const write = (v: bigint, tail: string) => {
    const s = v.toString(base).padStart(dec.length + 1, '0');
    return `${s.slice(0, s.length - dec.length)}.${dec.length ? s.slice(-dec.length) : ''}${tail}`.replace(/\.$/, '');
  };
  const read = [...digits].reduce((v, c) => v * BigInt(base) + BigInt(Number(c)), B0);
  if (cycle && [...cycle].every((c) => c === nines)) return write(read + B1, '');
  if (!cycle || [...cycle].every((c) => c === '0')) {
    // Drop zeros at the end first, so that the last digit can be lowered.
    const kept = dec.replace(/0+$/, '');
    const w = [...(start.split('.')[0] + kept)].reduce((v, c) => v * BigInt(base) + BigInt(Number(c)), B0);
    if (w === B0) return null;
    const s = (w - B1).toString(base).padStart(kept.length + 1, '0');
    return `${s.slice(0, s.length - kept.length)}.${kept.length ? s.slice(-kept.length) : ''}(${nines})`;
  }
  return null;
}
