import { describe, expect, it, vi } from 'vitest';
import {
  congruentConductor,
  congruentCurve,
  congruentLData,
  doubledPointX,
  isRightTriangle,
  isSquarefree,
  pointToTriangle,
  rootNumberOfCongruentCurve,
  scaleTriangle,
  searchTriangle,
  squarefreePart,
  triangleArea,
  triangleToPoint,
  tunnellCounts,
  tunnellVerdict,
} from '@/lib/bsd/congruent';
import { addPoints, doublePoint, negate, onCurve, rpoint, samePoint } from '@/lib/bsd/curve';
import { eq, formatQ, q } from '@/lib/bsd/rational';
import { functionalEquationResidual } from '@/lib/bsd/formula';
import { analyticRank, lValue } from '@/lib/langlands/lfunction';

vi.setConfig({ testTimeout: 30_000 });

const squarefreeUpTo = (m: number) => Array.from({ length: m }, (_, i) => i + 1).filter(isSquarefree);

describe('triangles and points', () => {
  it('sends the 3–4–5 triangle to (12, 36) on y² = x³ − 36x and back', () => {
    const P = triangleToPoint(q(3), q(4), q(5), 6);
    expect(samePoint(P, rpoint(12, 36))).toBe(true);
    expect(onCurve(congruentCurve(6), P)).toBe(true);
    const T = pointToTriangle(P, 6)!;
    expect([T.a, T.b, T.c].map((v) => formatQ(v))).toEqual(['3', '4', '5']);
    expect(T.signs).toEqual([1, 1, 1]);
  });

  it('doubles (12, 36) to (25/4, −35/8), whose x is c²/4', () => {
    const E = congruentCurve(6);
    const D = doublePoint(E, rpoint(12, 36));
    expect(samePoint(D, rpoint([25, 4], [-35, 8]))).toBe(true);
    expect(eq(D!.x, doubledPointX(q(5)))).toBe(true);
  });

  it('gives no triangle for the point at infinity and the points of order 2', () => {
    for (const n of [5, 6, 7]) {
      expect(pointToTriangle(null, n)).toBeNull();
      for (const x of [0, n, -n]) expect(pointToTriangle(rpoint(x, 0), n)).toBeNull();
    }
  });

  it('round-trips exactly, and every triangle found is right-angled with area n', () => {
    for (const n of [5, 6, 7, 13, 14, 15, 21, 22, 30, 31, 34, 41, 46]) {
      const E = congruentCurve(n);
      const found = searchTriangle(n)!;
      expect(found).not.toBeNull();
      expect(onCurve(E, found.point)).toBe(true);
      const T = found.triangle;
      expect(isRightTriangle(T)).toBe(true);
      expect(eq(triangleArea(T), q(n))).toBe(true);
      // triangle → point → triangle is the identity, and the point lands with x > n, y > 0.
      const P = triangleToPoint(T.a, T.b, T.c, n)!;
      expect(onCurve(E, P)).toBe(true);
      const back = pointToTriangle(P, n)!;
      expect(back.signs).toEqual([1, 1, 1]);
      expect(eq(back.a, T.a) && eq(back.b, T.b) && eq(back.c, T.c)).toBe(true);
      // and point → triangle → point for that point.
      expect(samePoint(triangleToPoint(back.a, back.b, back.c, n), P)).toBe(true);
      // Its double has x = c²/4.
      expect(eq(doublePoint(E, P)!.x, doubledPointX(T.c))).toBe(true);
      // Every multiple and torsion translate with y ≠ 0 gives another triangle of area n.
      for (const R of [doublePoint(E, P), addPoints(E, P, rpoint(n, 0)), addPoints(E, P, rpoint(0, 0)), negate(E, P)]) {
        const t = pointToTriangle(R, n)!;
        expect(isRightTriangle(t)).toBe(true);
        expect(eq(triangleArea(t), q(n))).toBe(true);
      }
    }
  });

  it('finds the classic triangles for 5 and 7', () => {
    const t5 = searchTriangle(5)!.triangle;
    expect([t5.a, t5.b, t5.c].map((v) => formatQ(v))).toEqual(['3/2', '20/3', '41/6']);
    const t7 = searchTriangle(7)!.triangle;
    expect([t7.a, t7.b, t7.c].map((v) => formatQ(v))).toEqual(['24/5', '35/12', '337/60']);
  });

  it('finds triangles for 5, 6, 7, 13, 14, 15, 21 at the default limit, and none for 1, 2, 3, 10', () => {
    for (const n of [5, 6, 7, 13, 14, 15, 21]) expect(searchTriangle(n)).not.toBeNull();
    for (const n of [1, 2, 3, 10]) expect(searchTriangle(n, 200)).toBeNull();
    expect(searchTriangle(0)).toBeNull();
    expect(searchTriangle(5, 0)).toBeNull();
  });

  it('needs a larger search for 23 and 37, and finds nothing small for 157', () => {
    expect(searchTriangle(23, 150)).toBeNull();
    expect(searchTriangle(37, 140)).toBeNull();
    expect(searchTriangle(37, 150)).not.toBeNull();
    const t23 = searchTriangle(23, 300)!;
    expect(formatQ(t23.triangle.c)).toBe('905141617/72306780');
    expect(searchTriangle(37, 300)).not.toBeNull();
    expect(searchTriangle(157, 400)).toBeNull();
  });

  it('scales triangles: congruence depends only on the squarefree part', () => {
    expect(squarefreePart(24)).toEqual({ core: 6, k: 2 });
    expect(squarefreePart(45)).toEqual({ core: 5, k: 3 });
    expect(squarefreePart(1)).toEqual({ core: 1, k: 1 });
    expect(squarefreePart(36)).toEqual({ core: 1, k: 6 });
    const T = scaleTriangle(searchTriangle(5)!.triangle, q(3));
    expect(isRightTriangle(T)).toBe(true);
    expect(eq(triangleArea(T), q(45))).toBe(true);
    expect(tunnellVerdict(45)).toBe('predicted');
    expect(tunnellVerdict(4)).toBe('not-congruent');
  });
});

