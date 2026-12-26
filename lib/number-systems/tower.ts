/**
 * Number systems with working arithmetic, and the wishes a reader can put to them. Every verdict is worked out
 * here: a solution that was found, a pair or triple that breaks a law, or fresh examples where a theorem says
 * that the law always holds.
 */
import { mulQ, q, textQ, type Q } from '@/lib/real-analysis/rational';
import { associator, commutator, isZero, multiply, pairVec, randomSource, randomVec, vecText, zeroPairs, type Random } from './hypercomplex';
import { mulBy, type Pt } from './planar';
import { addS, EPSILON, mulS, OMEGA, real, textS, type Surreal } from './surreal';

export type SystemId = 'N' | 'Z' | 'Q' | 'R' | 'C' | 'H' | 'O' | 'S' | 'F5' | 'Z6' | 'Q5' | 'No' | 'dual' | 'split';
export interface SystemInfo {
  id: SystemId;
  symbol: string;
  name: string;
  blurb: string;
  /** The largest system of the chain that sits inside this one, for the side branches. */
  above?: SystemId;
}
export const CHAIN: readonly SystemInfo[] = [
  { id: 'N', symbol: 'ℕ', name: 'Counting numbers', blurb: '0, 1, 2, 3 and so on.' },
  { id: 'Z', symbol: 'ℤ', name: 'Integers', blurb: 'The counting numbers with their negatives.' },
  { id: 'Q', symbol: 'ℚ', name: 'Fractions', blurb: 'Every whole number divided by every other except 0.' },
  { id: 'R', symbol: 'ℝ', name: 'Real numbers', blurb: 'Every point of the line, √2 and π included.' },
  { id: 'C', symbol: 'ℂ', name: 'Complex numbers', blurb: 'The plane: a + bi with i² = −1.' },
  { id: 'H', symbol: 'ℍ', name: 'Quaternions', blurb: 'Four real numbers, with units 1, i, j and k.' },
  { id: 'O', symbol: '𝕆', name: 'Octonions', blurb: 'Eight real numbers, with seven imaginary units.' },
  { id: 'S', symbol: '𝕊', name: 'Sedenions', blurb: 'Sixteen real numbers, by doubling once more.' },
];
export const BRANCHES: readonly SystemInfo[] = [
  { id: 'Z6', symbol: 'ℤ/6', name: 'The clock with 6 hours', blurb: '0 to 5, going round.', above: 'Z' },
  { id: 'F5', symbol: 'ℤ/5', name: 'The clock with 5 hours', blurb: '0 to 4, going round.', above: 'Z' },
  { id: 'Q5', symbol: 'ℚ₅', name: '5-adic numbers', blurb: 'Digits in base 5 that may go on to the left for ever.', above: 'Q' },
  { id: 'dual', symbol: 'ℝ[ε]', name: 'Dual numbers', blurb: 'a + bε, where ε is not 0 and ε² = 0.', above: 'R' },
  { id: 'split', symbol: 'ℝ[j]', name: 'Split-complex numbers', blurb: 'a + bj, where j is not ±1 and j² = 1.', above: 'R' },
  { id: 'No', symbol: 'No', name: 'Surreal numbers', blurb: 'All the real numbers, and infinite and infinitely small ones too.', above: 'R' },
];
export const SYSTEMS: readonly SystemInfo[] = [...CHAIN, ...BRANCHES];
export const systemOf = (id: SystemId): SystemInfo => SYSTEMS.find((s) => s.id === id)!;

export type WishId = 'debt' | 'share' | 'root2' | 'rootminus' | 'divide' | 'order' | 'commute' | 'associate' | 'endless' | 'tiny';
export const WISHES: readonly { id: WishId; text: string; detail: string }[] = [
  { id: 'debt', text: 'Solve x + 3 = 1', detail: 'a number that takes 3 down to 1' },
  { id: 'share', text: 'Solve 5x = 2', detail: 'two things shared among five' },
  { id: 'root2', text: 'Solve x² = 2', detail: 'the diagonal of a square' },
  { id: 'rootminus', text: 'Solve x² = −1', detail: 'a square root of minus one' },
  { id: 'divide', text: 'Divide by anything but 0', detail: 'if a is not 0, then ax = b has exactly one answer, whatever b is' },
  { id: 'order', text: 'Keep things in order', detail: 'positive numbers whose sums and products stay positive, and any two different numbers in order, one above the other' },
  { id: 'commute', text: 'ab = ba', detail: 'the order of the factors never matters' },
  { id: 'associate', text: '(ab)c = a(bc)', detail: 'the brackets never matter' },
  { id: 'endless', text: '1 + 1 + 1 + … never comes back to 0', detail: 'counting never goes round in a circle' },
  { id: 'tiny', text: 'Something infinitely small', detail: 'a positive number below 1/2, 1/3, 1/4 and all the rest' },
];

