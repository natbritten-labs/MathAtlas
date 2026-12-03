import { describe, expect, it } from 'vitest';
import { add, eq, isZero, mul, q, sub, toNumber } from '@/lib/bsd/rational';
import { addPoints, combination, multiply, negate, onCurve, rpoint, samePoint, toFloat, type RPoint } from '@/lib/bsd/curve';
import { canonicalHeight } from '@/lib/bsd/heights';
import { getEntry } from '@/lib/bsd/catalogue';
import {
  associativityCheck,
  chordThird,
  chordThirdFloat,
  cubicThroughLine,
  evaluateCubic,
  orbit,
  randomTriple,
  seededRandom,
  sizeOf,
  smallPoints,
} from '@/lib/bsd/group-law';

const E37 = getEntry('37a1').curve;
const E389 = getEntry('389a1').curve;
const E65 = getEntry('65a1').curve;
const G37 = getEntry('37a1').generators;
const G389 = getEntry('389a1').generators;

/** Points nP + mQ for small n, m, a mix of chords and tangents. */
function samplePoints(): { E: typeof E37; points: RPoint[] }[] {
  const p37 = [-5, -3, -2, -1, 1, 2, 3, 4, 6].map((n) => multiply(E37, n, G37[0]));
  const p389: RPoint[] = [];
  for (const [a, b] of [[1, 0], [0, 1], [1, 1], [-1, 2], [2, -1], [1, -1], [-2, -1]]) p389.push(combination(E389, [a, b], G389));
  return [
    { E: E37, points: p37 },
    { E: E389, points: p389 },
  ];
}

describe('chordThird', () => {
  it('reflects to addPoints, and the three roots sum to λ² + a₁λ − a₂, for 50 pairs', () => {
    let pairs = 0;
    for (const { E, points } of samplePoints()) {
      for (let i = 0; i < points.length && pairs < 50; i++) {
        for (let j = i; j < points.length && pairs < 50; j++) {
          const P = points[i];
          const Q2 = points[j];
          if (P === null || Q2 === null || samePoint(Q2, negate(E, P))) continue;
          const step = chordThird(E, P, Q2);
          expect(step.kind).toBe(i === j ? 'tangent' : 'chord');
          expect(samePoint(step.sum, addPoints(E, P, Q2))).toBe(true);
          expect(samePoint(step.sum, negate(E, step.third))).toBe(true);
          expect(onCurve(E, step.third)).toBe(true);
          const lambda = step.slope!;
          const nu = step.intercept!;
          const R = step.third!;
          // Every point lies on the line y = λx + ν.
          for (const T of [P, Q2, R]) expect(eq(T!.y, add(mul(lambda, T!.x), nu))).toBe(true);
          // The cubic vanishes at all three x and its roots sum to λ² + a₁λ − a₂.
          const c = cubicThroughLine(E, lambda, nu);
          for (const T of [P, Q2, R]) expect(isZero(evaluateCubic(c, T!.x))).toBe(true);
          const sum = add(add(P.x, Q2.x), R.x);
          const expected = sub(add(mul(lambda, lambda), mul(q(E.a1), lambda)), q(E.a2));
          expect(eq(sum, expected)).toBe(true);
          expect(eq(sum, mul(q(-1), c[0]))).toBe(true);
          // The product of the roots is −c₀.
          expect(eq(mul(mul(P.x, Q2.x), R.x), mul(q(-1), c[2]))).toBe(true);
          pairs++;
        }
      }
    }
    expect(pairs).toBe(50);
  });

  it('works on a curve with a₁ ≠ 0 (65a1)', () => {
    const P = rpoint(1, 0);
    const pts = [1, 2, 3, -2].map((n) => multiply(E65, n, P));
    for (const A of pts) for (const B of pts) {
      if (samePoint(B, negate(E65, A))) continue;
      const step = chordThird(E65, A, B);
      expect(samePoint(step.sum, addPoints(E65, A, B))).toBe(true);
      const c = cubicThroughLine(E65, step.slope!, step.intercept!);
      expect(isZero(evaluateCubic(c, step.third!.x))).toBe(true);
    }
  });

  it('handles the vertical line, the point at infinity and a point of order 2', () => {
    const P = G37[0];
    const v = chordThird(E37, P, negate(E37, P));
    expect(v.kind).toBe('vertical');
    expect(v.sum).toBeNull();
    expect(v.third).toBeNull();
    expect(v.slope).toBeNull();
    expect(eq(v.verticalX!, P!.x)).toBe(true);

    const o = chordThird(E37, P, null);
    expect(o.kind).toBe('through-infinity');
    expect(samePoint(o.sum, P)).toBe(true);
    expect(samePoint(o.third, negate(E37, P))).toBe(true);
    expect(chordThird(E37, null, null).sum).toBeNull();

    // (0, 0) on 65a1 has order 2: its tangent is vertical and doubling it gives O.
    const T = rpoint(0, 0);
    expect(samePoint(negate(E65, T), T)).toBe(true);
    const t = chordThird(E65, T, T);
    expect(t.kind).toBe('vertical-tangent');
    expect(t.sum).toBeNull();
    expect(addPoints(E65, T, T)).toBeNull();
  });
});

