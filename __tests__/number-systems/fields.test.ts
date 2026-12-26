import { describe, expect, it } from 'vitest';
import * as F from '@/lib/number-systems/finite';
import * as R from '@/lib/number-systems/roots';
import * as C from '@/lib/number-systems/build';
import * as S from '@/lib/number-systems/small';
import * as M from '@/lib/number-systems/machine';
import { parse, diff, evaluate } from '@/lib/calculus/expr';
import { exact, q, textQ, toNumber } from '@/lib/real-analysis/rational';
import { randomSource } from '@/lib/number-systems/hypercomplex';

describe('finite worlds', () => {
  it('divides exactly when the clock is prime', () => {
    for (let n = 2; n < 40; n++) { const all = Array.from({ length: n - 1 }, (_, i) => F.inverseOn(i + 1, n)).every((v) => v !== null); expect(all).toBe(F.isPrime(n)); expect(!F.zeroProduct(n)).toBe(F.isPrime(n)); }
  });
  it('makes a field of p² numbers exactly when i² has no root', () => {
    for (const p of [3, 5, 7, 11, 13]) for (let c = 1; c < p; c++) {
      let dead = false;
      for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) for (let d = 0; d < p; d++) { if (!(a || b)) continue; const m = F.mulPlane(p, c, [a, b], [d, 1]); if (!m[0] && !m[1]) dead = true; }
      expect(F.isField(p, c)).toBe(!dead);
      if (F.isField(p, c)) expect(F.generators(p, c).length).toBeGreaterThan(0);
    }
    expect([3, 5, 7, 11, 13].map((p) => F.isField(p, -1))).toEqual([true, false, true, true, false]);
    expect(F.generators(3, -1)).toHaveLength(4);
  });
  it('has lines with p points, one through any two', () => {
    const l = F.lineThrough(7, [1, 2], [5, 5])!;
    const pts = F.pointsOf(7, (x, y) => F.mod(l.alpha * x + l.beta * y - l.gamma, 7) === 0);
    expect(pts).toHaveLength(7);
    expect(pts).toContainEqual([1, 2]);
    expect(pts).toContainEqual([5, 5]);
    for (const p of [3, 5, 7, 11, 13, 17, 19]) expect(F.pointsOf(p, (x, y) => F.mod(x * x + y * y - 1, p) === 0)).toHaveLength(p % 4 === 1 ? p - 1 : p + 1);
  });
});
describe('digits to the left', () => {
  it('makes …999 minus one', () => {
    const n = F.leftward('(9)', 10, 24) as bigint;
    expect(F.columnSum(n, BigInt(1), 10, 24).digits).toBe('0'.repeat(24));
    expect(F.columnProduct(n, n, 10, 24)).toBe('1'.padStart(24, '0'));
    expect(F.leftward('(9)', 9, 5)).toMatch(/up to 8/);
    expect(F.leftward('x', 10, 5)).toMatch(/Write it/);
    expect(F.leftward('', 10, 5)).toMatch(/Write it/);
  });
  it('writes fractions', () => {
    const third = F.leftFraction(1, 3, 10, 12)!;
    expect(F.digitsOf(third, 10, 12)).toBe('666666666667');
    expect(F.columnProduct(third, BigInt(3), 10, 12)).toBe('1'.padStart(12, '0'));
    expect(F.leftFraction(1, 5, 10, 12)).toBeNull();
  });
  it('has two factors of 0 in base ten', () => {
    const v = F.selfSquare(20);
    expect(F.digitsOf(v, 10, 10)).toBe('8212890625');
    expect(F.columnProduct(v, v, 10, 20)).toBe(F.digitsOf(v, 10, 20));
    expect(F.columnProduct(v, v - BigInt(1), 10, 20)).toBe('0'.repeat(20));
  });
  it('finds digits of roots one by one', () => {
    let chosen: number[] = [2];
    for (let k = 0; k < 12; k++) { const d = F.nextSquareDigits(5, -1, chosen); expect(d).toHaveLength(1); chosen = [...chosen, d[0]]; }
    expect(F.nextSquareDigits(5, -1, [])).toEqual([2, 3]);
    expect(F.nextSquareDigits(5, 2, [])).toEqual([]);
    expect(F.nextSquareDigits(7, 2, [])).toEqual([3, 4]);
  });
});
describe('roots of polynomials', () => {
  const p = R.fromRoots([R.cx(1), R.cx(-1, 1), R.cx(0.5, -1.2), R.cx(-1.4)]);
  it('counts them by winding', () => {
    expect(R.windingOnCircle(p, R.cx(0), R.safeRadius(p)).turns).toBe(4);
    expect(R.windingOnCircle(p, R.cx(0), 0.2).turns).toBe(0);
    expect(R.windingOnCircle(p, R.cx(0), 1.2).turns).toBe(1);
    const h = R.hunt(p, R.safeRadius(p), 7);
    for (const level of h) expect(level.reduce((s, b) => s + b.count, 0)).toBe(4);
    const twice = R.fromRoots([R.cx(1), R.cx(1), R.cx(-1)]);
    expect(R.hunt(twice, 3, 6).at(-1)!.map((b) => b.count).sort()).toEqual([1, 2]);
  });
  it('swaps the roots of z² = c once c has gone round 0', () => {
    const at = (t: number) => [R.cx(-Math.cos(t), -Math.sin(t)), R.cx(0), R.cx(1)];
    const start = R.polyRoots(at(0));
    let now = start;
    for (let k = 1; k <= 60; k++) now = R.follow(now, R.polyRoots(at((2 * Math.PI * k) / 60)));
    expect(R.permutation(start, now)).toEqual([1, 0]);
    expect(R.cycles([1, 0])).toBe('(A B)');
    expect(R.cycles([0, 2, 3, 1])).toBe('(B C D)');
  });
  it('always rolls down to a root', () => {
    const r = randomSource(4);
    for (let k = 0; k < 40; k++) { const c = [...Array.from({ length: 2 + (k % 4) }, () => R.cx(4 * r() - 2, 4 * r() - 2)), R.cx(1)]; const path = R.rollDown(c, R.cx(4 * r() - 2, 4 * r() - 2)); expect(R.abs(R.evalPoly(c, path.at(-1)!))).toBeLessThan(1e-6); }
    // z² + 1 from 0, where the slope is 0 and a ball on the real line is stuck
    expect(R.abs(R.evalPoly([R.cx(1), R.cx(0), R.cx(1)], R.rollDown([R.cx(1), R.cx(0), R.cx(1)], R.cx(0)).at(-1)!))).toBeLessThan(1e-8);
  });
  it('writes them down', () => expect(R.polyLabel([R.cx(-2), R.cx(0, 1), R.cx(1)])).toBe('z^2 + 1iz − 2'));
});
describe('drawing numbers', () => {
  it('folds a cube root', () => {
    for (const k of [0.3, 1, 2, 3, 7.5]) {
      const m = -1 / Math.cbrt(k);
      expect(C.miss(m, k)).toBeCloseTo(0, 9);
      expect(C.creaseFor(m)).toBeCloseTo(Math.cbrt(k), 12);
      expect(C.mirror([-1, 0], m, C.creaseFor(m))[0]).toBeCloseTo(1, 12);
      expect(C.miss(1.2 * m, k) * C.miss(0.8 * m, k)).toBeLessThan(0);
    }
  });
  it('keeps square roots exact and knows when one is new', () => {
    let t: C.Tower = { roots: [] };
    const first = C.sqrtN(t, q(2));
    const second = C.sqrtN(first.t, q(5));
    t = second.t;
    const [two, root5] = [first.root, second.root];
    expect(C.textN(t, C.mulN(t, two, two))).toBe('2');
    const eight = C.sqrtN(t, q(8));
    expect(eight.t.roots).toHaveLength(2);
    expect(C.textN(eight.t, eight.root)).toBe('2√2');
    const sum = C.addN(two, root5);
    const sq = C.mulN(t, sum, sum);
    const back = C.sqrtN(t, sq);
    expect(back.t.roots).toHaveLength(2);
    expect(C.valueN(t, C.subN(back.root, sum))).toBeCloseTo(0, 12);
    expect(C.textN(t, C.mulN(t, sum, C.invN(t, sum)))).toBe('1');
    const nested = C.sqrtN(t, C.addN(q(2), two));
    expect(nested.t.roots).toHaveLength(3);
    expect(C.valueN(nested.t, nested.root)).toBeCloseTo(Math.sqrt(2 + Math.SQRT2), 12);
  });
  it('finds all real roots of small equations', () => {
    const near = (a: number[], b: number[]) => { expect(a).toHaveLength(b.length); a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 9)); };
    near(C.realRoots([-6, 11, -6, 1], -5, 5), [1, 2, 3]);
    near(C.realRoots([-1, -1, 0, 1], -5, 5), [1.324717957244746]);
    near(C.realRoots([1, 0, 1], -5, 5), []);
    near(C.realRoots([1, -2, 1], -5, 5), [1]);
    const c = C.crowd(2, 3, -2, 2);
    expect(c.equations).toBe(3 * 7 + 3 * 49);
    for (const v of c.x) expect(Math.abs(v)).toBeLessThanOrEqual(2);
    expect(Array.from(c.x).some((v) => Math.abs(v - Math.SQRT2) < 1e-9)).toBe(true);
  });
});
describe('infinitely small numbers', () => {
  it('carries the derivative along', () => {
    for (const s of ['x^3-2x', 'sin(x)*exp(x)', 'sqrt(x^2+1)', '1/(1+x^2)', 'x^x', 'ln(x)/x', 'atan(3x)', '2^x', 'cbrt(x)'])
      for (const x of [0.3, 1, 2.2]) { const e = parse(s); const r = S.runDual(e, x).value; expect(r.v).toBeCloseTo(evaluate(e, { x }), 9); expect(r.d).toBeCloseTo(evaluate(diff(e), { x }), 7); }
    expect(S.runDual(parse('x^2'), 0).value).toEqual({ v: 0, d: 0 });
  });
  const ratio = (s: string) => { const r = S.readRatio(s); if ('problem' in r) throw new Error(r.problem); return r; };
  it('splits a number into its shadow and what is left', () => {
    const j = S.judge(ratio('(3N^2+N)/(N^2-1)'));
    expect(j.size).toBe('finite');
    expect(textQ(j.near!)).toBe('3');
    expect(S.termText(j.rest!)).toBe('1/N');
    expect(S.judge(ratio('1/N^2')).size).toBe('tiny');
    expect(S.judge(ratio('N-1000')).size).toBe('huge');
    expect(S.judge(ratio('N-N')).size).toBe('zero');
    expect(S.termText(S.judge(ratio('5/(3N^2)')).lead!)).toBe('5/(3N^2)');
  });
  it('orders them as the sequences are ordered in the end', () => {
    expect(S.compareRatios(ratio('N^2'), ratio('1000N'))).toBe(1);
    expect(S.settlesAt(ratio('N^2'), ratio('100N'))).toBe(101);
    expect(S.settlesAt(ratio('N^2'), ratio('1000N'))).toBeNull();
    expect(S.compareRatios(ratio('1/N'), ratio('2/(2N)'))).toBe(0);
  });
  it.each(['', '1/0', 'sin(N)', 'N^0.5', 'x', 'N^9', '((', '1/(N-N)'])('refuses %s', (s) => expect(S.readRatio(s)).toHaveProperty('problem'));
});
describe('machine numbers', () => {
  it('steps from one double to the next', () => {
    expect(M.gapAt(1)).toBe(Number.EPSILON);
    expect(M.gapAt(1, true)).toBe(2 ** -23);
    const n = M.neighbours(0.1, 1);
    expect(textQ(n[1].exact)).toBe('3602879701896397/36028797018963968');
    expect(M.neighbours(0, 2).map((v) => v.value)[1]).toBe(-Number.MIN_VALUE);
  });
  it('lists small formats and rounds to even', () => {
    const e = M.positives({ exponent: 3, fraction: 2 });
    expect(e).toHaveLength(28);
    e.forEach((v, i) => i && expect(v).toBeGreaterThan(e[i - 1]));
    expect(e.at(-1)).toBe(14);
    expect(M.positives({ exponent: 5, fraction: 10 }).at(-1)).toBe(65504);
    expect(M.snap(e, 9)).toBe(8);
    expect(M.snap(e, 11)).toBe(12);
    expect(M.snap(e, -9.1)).toBe(-10);
    expect(M.snap(e, 15)).toBeNull();
    const r = M.sumReport(e);
    expect(r.exact + r.rounded + r.over).toBe(28 * 28);
  });
  it('runs the race and shows who is right', () => {
    const m = M.RACES[0].rows(30).at(-1)!;
    expect(m.double).toBeCloseTo(100, 6);
    // 6 is approached like (5/6)^n
    expect(m.exact).toBeCloseTo(6, 1);
    expect(M.RACES[1].rows(40).at(-1)!.exact).toBe(0.1);
    expect(Math.abs(M.RACES[1].rows(40).at(-1)!.double)).toBeGreaterThan(1);
    for (const race of M.RACES) for (const row of race.rows(40)) { expect(row.low).toBeLessThanOrEqual(row.exact * (1 + 1e-15) + 1e-15); expect(row.high).toBeGreaterThanOrEqual(row.exact * (1 - 1e-15) - 1e-15); }
    expect(toNumber(exact(0.1))).toBe(0.1);
  });
});