describe('Tunnell’s criterion', () => {
  it('rejects 1, 2, 3, 10, 17 and allows 5, 6, 7, 13, 14, 15, 157', () => {
    for (const n of [1, 2, 3, 10, 17]) {
      const { A, B } = tunnellCounts(n)!;
      expect(A).not.toBe(2 * B);
    }
    for (const n of [5, 6, 7, 13, 14, 15, 157]) {
      const { A, B } = tunnellCounts(n)!;
      expect(A).toBe(2 * B);
    }
    expect(tunnellCounts(1)).toEqual({ A: 2, B: 2 });
    expect(tunnellCounts(12)).toBeNull();
  });

  it('agrees with every triangle found: a found triangle always has A = 2B', () => {
    for (const n of squarefreeUpTo(60)) {
      if (searchTriangle(n)) expect(tunnellVerdict(n)).toBe('predicted');
    }
  });
});

describe('the L-function of E_n', () => {
  it('has the conductor and root number stated, found from point counts alone', () => {
    for (const n of squarefreeUpTo(30)) {
      const data = congruentLData(n);
      const w = rootNumberOfCongruentCurve(n);
      expect(data.rootNumber).toBe(w);
      expect(congruentConductor(n)).toBe((n % 2 ? 32 : 16) * n * n);
      expect(functionalEquationResidual(data.coefficients, data.conductor, w)).toBeLessThan(1e-10);
      expect(functionalEquationResidual(data.coefficients, 2 * data.conductor, w)).toBeGreaterThan(1e-3);
      expect(functionalEquationResidual(data.coefficients, data.conductor, w === 1 ? -1 : 1)).toBeGreaterThan(1e-3);
    }
  });

  it('vanishes at s = 1 exactly when A = 2B, for squarefree n ≤ 40', () => {
    for (const n of squarefreeUpTo(40)) {
      const L1 = lValue(congruentLData(n), 1);
      const { A, B } = tunnellCounts(n)!;
      expect(Number.isFinite(L1)).toBe(true);
      expect(Math.abs(L1) < 1e-8).toBe(A === 2 * B);
      if (A !== 2 * B) expect(Math.abs(L1)).toBeGreaterThan(0.1);
    }
  });

  it('matches known values: L(E_1, 1) and the rank-2 curve E_34', () => {
    // L(E_1, 1) = Γ(1/4)²/(8√(2π)) ≈ 0.6555143886 for y² = x³ − x.
    expect(lValue(congruentLData(1), 1)).toBeCloseTo(13.145047206 / (8 * Math.sqrt(2 * Math.PI)), 8);
    expect(analyticRank(congruentLData(5))).toBe(1);
    expect(analyticRank(congruentLData(34))).toBe(2);
  });
});
