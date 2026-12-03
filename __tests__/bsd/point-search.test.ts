import { describe, expect, it } from 'vitest';
import { boxSize, CONGRUENT_5, expressInBasis, independenceCheck, INDEPENDENCE_THRESHOLD, searchPoints, searchPointsInRange } from '@/lib/bsd/point-search';
import { getEntry } from '@/lib/bsd/catalogue';
import { addPoints, combination, curve, multiply, negate, onCurve, rpoint, samePoint, type RPoint } from '@/lib/bsd/curve';
import { torsionPoints } from '@/lib/bsd/torsion';
import { q } from '@/lib/bsd/rational';

const key = (P: RPoint) => (P === null ? 'O' : `${P.x.num}/${P.x.den},${P.y.num}/${P.y.den}`);

/** The slow way: every (u, v) in the box, every candidate y tested by plugging in. */
function bruteForce(E: ReturnType<typeof curve>, bound: number): Set<string> {
  const found = new Set<string>(['O']);
  const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
  for (let v = 1; v * v <= bound; v++) {
    for (let u = -bound; u <= bound; u++) {
      if (gcd(u, v) !== 1) continue;
      const x = q(u, v * v);
      // y = w/v³ with w a whole number: round the real roots of the quadratic in y and test nearby w exactly.
      const xf = u / (v * v);
      const bq = E.a1 * xf + E.a3;
      const disc = bq * bq + 4 * (xf ** 3 + E.a2 * xf * xf + E.a4 * xf + E.a6);
      if (disc < -1e-6) continue;
      for (const yf of [(-bq - Math.sqrt(Math.max(0, disc))) / 2, (-bq + Math.sqrt(Math.max(0, disc))) / 2]) {
        const w0 = Math.round(yf * v ** 3);
        for (let w = w0 - 2; w <= w0 + 2; w++) {
          const P = { x, y: q(w, v ** 3) };
          if (onCurve(E, P)) found.add(key(P));
        }
      }
    }
  }
  return found;
}

describe('searchPoints', () => {
  it('finds exactly the points of the stated box on 37a, all on the curve', () => {
    const E = getEntry('37a1').curve;
    const hits = searchPoints(E, 200);
    for (const h of hits) expect(onCurve(E, h.point)).toBe(true);
    const fast = new Set(hits.map((h) => key(h.point)));
    expect(fast.size).toBe(hits.length); // no duplicates
    expect(fast).toEqual(bruteForce(E, 200));
    // Every point found has H = max(|u|, v²) ≤ 200, and the list is sorted by H.
    for (let i = 1; i < hits.length; i++) expect(hits[i].H).toBeGreaterThanOrEqual(hits[i - 1].H);
    expect(hits.every((h) => h.H <= 200)).toBe(true);
  });

  it('handles a₁ ≠ 0 (234446a1) against brute force', () => {
    const E = getEntry('234446a1').curve;
    const hits = searchPoints(E, 60);
    expect(new Set(hits.map((h) => key(h.point)))).toEqual(bruteForce(E, 60));
    for (const G of getEntry('234446a1').generators) expect(hits.some((h) => samePoint(h.point, G))).toBe(true);
  });

  it('finds the multiples of the generator of 37a that lie in the box', () => {
    const e = getEntry('37a1');
    const hits = searchPoints(e.curve, 2000);
    const keys = new Set(hits.map((h) => key(h.point)));
    // nP for |n| ≤ 12 has small enough height; check a few known ones.
    expect(keys.has(key(rpoint([1, 4], [-5, 8])))).toBe(true); // 5P
    expect(keys.has(key(rpoint(6, 14)))).toBe(true); // 6P
    for (let n = -8; n <= 8; n++) {
      const P = multiply(e.curve, n, e.generators[0]);
      const inBox = P === null || (Number(P.x.den) <= 2000 && Math.abs(Number(P.x.num)) <= 2000);
      expect(keys.has(key(P))).toBe(inBox);
    }
  });

  it('splits into ranges that add up to the whole search', () => {
    const E = getEntry('389a1').curve;
    const whole = searchPoints(E, 500).slice(1).map((h) => key(h.point));
    const parts = [...searchPointsInRange(E, 0, 7), ...searchPointsInRange(E, 7, 120), ...searchPointsInRange(E, 120, 500)];
    expect(parts.map((h) => key(h.point))).toEqual(whole);
    expect(searchPointsInRange(E, 500, 500)).toEqual([]);
  });

  it('is fast for bound 2,000', () => {
    const t = Date.now();
    for (const label of ['37a1', '389a1', '5077a1']) searchPoints(getEntry(label).curve, 2000);
    expect(Date.now() - t).toBeLessThan(1000);
    expect(boxSize(10)).toBe(45);
  });

  it('11a1: only the five torsion points, up to bound 1,000', () => {
    const E = getEntry('11a1').curve;
    const hits = searchPoints(E, 1000);
    expect(hits).toHaveLength(5);
    const torsion = torsionPoints(E).map((t) => key(t.point));
    expect(new Set(hits.map((h) => key(h.point)))).toEqual(new Set(torsion));
  });

  it('finds the congruent-number points of y² = x³ − 25x, including (1681/144, 62279/1728)', () => {
    const hits = searchPoints(CONGRUENT_5, 2000);
    const keys = new Set(hits.map((h) => key(h.point)));
    for (const P of [rpoint(-4, 6), rpoint(0, 0), rpoint(5, 0), rpoint(-5, 0), rpoint([25, 4], [75, 8]), rpoint(45, 300), rpoint([1681, 144], [62279, 1728])]) {
      expect(keys.has(key(P))).toBe(true);
    }
    expect(hits.every((h) => onCurve(CONGRUENT_5, h.point))).toBe(true);
  });
});

