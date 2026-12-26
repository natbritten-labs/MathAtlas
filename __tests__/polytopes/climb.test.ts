import { describe, expect, it } from 'vitest';
import { balance, centralPath, climb, ellipseArea, ellipseLoop, halve, halvingFactor, kleeMinty, kleeMintyStart, randomProgram, roundEllipse, RULES, shake, startsAt } from '@/lib/polytopes/climb';
import { hull2, inside, type P2 } from '@/lib/polytopes/flat';
import { dot, gaussian, random, solve } from '@/lib/polytopes/vec';

describe('walking along edges', () => {
  it('reaches the same best value by every rule, checked against all corners', () => {
    const rnd = random(1);
    for (let k = 0; k < 25; k++) {
      const p = randomProgram(3, 6, rnd);
      let best = -Infinity;
      for (let a = 0; a < 9; a++) for (let b = a + 1; b < 9; b++) for (let c = b + 1; c < 9; c++) {
        const x = solve([a, b, c].map((i) => p.rows[i]), [a, b, c].map((i) => p.limits[i]));
        if (x && p.rows.every((r, i) => dot(r, x) <= p.limits[i] + 1e-9)) best = Math.max(best, dot(p.goal, x));
      }
      for (const { id } of RULES) {
        const c = climb(p, [0, 1, 2], id, rnd);
        expect(c.end).toBe('top');
        expect(dot(p.goal, c.path.at(-1)!)).toBeCloseTo(best, 8);
        c.path.slice(1).forEach((x, i) => expect(dot(p.goal, x)).toBeGreaterThan(dot(p.goal, c.path[i]) - 1e-9));
      }
    }
  });
  it('sends Dantzig’s rule past every corner of the Klee–Minty cube, and the steepest rule straight up', () => {
    for (let n = 2; n <= 12; n++) {
      const p = kleeMinty(n);
      expect(startsAt(p, kleeMintyStart(n))).toBe(true);
      const c = climb(p, kleeMintyStart(n), 'dantzig');
      expect(c.path).toHaveLength(2 ** n);
      expect(c.end).toBe('top');
      expect(c.path.at(-1)![n - 1]).toBeCloseTo(1, 9);
      expect(new Set(c.path.map((x) => x.map((v) => v.toFixed(7)).join())).size).toBeGreaterThan(2 ** n * 0.9);
      expect(climb(p, kleeMintyStart(n), 'greatest').path).toHaveLength(2);
      expect(climb(p, kleeMintyStart(n), 'steepest').path.length).toBeLessThanOrEqual(n + 1);
    }
  });
  it('is quick again once the walls are shaken', () => {
    const rnd = random(9);
    const n = 8;
    let total = 0;
    let runs = 0;
    for (let k = 0; k < 60; k++) {
      const p = shake(kleeMinty(n), 0.05, () => gaussian(rnd));
      if (!startsAt(p, kleeMintyStart(n))) continue;
      const c = climb(p, kleeMintyStart(n), 'dantzig');
      total += c.path.length - 1;
      runs++;
    }
    expect(runs).toBeGreaterThan(5);
    expect(total / runs).toBeLessThan(80);
  });
  it('says when there is no top, and stops at its cap', () => {
    expect(climb({ rows: [[-1, 0], [0, -1]], limits: [0, 0], goal: [1, 1] }, [0, 1], 'bland').end).toBe('unbounded');
    expect(climb(kleeMinty(8), kleeMintyStart(8), 'dantzig', Math.random, 20).end).toBe('gave up');
  });
});
describe('through the middle', () => {
  it('ends where the edges end', () => {
    const rnd = random(4);
    for (let k = 0; k < 20; k++) {
      const p = randomProgram(3, 8, rnd);
      const c = centralPath(p, [0.05, 0.05, 0.05], 1.6, 1e-6)!;
      const e = climb(p, [0, 1, 2], 'steepest');
      expect(dot(p.goal, c.path.at(-1)!)).toBeCloseTo(dot(p.goal, e.path.at(-1)!), 4);
      c.path.forEach((x) => p.rows.forEach((r, i) => expect(dot(r, x)).toBeLessThan(p.limits[i])));
    }
  });
  it('balances a box at its middle, and refuses a start outside', () => {
    const box = { rows: [[1, 0], [-1, 0], [0, 1], [0, -1]], limits: [2, 0, 1, 1], goal: [1, 0] };
    expect(balance(box, 0, [0.3, 0.6])!.at[0]).toBeCloseTo(1, 6);
    expect(balance(box, 0, [3, 0])).toBeNull();
  });
  it('shrinks ellipses by the known factor and keeps the right half', () => {
    let e = { centre: [0, 0], shape: [[4, 0], [0, 4]] };
    const before = ellipseArea(e);
    e = halve(e, [0.6, 0.8]);
    expect(ellipseArea(e) / before).toBeCloseTo(halvingFactor(2), 9);
    expect(halvingFactor(2)).toBeLessThan(Math.exp(-1 / 6));
    const loop = ellipseLoop(e, 1.000001) as P2[];
    for (let i = 0; i < 100; i++) {
      const a = (i / 100) * 2 * Math.PI;
      const q: P2 = [1.999 * Math.cos(a), 1.999 * Math.sin(a)];
      if (0.6 * q[0] + 0.8 * q[1] <= 0) expect(inside(loop, q)).toBe(true);
    }
  });
  it('fits an ellipse round a shape whose half-size copy is inside (John)', () => {
    const rnd = random(6);
    for (let k = 0; k < 15; k++) {
      const h = hull2(Array.from({ length: 12 }, (): P2 => [rnd() * 3, rnd()]));
      const e = roundEllipse(h)!;
      const outer = ellipseLoop(e, 1.0001, 720) as P2[];
      const inner = ellipseLoop(e, 0.499) as P2[];
      h.forEach((p) => expect(inside(outer, p)).toBe(true));
      inner.forEach((p) => expect(inside(h, p)).toBe(true));
    }
    expect(roundEllipse([[0, 0], [1, 1]])).toBeNull();
    const t = roundEllipse([[1, 0], [-0.5, Math.sqrt(3) / 2], [-0.5, -Math.sqrt(3) / 2]])!;
    expect(ellipseArea(t)).toBeCloseTo(Math.PI, 3);
  });
});
