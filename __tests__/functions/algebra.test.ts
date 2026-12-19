import { describe, expect, it } from 'vitest';
import { andThen, applySteps, describeTransform, IDENTITY, movePoint, stepTransform, transformed, transformText, undo, type Step, type Transform } from '@/lib/functions/transforms';
import { lineThrough, meet, squaredMisses } from '@/lib/functions/lines';
import { completeSquare, discriminant, fromVertex, solveQuadratic, throwBall } from '@/lib/functions/quadratics';
import { degree, derivative, divide, endBehaviour, evalPoly, fromRoots, interpolant, interpolate, multiply, realRoots, trim } from '@/lib/functions/polynomials';
import { analyseRational, fromZerosAndPoles, rationalFn } from '@/lib/functions/rational';
import { fractionPower, gcd, ladder, scaledUp } from '@/lib/functions/powers';
import { sampleCurve } from '@/lib/functions/formula';
import { mulberry32 } from '@/lib/rl/random';

const random = mulberry32(7);
const between = (lo: number, hi: number) => lo + (hi - lo) * random();
const nonzero = (size: number) => (random() < 0.5 ? -1 : 1) * between(0.2, size);
const anyTransform = (): Transform => ({ a: nonzero(4), b: nonzero(4), h: between(-5, 5), k: between(-5, 5) });
const f = (x: number) => Math.sin(x) + x * x * 0.1;

describe('transformations', () => {
  it('composes: moving by s then t equals moving by s.andThen(t)', () => {
    for (let i = 0; i < 100; i++) {
      const [s, t, x] = [anyTransform(), anyTransform(), between(-5, 5)];
      expect(transformed(f, andThen(s, t))(x)).toBeCloseTo(transformed(transformed(f, s), t)(x), 6);
    }
  });

  it('undo undoes, both ways round', () => {
    for (let i = 0; i < 100; i++) {
      const t = anyTransform();
      for (const id of [andThen(t, undo(t)), andThen(undo(t), t)]) {
        expect(id.a).toBeCloseTo(1, 10);
        expect(id.b).toBeCloseTo(1, 10);
        expect(id.h).toBeCloseTo(0, 9);
        expect(id.k).toBeCloseTo(0, 9);
      }
    }
  });

  it('moves points onto the new graph', () => {
    for (let i = 0; i < 100; i++) {
      const [t, u] = [anyTransform(), between(-5, 5)];
      const [x, y] = movePoint([u, f(u)], t);
      expect(transformed(f, t)(x)).toBeCloseTo(y, 6);
    }
  });

  it('is associative and has an identity', () => {
    const [r, s, t] = [anyTransform(), anyTransform(), anyTransform()];
    const [p, q] = [andThen(andThen(r, s), t), andThen(r, andThen(s, t))];
    for (const key of ['a', 'b', 'h', 'k'] as const) expect(p[key]).toBeCloseTo(q[key], 9);
    expect(andThen(IDENTITY, t)).toEqual(t);
  });

  it('shows that shift and stretch do not swap', () => {
    const right: Step = { kind: 'right', by: 3 };
    const wide: Step = { kind: 'wide', by: 2 };
    expect(applySteps([right, wide])).toMatchObject({ b: 0.5, h: 6 });
    expect(applySteps([wide, right])).toMatchObject({ b: 0.5, h: 3 });
    expect(stepTransform({ kind: 'tall', by: 2 }).a).toBe(2);
  });

  it('writes formulas and descriptions', () => {
    expect(transformText({ a: 2, b: 1, h: 3, k: 1 })).toBe('2f(x − 3) + 1');
    expect(transformText({ a: -1, b: 0.5, h: -2, k: 0 })).toBe('−f(0.5(x + 2))');
    expect(transformText(IDENTITY)).toBe('f(x)');
    expect(describeTransform({ a: 1, b: 1, h: 3, k: 0 })).toEqual(['move 3 right']);
    expect(describeTransform(IDENTITY)).toEqual([]);
  });
});

describe('lines', () => {
  it('passes through both points and meets where both agree', () => {
    for (let i = 0; i < 50; i++) {
      const p = [between(-5, 5), between(-5, 5)] as const;
      const q = [between(-5, 5), between(-5, 5)] as const;
      const line = lineThrough(p, q)!;
      expect(squaredMisses(line, [p, q])).toBeCloseTo(0, 8);
      const other = { m: line.m + 1, c: between(-5, 5) };
      const at = meet(line, other);
      if (at.kind !== 'point') throw new Error('should meet');
      expect(other.m * at.x + other.c).toBeCloseTo(at.y, 8);
    }
    expect(lineThrough([1, 2], [1, 5])).toBeNull();
    expect(meet({ m: 1, c: 2 }, { m: 1, c: 3 }).kind).toBe('parallel');
    expect(meet({ m: 1, c: 2 }, { m: 1, c: 2 }).kind).toBe('same');
  });
});