describe('expressInBasis', () => {
  for (const label of ['389a1', '5077a1']) {
    it(`writes every point found on ${label} (bound 500) in the catalogue generators, exactly`, () => {
      const e = getEntry(label);
      const torsion = torsionPoints(e.curve).map((t) => t.point);
      const hits = searchPoints(e.curve, 500);
      expect(hits.length).toBeGreaterThan(20);
      for (const h of hits) {
        const ex = expressInBasis(e.curve, h.point, e.generators, torsion, 40);
        expect(ex).not.toBeNull();
        const back = addPoints(e.curve, combination(e.curve, ex!.coefficients, e.generators), ex!.torsion);
        expect(samePoint(back, h.point)).toBe(true);
        // The height system lands on whole numbers.
        ex!.real.forEach((x, i) => expect(Math.abs(x - ex!.coefficients[i])).toBeLessThan(1e-6));
      }
    });
  }

  it('recovers chosen coefficients, with torsion (65a1 has a point of order 2)', () => {
    const e = getEntry('65a1');
    const torsion = torsionPoints(e.curve).map((t) => t.point);
    expect(torsion.length).toBe(2);
    for (const n of [-7, -1, 0, 3, 9]) {
      for (const T of torsion) {
        const P = addPoints(e.curve, multiply(e.curve, n, e.generators[0]), T);
        const ex = expressInBasis(e.curve, P, e.generators, torsion, 40)!;
        expect(ex.coefficients).toEqual([n]);
        expect(samePoint(ex.torsion, T)).toBe(true);
      }
    }
  });

  it('returns null for a point outside the span, past maxCoeff, or for rank 0 non-torsion', () => {
    const e = getEntry('389a1');
    // Using only the first generator, (0, 0) cannot be written.
    expect(expressInBasis(e.curve, e.generators[1], [e.generators[0]], [null], 40)).toBeNull();
    const far = combination(e.curve, [12, -3], e.generators);
    expect(expressInBasis(e.curve, far, e.generators, [null], 10)).toBeNull();
    expect(expressInBasis(e.curve, far, e.generators, [null], 12)!.coefficients).toEqual([12, -3]);
    const E11 = getEntry('11a1').curve;
    const t11 = torsionPoints(E11).map((t) => t.point);
    expect(expressInBasis(E11, rpoint(5, 5), [], t11, 40)!.coefficients).toEqual([]);
    expect(expressInBasis(E11, null, [], t11, 40)).not.toBeNull();
  });
});

describe('independenceCheck', () => {
  const e = getEntry('389a1');
  it('the generators of 389a give the LMFDB regulator', () => {
    const r = independenceCheck(e.curve, e.generators);
    expect(Math.abs(r.determinant - e.ref!.regulator!)).toBeLessThan(1e-10);
    expect(r.independent).toBe(true);
  });
  it('three points on a rank-2 curve are dependent', () => {
    const [G1, G2] = e.generators;
    const triples: RPoint[][] = [
      [G1, G2, addPoints(e.curve, G1, G2)],
      [G1, G2, combination(e.curve, [3, -2], e.generators)],
      searchPoints(e.curve, 300).slice(1, 4).map((h) => h.point),
      searchPoints(e.curve, 300).slice(5, 8).map((h) => h.point),
    ];
    for (const t of triples) {
      const r = independenceCheck(e.curve, t);
      expect(Math.abs(r.determinant)).toBeLessThan(1e-8);
      expect(r.independent).toBe(false);
    }
  });
  it('P and −P are dependent, a torsion point is dependent, and the empty list is independent', () => {
    const P = e.generators[0];
    expect(independenceCheck(e.curve, [P, negate(e.curve, P)]).independent).toBe(false);
    const e65 = getEntry('65a1');
    expect(independenceCheck(e65.curve, [rpoint(0, 0)]).independent).toBe(false);
    expect(independenceCheck(e.curve, [])).toMatchObject({ determinant: 1, independent: true });
  });
  it('the three generators of 5077a are independent, with the LMFDB regulator', () => {
    const e5 = getEntry('5077a1');
    const r = independenceCheck(e5.curve, e5.generators);
    expect(Math.abs(r.determinant - e5.ref!.regulator!)).toBeLessThan(1e-10);
    expect(r.normalised).toBeGreaterThan(INDEPENDENCE_THRESHOLD);
  });
});