export interface Verdict { ok: boolean; say: string }
const yes = (say: string): Verdict => ({ ok: true, say });
const no = (say: string): Verdict => ({ ok: false, say });

/** Arithmetic for the sampled laws. */
interface Arithmetic<T> { pick: (r: Random) => T; mul: (a: T, b: T) => T; text: (a: T) => string }
const int = (r: Random, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
const roots: Arithmetic<Pt> = {
  pick: (r) => [int(r, -4, 5), int(r, 1, 3)],
  mul: (a, b) => mulBy({ p: 2, q: 0 }, a, b),
  text: ([a, b]) => planeText([a, b], '√2'),
};
const planeText = ([a, b]: Pt, unit: string): string => {
  const m = Math.abs(b) === 1 ? unit : `${Math.abs(b)}${unit}`;
  if (!b) return String(a).replace('-', '−');
  return a ? `${String(a).replace('-', '−')} ${b < 0 ? '−' : '+'} ${m}` : `${b < 0 ? '−' : ''}${m}`;
};
const planar = (p: number, unit: string): Arithmetic<Pt> => ({ pick: (r) => [int(r, -3, 4), int(r, 1, 3)], mul: (a, b) => mulBy({ p, q: 0 }, a, b), text: (a) => planeText(a, unit) });
const hyper = (n: number): Arithmetic<number[]> => ({ pick: (r) => randomVec(n, r, n > 4 ? 1 : 3), mul: (a, b) => multiply(a, b), text: (a) => vecText(a) });
const ints = (lo: number, hi: number, mod?: number): Arithmetic<number> => ({ pick: (r) => int(r, lo, hi), mul: (a, b) => (mod ? (a * b) % mod : a * b), text: (a) => String(a).replace('-', '−') });
const fractions: Arithmetic<Q> = { pick: (r) => q(int(r, -7, 9) || 1, int(r, 2, 9)), mul: mulQ, text: textQ };
const surreals: Arithmetic<Surreal> = {
  pick: (r) => [() => addS(OMEGA, real(q(int(r, -3, 3)))), () => addS(real(q(int(r, 1, 5))), EPSILON), () => real(q(int(r, 1, 9), 4)), () => mulS(real(q(int(r, 2, 5))), OMEGA)][int(r, 0, 3)](),
  mul: mulS,
  text: textS,
};
const arithmetic: Record<SystemId, Arithmetic<never>> = {
  N: ints(2, 12), Z: ints(-9, 9), Q: fractions, R: roots, C: hyper(2), H: hyper(4), O: hyper(8), S: hyper(16),
  F5: ints(1, 4, 5), Z6: ints(1, 5, 6), Q5: fractions, No: surreals, dual: planar(0, 'ε'), split: planar(1, 'j'),
} as unknown as Record<SystemId, Arithmetic<never>>;
const sizes: Partial<Record<SystemId, number>> = { C: 2, H: 4, O: 8, S: 16 };

function products(id: SystemId, seed: number, law: 'commute' | 'associate'): Verdict {
  const size = sizes[id];
  const r = randomSource(seed + 7);
  if (size) {
    for (let k = 0; k < 80; k++) {
      const [x, y, z] = [randomVec(size, r, size > 4 ? 1 : 2), randomVec(size, r, size > 4 ? 1 : 2), randomVec(size, r, 1)];
      if (law === 'commute' && !isZero(commutator(x, y)))
        return size > 4 ? unitsDisagree(size, 'commute', r) : no(`Try a = ${vecText(x)} and b = ${vecText(y)}. Then ab = ${vecText(multiply(x, y))}, but ba = ${vecText(multiply(y, x))}.`);
      if (law === 'associate' && !isZero(associator(x, y, z))) return unitsDisagree(size, 'associate', r);
    }
  }
  const K = arithmetic[id] as unknown as Arithmetic<unknown>;
  const [a, b, c] = [K.pick(r), K.pick(r), K.pick(r)];
  if (law === 'commute') return yes(`Always. For example, (${K.text(a)}) × (${K.text(b)}) = ${K.text(K.mul(a, b))}, and the other way round gives ${K.text(K.mul(b, a))}.`);
  return yes(`Always. For a = ${K.text(a)}, b = ${K.text(b)} and c = ${K.text(c)}, (ab)c = ${K.text(K.mul(K.mul(a, b), c))} and a(bc) = ${K.text(K.mul(a, K.mul(b, c)))}.`);
}
/** Single units make the shortest counterexamples. */
function unitsDisagree(n: number, law: 'commute' | 'associate', r: Random): Verdict {
  const e = (i: number) => Array.from({ length: n }, (_, j) => (j === i ? 1 : 0));
  for (;;) {
    const [a, b, c] = [int(r, 1, n - 1), int(r, 1, n - 1), int(r, 1, n - 1)];
    const [x, y, z] = [e(a), e(b), e(c)];
    if (law === 'commute' && !isZero(commutator(x, y))) return no(`${vecText(x)} × ${vecText(y)} = ${vecText(multiply(x, y))}, but ${vecText(y)} × ${vecText(x)} = ${vecText(multiply(y, x))}.`);
    if (law === 'associate' && !isZero(associator(x, y, z)))
      return no(`(${vecText(x)} ${vecText(y)}) ${vecText(z)} = ${vecText(multiply(multiply(x, y), z))}, but ${vecText(x)} (${vecText(y)} ${vecText(z)}) = ${vecText(multiply(x, multiply(y, z)))}.`);
  }
}
const clock: Partial<Record<SystemId, number>> = { F5: 5, Z6: 6 };
/** Tries every hour of a clock. */
const onClock = (n: number, f: (x: number) => number, target: number): number | null => {
  for (let x = 0; x < n; x++) if (f(x) % n === ((target % n) + n) % n) return x;
  return null;
};
/** The digits of a 5-adic root of −1, lowest place first. */
export function rootInFive(places: number): number[] {
  const digits: number[] = [];
  let x = BigInt(0);
  let m = BigInt(1);
  const five = BigInt(5);
  for (let k = 0; k < places; k++) {
    for (let d = 0; d < 5; d++) {
      if (k === 0 && d !== 2) continue;
      const t = x + BigInt(d) * m;
      if ((t * t + BigInt(1)) % (m * five) === BigInt(0)) { x = t; digits.push(d); break; }
    }
    m *= five;
  }
  return digits;
}

export function verdict(id: SystemId, wish: WishId, seed = 1): Verdict {
  const n = clock[id];
  const r = randomSource(seed * 13 + 5);
  switch (wish) {
    case 'debt': {
      if (n) { const x = onClock(n, (v) => v + 3, 1)!; return yes(`x = ${x}, because ${x} + 3 = ${x + 3}, and that is 1 on this clock.`); }
      return id === 'N' ? no('Adding 3 to 0, 1, 2 and so on gives 3 or more, never 1.') : yes('x = −2, because −2 + 3 = 1.');
    }
    case 'share': {
      if (n) {
        const x = onClock(n, (v) => 5 * v, 2);
        return x === null ? no(`5 is 0 on this clock, so 5x is always 0 and never 2.`) : yes(`x = ${x}, because 5 × ${x} = ${5 * x}, and that is 2 on this clock.`);
      }
      return id === 'N' || id === 'Z' ? no('Multiples of 5 are 0, 5, 10 and so on. They jump over 2.') : yes('x = 2/5.');
    }
    case 'root2': {
      if (n) return no(`The squares on this clock are ${[...new Set(Array.from({ length: n }, (_, x) => (x * x) % n))].sort().join(', ')}. The number 2 is not among them.`);
      if (id === 'N' || id === 'Z') return no('1² is too small and 2² is too large, with nothing in between.');
      if (id === 'Q') return no('Fractions such as 7/5 and 99/70 come close, but none has a square of exactly 2.');
      if (id === 'Q5') return no('The last digit of x would need a square ending in 2 in base 5. Squares end in 0, 1 or 4.');
      return yes('x = √2 = 1.41421…, and −√2 as well.');
    }
    case 'rootminus': {
      if (n) {
        const x = onClock(n, (v) => v * v, -1);
        return x === null ? no(`−1 is ${n - 1} on this clock, and the squares are ${[...new Set(Array.from({ length: n }, (_, v) => (v * v) % n))].sort().join(', ')}.`) : yes(`x = ${x}, because ${x}² = ${x * x}, and that is −1 on this clock.`);
      }
      if (id === 'C') return yes('x = i, or x = −i, and nothing else.');
      if (id === 'H') { const [a, b, c] = [[1, 2, 2], [2, 3, 6], [4, 4, 7], [1, 4, 8]][int(r, 0, 3)]; const l = Math.hypot(a, b, c); return yes(`Endlessly many. Besides i, j and k, x = (${a}i + ${b}j + ${c}k)/${l} works, since ${a}² + ${b}² + ${c}² = ${l}².`); }
      if (id === 'O' || id === 'S') return yes('Endlessly many. Each imaginary unit works, and so does every imaginary number of size 1.');
      if (id === 'Q5') return yes(`x = …${rootInFive(9).reverse().join('')} in base 5. Each further digit to the left makes the square agree with −1 in one more place.`);
      if (id === 'dual') return no('(a + bε)² = a² + 2abε, and a² is never −1.');
      if (id === 'split') return no('(a + bj)² = a² + b² + 2abj, and a² + b² is never −1.');
      return no('Squares here are never negative.');
    }
    case 'divide': {
      if (n) {
        const bad = Array.from({ length: n - 1 }, (_, i) => i + 1).find((v) => onClock(n, (x) => x * v, 1) === null);
        if (bad === undefined) { const v = int(r, 2, n - 1); const x = onClock(n, (t) => t * v, 1)!; return yes(`Every one of 1 to ${n - 1} has a partner that brings it to 1, and dividing means multiplying by the partner. For example, ${v} × ${x} = ${v * x}, and that is 1 here.`); }
        return no(`${bad} has no partner: its multiples are ${[...new Set(Array.from({ length: n }, (_, x) => (x * bad) % n))].join(', ')}, and 1 is not among them.`);
      }
      if (id === 'N' || id === 'Z') return no('There is nothing to divide 1 by 2 with: 2x = 1 has no answer among the whole numbers.');
      if (id === 'dual') return no('ε × ε = 0 and ε × 0 = 0. So εx = 0 has more than one answer, and you cannot divide by ε.');
      if (id === 'split') return no('(1 + j)(1 − j) = 1 − j² = 0, although neither factor is 0. So you cannot divide by 1 + j or by 1 − j.');
      if (id === 'S') { const all = zeroPairs(16); const [a, b] = all[int(r, 0, all.length - 1)]; const [x, y] = [pairVec(16, a), pairVec(16, b)]; return no(`(${vecText(x)})(${vecText(y)}) = ${vecText(multiply(x, y))}, although neither factor is 0. If you know only that a product with ${vecText(x)} is 0, you cannot tell what the other factor was.`); }
      const size = sizes[id];
      if (size) { const v = randomVec(size, r, size > 4 ? 1 : 3); const m = v.reduce((s, t) => s + t * t, 0); const w = v.map((t, i) => (i ? 0 - t : t)); return yes(`Always. To turn a into 1/a, flip the signs of the imaginary parts and divide by the squared size. For ${vecText(v)}, the result is (${vecText(w)})/${m}. Multiply by that to divide${size > 4 ? ', on the same side' : ''}.`); }
      if (id === 'No') return yes('Always. 1/ω is ε, and 1/(ω + 1) is the endless sum ε − ε² + ε³ − …');
      const f = fractions.pick(r);
      return yes(`Always. To divide by ${textQ(f)}, multiply by ${textQ(q(f.d, f.n))}.`);
    }
    case 'order': {
      if (n) return no(`If 1 is positive, so is 1 + 1, and so on. But ${n} of them make 0.`);
      if (id === 'Q5') return no('Here −1 is a square. Squares of nonzero numbers have to be positive, so 1 and −1 would both be.');
      if (id === 'dual') return no('One of ε and −ε would be positive. Its square is 0, which is not positive.');
      if (id === 'split') return no('1 + j or its opposite would be positive, and so would 1 − j or its opposite. Their product is 0, which is not positive.');
      if (sizes[id]) { const i = sizes[id]! > 4 ? 'e_1' : 'i'; return no(`Is ${i} positive? Then so is its square, −1. Is −${i} positive? Its square is −1 as well. But 1 = 1 × 1 must be positive too, and 1 and −1 cannot both be.`); }
      return yes(id === 'No' ? 'Yes. For example, 0 < ε < 1/1000 < 1000 < ω.' : 'Yes. They stand in a line, and sums and products of positive numbers are positive.');
    }
    case 'commute': return products(id, seed, 'commute');
    case 'associate': return products(id, seed, 'associate');
    case 'endless': return n ? no(`${Array(n).fill('1').join(' + ')} = ${n}, and that is 0 here.`) : yes('The sums 1, 2, 3, … are all different from 0.');
    case 'tiny': {
      if (id === 'No') return yes('ε = 1/ω lies above 0 and below every 1/n. So do ε/2 and ε².');
      if (n || ['C', 'H', 'O', 'S', 'Q5', 'dual', 'split'].includes(id)) return no(id === 'dual' ? 'ε behaves as if it were tiny, but these numbers cannot be put in order, so it is not “positive”.' : 'There is no order here, so nothing is positive or below anything else.');
      if (id === 'N' || id === 'Z') return no('The smallest positive number here is 1.');
      return no('For any positive x, some 1/n is smaller than x. This is the property of Archimedes.');
    }
  }
}

/* --------------------------------------------------------------- the smallest home of an equation's roots */

export type Home = 'N' | 'Z' | 'Q' | 'R' | 'C' | 'none' | 'all';
export interface Solved { home: Home; roots: string[]; disc: number }
const isSquare = (n: number) => n >= 0 && Number.isInteger(Math.sqrt(n));
const HOMES: readonly Home[] = ['N', 'Z', 'Q'];
/** ax² + bx + c = 0 with whole numbers: the first system of the chain in which it has a root, and its roots. */
export function solveQuadratic(a: number, b: number, c: number): Solved {
  const minus = (s: string) => s.replace('-', '−');
  const place = (p: number, d: number): Home => { const f = q(p, d); return f.d !== BigInt(1) ? 'Q' : f.n < BigInt(0) ? 'Z' : 'N'; };
  if (a === 0) {
    if (b === 0) return { home: c === 0 ? 'all' : 'none', roots: [], disc: 0 };
    return { home: place(-c, b), roots: [textQ(q(-c, b))], disc: b * b };
  }
  const disc = b * b - 4 * a * c;
  if (isSquare(disc)) {
    const s = Math.sqrt(disc);
    const pair = s === 0 ? [[-b, 2 * a]] : [[-b - s, 2 * a], [-b + s, 2 * a]];
    const homes = pair.map(([p, d]) => place(p, d)).sort((x, y) => HOMES.indexOf(x) - HOMES.indexOf(y));
    return { home: homes[0], roots: pair.map(([p, d]) => textQ(q(p, d))), disc };
  }
  let [out, inside] = [1, Math.abs(disc)];
  for (let k = 2; k * k <= inside; k++) while (inside % (k * k) === 0) { inside /= k * k; out *= k; }
  // (−b ± out√inside) / 2a
  const g = [Math.abs(b), out, 2 * Math.abs(a)].reduce((x, y) => { while (y) [x, y] = [y, x % y]; return x; });
  const sgn = a < 0 ? -1 : 1;
  const [B, O, D] = [(-b * sgn) / g, out / g, (2 * Math.abs(a)) / g];
  const surd = `${O === 1 ? '' : O}${inside === 1 ? '' : `√${inside}`}${disc < 0 ? 'i' : ''}`;
  const core = `${B ? minus(String(B)) + ' ' : ''}±${B ? ' ' : ''}${surd}`;
  return { home: disc > 0 ? 'R' : 'C', roots: [D === 1 ? core : `(${core})/${D}`], disc };
}