describe('quadratics', () => {
  it('completes the square and back', () => {
    for (let i = 0; i < 50; i++) {
      const q = { a: nonzero(4), b: between(-6, 6), c: between(-6, 6) };
      const { h, k } = completeSquare(q);
      const back = fromVertex(q.a, h, k);
      expect(back.b).toBeCloseTo(q.b, 9);
      expect(back.c).toBeCloseTo(q.c, 9);
    }
  });

  it('finds roots from the vertex form too', () => {
    expect(solveQuadratic({ a: 1, b: 10, c: -39 })).toEqual({ kind: 'two', roots: [-13, 3] });
    expect(solveQuadratic({ a: 1, b: -4, c: 4 })).toEqual({ kind: 'one', roots: [2] });
    expect(solveQuadratic({ a: 1, b: 2, c: 5 })).toMatchObject({ kind: 'none', re: -1, im: 2 });
    expect(solveQuadratic({ a: 0, b: 2, c: 6 })).toEqual({ kind: 'line', roots: [-3] });
    expect(solveQuadratic({ a: 0, b: 0, c: 6 })).toEqual({ kind: 'line', roots: [] });
    expect(solveQuadratic({ a: 2, b: 0, c: 0 })).toEqual({ kind: 'one', roots: [0] });
    expect(solveQuadratic({ a: -1, b: 3, c: 0 })).toEqual({ kind: 'two', roots: [0, 3] });
    expect(discriminant({ a: 1, b: 10, c: -39 })).toBe(256);
  });

  it('keeps the small root accurate when b is huge', () => {
    const r = solveQuadratic({ a: 1, b: -1e8, c: 1 });
    expect(r.roots[0]! * 1e8).toBeCloseTo(1, 12);
  });

  it('throws a ball: 45° goes farthest from level ground, and energy fixes the top', () => {
    const range = (angle: number) => throwBall(0, 20, angle, 9.8).range;
    for (const a of [30, 40, 50, 60]) expect(range(45)).toBeGreaterThan(range(a));
    expect(range(45)).toBeCloseTo(400 / 9.8, 9);
    expect(range(30)).toBeCloseTo(range(60), 9);
    const t = throwBall(2, 15, 50, 9.8);
    expect(t.topHeight).toBeCloseTo(2 + t.vy ** 2 / (2 * 9.8), 9);
    expect(throwBall(0, 0, 45, 9.8).range).toBe(0);
    expect(throwBall(3, 10, -20, 9.8).topHeight).toBe(3);
  });
});

describe('polynomials', () => {
  it('finds the roots it was built from, with multiplicities', () => {
    expect(realRoots(fromRoots([-3, 1, 2]))).toHaveLength(3);
    const cases: [number[], [number, number][]][] = [
      [[1, 2, 3, 4, 5], [[1, 1], [2, 1], [3, 1], [4, 1], [5, 1]]],
      [[2, 2], [[2, 2]]],
      [[0, 0, 0], [[0, 3]]],
      [[-1, -1, 3], [[-1, 2], [3, 1]]],
      [[-2, -2, -2, 1, 1], [[-2, 3], [1, 2]]],
    ];
    for (const [roots, want] of cases) {
      for (const lead of [1, -0.5]) {
        const got = realRoots(fromRoots(roots, lead));
        expect(got.map((r) => r.multiplicity), String(roots)).toEqual(want.map((w) => w[1]));
        got.forEach((r, i) => expect(r.x).toBeCloseTo(want[i][0], 3));
      }
    }
  });

  it('finds no roots where there are none', () => {
    expect(realRoots([1, 0, 1])).toEqual([]);
    expect(realRoots([5])).toEqual([]);
    expect(realRoots([0])).toEqual([]);
    expect(realRoots([1, 0, 0, 0, 1])).toEqual([]);
    expect(realRoots([6, 3, 0])).toEqual([{ x: -2, multiplicity: 1 }]);
  });

  it('agrees with the quadratic formula', () => {
    for (let i = 0; i < 60; i++) {
      const q = { a: nonzero(3), b: between(-6, 6), c: between(-6, 6) };
      const want = solveQuadratic(q).roots;
      const got = realRoots([q.c, q.b, q.a]).map((r) => r.x);
      expect(got).toHaveLength(want.length);
      got.forEach((x, k) => expect(x).toBeCloseTo(want[k]!, 8));
    }
  });

  it('divides exactly: p = qd + r', () => {
    for (let i = 0; i < 40; i++) {
      const p = Array.from({ length: 6 }, () => between(-5, 5));
      const d = [between(-5, 5), between(-5, 5), nonzero(3)];
      const { quotient, remainder } = divide(p, d);
      expect(degree(remainder)).toBeLessThan(2);
      for (const x of [-2, 0.3, 1.7]) expect(evalPoly(quotient, x) * evalPoly(d, x) + evalPoly(remainder, x)).toBeCloseTo(evalPoly(p, x), 6);
    }
    expect(divide([1, 2], [0, 0, 1])).toEqual({ quotient: [0], remainder: [1, 2] });
    expect(() => divide([1], [0])).toThrow();
  });

  it('interpolates exactly, and recovers a polynomial from its own points', () => {
    const p = [3, -1, 0.5, 2];
    const points = [-2, 0, 1, 3].map((x) => [x, evalPoly(p, x)] as const);
    interpolate(points).forEach((c, k) => expect(c).toBeCloseTo(p[k], 10));
    for (let i = 0; i < 20; i++) {
      const pts = [0, 1, 2, 3, 4, 5].map((x) => [x + between(-0.3, 0.3), between(-5, 5)] as const);
      const [c, g] = [interpolate(pts), interpolant(pts)];
      for (const [x, y] of pts) {
        expect(evalPoly(c, x)).toBeCloseTo(y, 7);
        expect(g(x)).toBe(y);
      }
      expect(g(2.5)).toBeCloseTo(evalPoly(c, 2.5), 7);
    }
    expect(interpolate([])).toEqual([0]);
    expect(interpolate([[4, 2]])).toEqual([2]);
  });

  it('knows which way the arms go', () => {
    expect(endBehaviour([0, 0, 1])).toEqual({ left: 'up', right: 'up' });
    expect(endBehaviour([0, 0, 0, -2])).toEqual({ left: 'up', right: 'down' });
    expect(endBehaviour([7])).toEqual({ left: 'level', right: 'level' });
    for (let n = 1; n <= 6; n++) {
      const p = fromRoots(Array.from({ length: n }, () => between(-3, 3)), nonzero(2));
      expect(endBehaviour(p).left).toBe(evalPoly(p, -1e4) > 0 ? 'up' : 'down');
      expect(endBehaviour(p).right).toBe(evalPoly(p, 1e4) > 0 ? 'up' : 'down');
    }
    expect(derivative([5, 4, 3])).toEqual([4, 6]);
    expect(trim([1, 0, 0])).toEqual([1]);
    expect(multiply([1, 1], [-1, 1])).toEqual([-1, 0, 1]);
  });
});