describe('chordThirdFloat', () => {
  it('matches the exact construction', () => {
    for (const { E, points } of samplePoints()) {
      for (const A of points.slice(0, 4)) for (const B of points.slice(0, 4)) {
        if (samePoint(B, negate(E, A))) continue;
        const exact = chordThird(E, A, B);
        const float = chordThirdFloat(E, toFloat(A), toFloat(B));
        expect(float.kind).toBe(exact.kind);
        const s = toFloat(exact.sum)!;
        expect(float.sum!.x).toBeCloseTo(s.x, 6);
        expect(float.sum!.y).toBeCloseTo(s.y, 6);
        expect(float.slope!).toBeCloseTo(toNumber(exact.slope!), 6);
      }
    }
  });
  it('returns vertical lines and O, never NaN', () => {
    const P = toFloat(G37[0]);
    expect(chordThirdFloat(E37, P, toFloat(negate(E37, G37[0]))).sum).toBeNull();
    expect(chordThirdFloat(E37, null, P).sum).toEqual(P);
    expect(chordThirdFloat(E65, { x: 0, y: 0 }, { x: 0, y: 0 }).kind).toBe('vertical-tangent');
    const r = chordThirdFloat(E37, { x: 1e-12, y: 0 }, { x: 0, y: 0 });
    expect(r.kind).toBe('tangent');
    expect(Number.isFinite(r.sum!.x)).toBe(true);
  });
});

describe('orbit', () => {
  const steps = orbit(E37, G37[0], 30);
  it('stays on the curve and agrees with multiply', () => {
    expect(steps).toHaveLength(30);
    for (const s of steps) {
      expect(onCurve(E37, s.point)).toBe(true);
      expect(s.point).not.toBeNull();
    }
    expect(samePoint(steps[11].point, multiply(E37, 12, G37[0]))).toBe(true);
    expect(sizeOf(steps[29].point).digits).toBe(steps[29].digits);
  });
  it('has digits growing like ĥ(P)/ln 10 · n²', () => {
    const c = canonicalHeight(E37, G37[0]) / Math.LN10;
    expect(c).toBeCloseTo(0.0222, 3);
    // Digits never shrink by much, and over n² they settle near c.
    expect(steps[29].digits).toBeGreaterThan(steps[9].digits);
    const ratio = steps[29].digits / (30 * 30);
    expect(Math.abs(ratio - c) / c).toBeLessThan(0.15);
    // log(digits)/log n heads towards 2 (slowly, because of the constant c).
    const e40 = orbit(E37, G37[0], 40)[39].growthExponent!;
    expect(e40).toBeGreaterThan(0.9);
    expect(e40).toBeLessThan(2);
  });
  it('reaches O for a point of finite order', () => {
    const t = orbit(E65, rpoint(0, 0), 3);
    expect(t[1].point).toBeNull();
    expect(t[1].digits).toBe(0);
    expect(t[1].growthExponent).toBeNull();
    expect(samePoint(t[2].point, rpoint(0, 0))).toBe(true);
  });
});

describe('the group axioms', () => {
  it('associativity holds exactly for 30 triples on 37a1 and 389a1', () => {
    const random = seededRandom(2026);
    let checked = 0;
    for (const [E, G] of [[E37, G37], [E389, G389]] as const) {
      for (let k = 0; k < 15; k++) {
        const { points, coefficients } = randomTriple(E, G, random, 3);
        expect(coefficients).toHaveLength(3);
        for (const c of coefficients) for (const v of c) expect(Math.abs(v)).toBeLessThanOrEqual(3);
        const [P, Q2, R] = points;
        const check = associativityCheck(E, P, Q2, R);
        expect(check.equal).toBe(true);
        expect(onCurve(E, check.left)).toBe(true);
        // The answer is the combination with the summed coefficients.
        const total = G.map((_, i) => coefficients[0][i] + coefficients[1][i] + coefficients[2][i]);
        expect(samePoint(check.left, combination(E, total, G))).toBe(true);
        checked++;
      }
    }
    expect(checked).toBe(30);
  });
  it('the seeded generator repeats', () => {
    const a = seededRandom(7);
    const b = seededRandom(7);
    for (let i = 0; i < 5; i++) expect(a()).toBe(b());
  });
  it('identity and inverses', () => {
    const P = multiply(E389, 3, G389[1]);
    expect(addPoints(E389, P, negate(E389, P))).toBeNull();
    expect(samePoint(addPoints(E389, P, null), P)).toBe(true);
    expect(associativityCheck(E389, P, null, negate(E389, P)).left).toBeNull();
  });
});

describe('smallPoints', () => {
  it('finds the small points of 37a1, all on the curve', () => {
    const pts = smallPoints(E37, 30, 4);
    for (const P of pts) expect(onCurve(E37, P)).toBe(true);
    const has = (x: [number, number], y: [number, number]) => pts.some((P) => samePoint(P, rpoint(x, y)));
    expect(has([0, 1], [0, 1])).toBe(true);
    expect(has([1, 4], [-5, 8])).toBe(true);
    expect(has([6, 1], [14, 1])).toBe(true);
    expect(has([2, 1], [-3, 1])).toBe(true);
    // Every point found is a multiple of the generator (rank 1, trivial torsion): ±nP with n ≤ 8.
    const multiples = [1, 2, 3, 4, 5, 6, 7, 8].flatMap((n) => [multiply(E37, n, G37[0]), multiply(E37, -n, G37[0])]);
    for (const P of pts) expect(multiples.some((M) => samePoint(M, P))).toBe(true);
  });
  it('finds the point of order 2 on 65a1 once, and nothing on a curve with no small points', () => {
    const pts = smallPoints(E65, 10, 2);
    expect(pts.filter((P) => samePoint(P, rpoint(0, 0)))).toHaveLength(1);
    // 571a1 has rank 0 and no torsion: no rational points other than O.
    expect(smallPoints(getEntry('571a1').curve, 40, 3)).toHaveLength(0);
  });
});
