/**
 * Is this number zero? A small cousin of the procedure in Daniel Richardson, "How to recognize zero",
 * J. Symbolic Comput. 24 (1997) 627–645. Two searches run side by side:
 *  - rewriting to a normal form, where the word "0" is a proof that the number is 0, and where some other forms (one
 *    product, an algebraic number, a number that an old theorem makes transcendental) prove that it is not;
 *  - balls of growing precision, where a ball that misses 0 is a proof that it is not.
 * Neither can ever give a wrong answer. Schanuel's conjecture promises that one of them succeeds, but only for
 * numbers whose normal form is complete (see `isComplete`); for the others this small version may give up.
 */
import type { Expr } from '@/lib/calculus/expr';
import { NeedMoreDigits, Reals, TooLarge } from './ball';
import { ballOf } from './evaluate';
import { knownFree } from './machine';
import { isAlgebraic, isComplete, isZero, normalise, type Num } from './tower';

const B0 = BigInt(0);

interface Look {
  digits: number;
  /** log₁₀ of the size of the middle of the ball, and of its radius. Null when no ball was reached. */
  middle: number | null;
  radius: number | null;
  /** The ball does not contain 0. */
  misses: boolean;
}
export interface ZeroReport {
  answer: 'zero' | 'not zero' | 'gave up';
  form: Num | null;
  /** Why there is no normal form. */
  problem: string | null;
  complete: boolean;
  /** The exact form alone proves that the number is not 0. */
  byForm: boolean;
  looks: Look[];
}
/** A form that cannot stand for 0: a product of numbers that are not 0, an algebraic number, or a transcendental one. */
const cannotVanish = (a: Num): boolean => !isZero(a) && (a.terms.length === 1 || isAlgebraic(a) || knownFree(a) === 'classical');
export const DIGITS = [5, 10, 20, 30, 40, 60, 80, 120, 160, 240];

export function zeroTest(e: Expr): ZeroReport {
  let form: Num | null = null;
  let problem: string | null = null;
  try {
    form = normalise(e);
  } catch (x) {
    problem = x instanceof Error ? x.message : 'There is no exact form for it here';
  }
  const looks: Look[] = [];
  for (const digits of DIGITS) {
    const R = Reals.forDigits(digits);
    const size = (b: { m: bigint; r: bigint }, part: 'm' | 'r') => {
      const v = part === 'm' ? (b.m < B0 ? -b.m : b.m) : b.r;
      return v ? log10(v) - R.bits * Math.log10(2) : -Infinity;
    };
    try {
      const v = ballOf(R, e);
      const [middle, radius] = [Math.max(size(v.re, 'm'), size(v.im, 'm')), Math.max(size(v.re, 'r'), size(v.im, 'r'))];
      const misses = !R.cTouchesZero(v);
      looks.push({ digits, middle: Number.isFinite(middle) ? middle : null, radius: Number.isFinite(radius) ? radius : null, misses });
      if (misses) break;
    } catch (x) {
      if (x instanceof TooLarge) {
        // The digits are out of reach, but the exact form may still decide.
        if (form && (isZero(form) || cannotVanish(form))) break;
        throw x;
      }
      // A logarithm or a quotient could not be started with so few digits.
      if (!(x instanceof NeedMoreDigits)) throw x;
      looks.push({ digits, middle: null, radius: null, misses: false });
    }
  }
  const missed = looks.some((l) => l.misses);
  const zero = form !== null && isZero(form);
  const byForm = form !== null && cannotVanish(form);
  return { answer: zero ? 'zero' : missed || byForm ? 'not zero' : 'gave up', form, problem, complete: form !== null && isComplete(form), byForm, looks };
}
const log10 = (n: bigint): number => {
  const s = String(n);
  return s.length - 1 + Math.log10(Number(s.slice(0, 15)) / 10 ** (Math.min(15, s.length) - 1));
};

/* ------------------------------------------------------------ solving e^x = c·x by cutting up an interval */

export interface Cell {
  lo: number;
  hi: number;
  /** none: no solution inside, for certain. one: exactly one. open: not known yet. */
  kind: 'none' | 'one' | 'open';
}
const up = (v: number) => v + Math.abs(v) * 4e-16 + 1e-300;
const down = (v: number) => v - Math.abs(v) * 4e-16 - 1e-300;
/** Bounds for f(x) = e^x − c·x on [lo, hi], with c > 0, rounded outwards. */
function rangeOf(c: number, lo: number, hi: number): [number, number] {
  // On each piece take the better of the plain bounds and the mean value form.
  const plain: [number, number] = [down(down(Math.exp(lo)) - up(c * hi)), up(up(Math.exp(hi)) - down(c * lo))];
  const mid = (lo + hi) / 2;
  const at = [down(down(Math.exp(mid)) - up(c * mid)), up(up(Math.exp(mid)) - down(c * mid))];
  const slope = [down(down(Math.exp(lo)) - up(c)), up(up(Math.exp(hi)) - down(c))];
  const half = up((hi - lo) / 2);
  const reach = up(Math.max(Math.abs(slope[0]), Math.abs(slope[1])) * half);
  return [Math.max(plain[0], down(at[0] - reach)), Math.min(plain[1], up(at[1] + reach))];
}
/** Rows of cells: every open cell of one row is halved in the next. */
export function solveByCutting(c: number, lo: number, hi: number, depth: number): Cell[][] {
  const judge = (a: number, b: number): Cell => {
    const [low, high] = rangeOf(c, a, b);
    if (low > 0 || high < 0) return { lo: a, hi: b, kind: 'none' };
    // f′ = e^x − c keeps one sign, and f changes sign: exactly one solution.
    const [s0, s1] = [down(down(Math.exp(a)) - up(c)), up(up(Math.exp(b)) - down(c))];
    const [fa, fb] = [Math.exp(a) - c * a, Math.exp(b) - c * b];
    const sure = (v: number, x: number) => Math.abs(v) > 1e-14 * (Math.exp(x) + Math.abs(c * x));
    if ((s0 > 0 || s1 < 0) && fa * fb < 0 && sure(fa, a) && sure(fb, b)) return { lo: a, hi: b, kind: 'one' };
    return { lo: a, hi: b, kind: 'open' };
  };
  const rows: Cell[][] = [[judge(lo, hi)]];
  while (rows.length < depth && rows[rows.length - 1].some((x) => x.kind === 'open')) {
    rows.push(rows[rows.length - 1].filter((x) => x.kind === 'open').flatMap(({ lo: a, hi: b }) => {
      // Cut a little off the middle, so that a solution is not left sitting on an edge.
      const m = a + (b - a) * 0.4871;
      return [judge(a, m), judge(m, b)];
    }));
  }
  return rows;
}