describe('rational functions', () => {
  it('tells poles from holes', () => {
    const hole = analyseRational(fromZerosAndPoles([1, 2], [1, -3], 1));
    expect(hole.holes).toHaveLength(1);
    expect(hole.holes[0].x).toBeCloseTo(1, 9);
    expect(hole.holes[0].y).toBeCloseTo((1 - 2) / (1 + 3), 9);
    expect(hole.poles.map((p) => Math.round(p.x))).toEqual([-3]);
    expect(hole.zeros.map((z) => Math.round(z.x))).toEqual([2]);
    const weaker = analyseRational(fromZerosAndPoles([1], [1, 1], 1));
    expect(weaker.holes).toEqual([]);
    expect(weaker.poles[0].order).toBe(1);
  });

  it('gets the direction of every arm right', () => {
    for (let i = 0; i < 60; i++) {
      const poles = random() < 0.4 ? [1, 1, -2] : [1, -2];
      const r = fromZerosAndPoles([between(2, 4), between(-1, 0)], poles, nonzero(3));
      const g = rationalFn(r);
      for (const p of analyseRational(r).poles) {
        expect(Math.sign(g(p.x + 1e-3))).toBe(p.right);
        expect(Math.sign(g(p.x - 1e-3))).toBe(p.left);
      }
    }
  });

  it('approaches its quotient far away', () => {
    const r = { top: [1, 3, 2], bottom: [-4, 1] };
    const { quotient } = analyseRational(r);
    expect(quotient).toEqual([11, 2]);
    for (const x of [1e4, -1e4]) expect(rationalFn(r)(x) - evalPoly(quotient, x)).toBeCloseTo(0, 2);
    expect(rationalFn(r)(4)).toBeNaN();
    expect(analyseRational({ top: [0], bottom: [-1, 1] }).holes).toEqual([{ x: 1, y: 0 }]);
  });
});

describe('powers', () => {
  it('agrees with repeated roots and products', () => {
    for (let p = -6; p <= 6; p++) {
      for (let q = 1; q <= 6; q++) {
        const { f: g, facts } = fractionPower(p, q);
        for (const x of [0.5, 2, 7]) expect(g(x) ** q / x ** p).toBeCloseTo(1, 9);
        expect(Number.isNaN(g(-2))).toBe(!facts.negativeInputs);
        if (facts.symmetry === 'even') expect(g(-2)).toBe(g(2));
        if (facts.symmetry === 'odd') expect(g(-2)).toBe(-g(2));
        expect(Number.isNaN(g(0))).toBe(p < 0);
      }
    }
    expect(fractionPower(2, 6).facts).toMatchObject({ p: 1, q: 3 });
    expect(fractionPower(1, 3).f(-8)).toBeCloseTo(-2, 12);
    expect(fractionPower(-1, 1).f(1e-320)).toBeNaN();
    expect(gcd(12, -18)).toBe(6);
    expect(sampleCurve(fractionPower(1, 2).f, -2, 2, 4).segments).toHaveLength(1);
  });

  it('has equal ratios between rungs', () => {
    const rungs = ladder(8, 3);
    [1, 2, 4, 8].forEach((v, i) => expect(rungs[i]).toBeCloseTo(v, 12));
    expect(scaledUp(10)).toEqual({ length: 10, area: 100, volume: 1000, load: 10 });
  });
});
