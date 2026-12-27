import { describe, expect, it } from 'vitest';
import { adaptive, backwardEuler, euler, jacobian, march, midpoint, rk4, solveLinear, trapezoid, type Rhs, type Stepper } from '@/lib/diff-equations/solve';
import { apply2, expm2, matrixWith, natureOf, pathFrom, readPlanar, readSlope, restPoints, times2, zeroLines, type M2 } from '@/lib/diff-equations/plane';

const swing: Rhs = (_t, y, o) => {
  o[0] = y[1];
  o[1] = -y[0];
};
const order = (s: Stepper) => {
  const err = (n: number) => {
    const { y } = march(s, swing, 0, [1, 0], 2, n);
    return Math.hypot(y[n][0] - Math.cos(2), y[n][1] + Math.sin(2));
  };
  return Math.log2(err(64) / err(128));
};
describe('solvers', () => {
  it.each([['euler', euler, 1], ['midpoint', midpoint, 2], ['rk4', rk4, 4], ['backward Euler', backwardEuler, 1], ['trapezoid', trapezoid, 2]] as const)('%s has its order', (_n, s, p) => {
    expect(order(s)).toBeGreaterThan(p - 0.15);
    expect(order(s)).toBeLessThan(p + 0.15);
  });
  it('adaptive solver keeps to its tolerance, forwards and backwards', () => {
    for (const tol of [1e-5, 1e-8, 1e-11]) {
      const s = adaptive(swing, 0, [1, 0], 10, { tol });
      expect(s.end).toBe('done');
      expect(s.t.at(-1)).toBe(10);
      expect(Math.abs(s.y.at(-1)![0] - Math.cos(10))).toBeLessThan(60 * tol);
    }
    expect(adaptive(swing, 3, [Math.cos(3), -Math.sin(3)], 0).y.at(-1)![0]).toBeCloseTo(1, 6);
  });
  it('adaptive error falls with order five', () => {
    const e = (tol: number) => {
      const s = adaptive(swing, 0, [1, 0], 20, { tol });
      return { calls: s.calls, err: Math.abs(s.y.at(-1)![0] - Math.cos(20)) };
    };
    const [a, b] = [e(1e-6), e(1e-10)];
    const p = Math.log(a.err / b.err) / Math.log(b.calls / a.calls);
    expect(p).toBeGreaterThan(4);
    expect(p).toBeLessThan(6.5);
  });
  it('says so when a solution escapes', () => {
    const s = adaptive((_t, y, o) => void (o[0] = y[0] * y[0]), 0, [1], 2);
    expect(s.end).toBe('grew without bound');
    expect(s.t.at(-1)).toBeCloseTo(1, 5);
    expect(adaptive(swing, 0, [1, 0], 1000, { most: 5 }).end).toBe('too many steps');
  });
  it('implicit steps survive stiffness', () => {
    const stiff: Rhs = (t, y, o) => void (o[0] = -1000 * (y[0] - Math.cos(t)));
    expect(Math.abs(march(backwardEuler, stiff, 0, [0], 1, 20).y.at(-1)![0] - Math.cos(1))).toBeLessThan(0.01);
    expect(march(euler, stiff, 0, [0], 1, 20).y.length).toBeLessThan(20);
  });
  it('solves linear systems and finds slopes', () => {
    expect(solveLinear([[0, 2], [1, 1]], [4, 5])).toEqual([3, 2]);
    expect(solveLinear([[1, 1], [1, 1]], [1, 2])).toBeNull();
    const J = jacobian((_t, y, o) => { o[0] = y[0] * y[1]; o[1] = Math.sin(y[0]); }, 0, [2, 3]);
    expect(J[0][0]).toBeCloseTo(3, 6);
    expect(J[1][0]).toBeCloseTo(Math.cos(2), 6);
  });
});
describe('laws in the plane', () => {
  it('names every kind of rest point', () => {
    const k = (m: M2) => natureOf(m).kind;
    expect(k([-1, 0, 0, -2])).toBe('sink');
    expect(k([1, 0, 0, 2])).toBe('source');
    expect(k([1, 0, 0, -2])).toBe('saddle');
    expect(k([-0.1, 1, -1, -0.1])).toBe('spiral sink');
    expect(k([0.1, 1, -1, 0.1])).toBe('spiral source');
    expect(k([0, 1, -1, 0])).toBe('centre');
    expect(k([0, 1, 0, 0])).toBe('degenerate');
    expect(natureOf([0, 1, -1, 0]).sure).toBe(false);
    expect(natureOf([-1, 1, 0, -1])).toMatchObject({ kind: 'sink', border: true, sure: true });
  });
  it('finds and classifies the rest points of typed laws', () => {
    const p = readPlanar('x(3 - x - 2y)', 'y(2 - x - y)').value!;
    const { points } = restPoints(p, { x0: -0.5, x1: 4, y0: -0.5, y1: 3 });
    expect(points.map((q) => [Math.round(q.x), Math.round(q.y), q.kind])).toEqual([[0, 0, 'source'], [0, 2, 'sink'], [1, 1, 'saddle'], [3, 0, 'sink']]);
    const pend = readPlanar('y', '-sin(x)').value!;
    expect(restPoints(pend, { x0: -7, x1: 7, y0: -3, y1: 3 }).points.map((q) => q.kind)).toEqual(['centre', 'saddle', 'centre', 'saddle', 'centre']);
    expect(restPoints(readPlanar('x', 'x').value!, { x0: -1, x1: 1, y0: -1, y1: 1 }).points.length).toBe(0);
    expect(restPoints(readPlanar('1', '1').value!, { x0: -1, x1: 1, y0: -1, y1: 1 }).points).toEqual([]);
  });
  it('explains what it cannot read', () => {
    expect(readPlanar('x +', 'y')).toMatchObject({ value: null, which: 0 });
    expect(readPlanar('x', 'z')).toMatchObject({ value: null, which: 1 });
    expect(readPlanar('sqrt(-1)', 'y').error).toMatch(/no value/);
    expect(readSlope('y - t').value!.steady).toBe(false);
    expect(readSlope('y(1 - y)').value!.steady).toBe(true);
  });
  it('exponentials agree with series, solver and each other', () => {
    for (const m of [[0, 1, -1, 0], [1, 2, 3, -1], [-1, 1, 0, -1], [0.3, -2, 1, 0.1], [0, 0, 0, 0]] as M2[]) {
      let term: M2 = [1, 0, 0, 1];
      const sum = [1, 0, 0, 1];
      for (let k = 1; k < 40; k++) {
        term = times2(term, m).map((v) => v / k) as unknown as M2;
        term.forEach((v, i) => (sum[i] += v));
      }
      expm2(m).forEach((v, i) => expect(v).toBeCloseTo(sum[i], 9));
      const [x, y] = pathFrom((a, b) => apply2(m, a, b), 1, 0.5, 1, { x0: -99, x1: 99, y0: -99, y1: 99 }).at(-1)!;
      const [u, v] = apply2(expm2(m), 1, 0.5);
      expect(x).toBeCloseTo(u, 3);
      expect(y).toBeCloseTo(v, 3);
      expect(expm2(m)[0] * expm2(m)[3] - expm2(m)[1] * expm2(m)[2]).toBeCloseTo(Math.exp(m[0] + m[3]), 9);
    }
  });
  it('builds a matrix for every place on the map', () => {
    for (const t of [-3, -1, 0, 0.5, 3]) for (const d of [-4, -1, 0, 1, 2.25, 5]) {
      const n = natureOf(matrixWith(t, d));
      expect(n.trace).toBeCloseTo(t, 10);
      expect(n.det).toBeCloseTo(d, 10);
    }
  });
  it('traces a circle and not a pole', () => {
    const b = { x0: -2, x1: 2, y0: -2, y1: 2 };
    const c = zeroLines((x, y) => x * x + y * y - 1, b, 41, 41);
    expect(c.length).toBeGreaterThan(60);
    for (const [x, y] of c) expect(Math.hypot(x, y)).toBeCloseTo(1, 1);
    expect(zeroLines((x) => 1 / (x - 0.013), b, 41, 41)).toEqual([]);
  });
});
