import { describe, expect, it } from 'vitest';
import {
  type Pt,
  clipLine,
  coefficientCount,
  countJoints,
  curveThrough,
  distinctLines,
  evalExact,
  evaluator,
  formatIntPoly,
  gridLines,
  guaranteedDegree,
  integerNullVector,
  latticeLines,
  pointsOnLine,
  polyDegree,
  realZeros,
  reguliLines,
  restrictToLine,
  spans3,
  zeroSet,
} from '@/lib/kakeya/polynomial';
import { CapLocalSearch, ExactCapSearch, KNOWN_MAX_CAPS, ellenbergGijswijtBound, isCap, third } from '@/lib/kakeya/caps';

describe('exact null vectors', () => {
  it('finds an integer kernel vector', () => {
    const v = integerNullVector(
      [
        [BigInt(1), BigInt(2), BigInt(3)],
        [BigInt(4), BigInt(5), BigInt(6)],
      ],
      3
    );
    expect(v).toEqual([BigInt(1), BigInt(-2), BigInt(1)]);
    expect(integerNullVector([[BigInt(1), BigInt(0)], [BigInt(0), BigInt(1)]], 2)).toBeNull();
  });
});

describe('curves through points', () => {
  it('counts coefficients', () => {
    expect([0, 1, 2, 3, 4].map(coefficientCount)).toEqual([1, 3, 6, 10, 15]);
    expect(guaranteedDegree(0)).toBe(0);
    expect(guaranteedDegree(2)).toBe(1);
    expect(guaranteedDegree(5)).toBe(2);
    expect(guaranteedDegree(9)).toBe(3);
  });

  it('vanishes exactly on the points, at no more than the guaranteed degree', () => {
    let s = 11;
    const r = () => ((s = (s * 48271) % 2147483647), s / 2147483647);
    for (let trial = 0; trial < 30; trial++) {
      const k = Math.floor(r() * 16);
      const pts: Pt[] = Array.from({ length: k }, () => [Math.floor(r() * 11) - 5, Math.floor(r() * 11) - 5]);
      const P = curveThrough(pts)!;
      expect(P).not.toBeNull();
      expect(P.terms.length).toBeGreaterThan(0);
      for (const [x, y] of pts) expect(evalExact(P, x, y)).toBe(BigInt(0));
      expect(P.degree).toBeLessThanOrEqual(guaranteedDegree(new Set(pts.map(String)).size));
    }
  });

  it('collinear points give a line, and five general points a conic', () => {
    const line = curveThrough([
      [0, 0],
      [1, 2],
      [2, 4],
      [-3, -6],
    ])!;
    expect(line.degree).toBe(1);
    expect(formatIntPoly(line)).toBe('2x − y');
    const circle = curveThrough([
      [5, 0],
      [-5, 0],
      [0, 5],
      [3, 4],
      [-4, 3],
    ])!;
    expect(circle.degree).toBe(2);
    // x² + y² − 25, up to sign.
    expect(evalExact(circle, 4, -3)).toBe(BigInt(0));
    expect(evalExact(circle, 0, 0)).not.toBe(BigInt(0));
  });

  it('empty input gives the constant 1', () => {
    expect(formatIntPoly(curveThrough([]))).toBe('1');
  });

  it('traces the unit circle', () => {
    const segs = zeroSet((x, y) => x * x + y * y - 1, [-2, 2], [-2, 2], 80);
    expect(segs.length).toBeGreaterThan(50);
    for (const [a] of segs) expect(Math.abs(Math.hypot(a[0], a[1]) - 1)).toBeLessThan(0.05);
    expect(zeroSet(() => 1, [0, 1], [0, 1])).toEqual([]);
  });
});

describe('the vanishing lemma', () => {
  it('restriction to a line has degree at most d, and vanishes when the line has more than d of the points', () => {
    const pts: Pt[] = [
      [-4, -4],
      [-2, -2],
      [0, 0],
      [2, 2],
      [1, -3],
      [-3, 2],
    ];
    const P = curveThrough(pts)!;
    expect(P.degree).toBe(2);
    // Four points on y = x and degree 2: the curve must contain the line.
    const r = restrictToLine(P, [0, 0], [1, 1]);
    expect(polyDegree(r)).toBe(-1);
    // Another line meets the conic in at most 2 points.
    const r2 = restrictToLine(P, [0, -5], [1, -4]);
    expect(polyDegree(r2)).toBeLessThanOrEqual(2);
    expect(realZeros(r2, -20, 20).length).toBeLessThanOrEqual(2);
  });

  it('finds the zeros of (t − 1)(t + 2)', () => {
    const z = realZeros([BigInt(-2), BigInt(1), BigInt(1)], -5, 5);
    expect(z.length).toBe(2);
    expect(z[0]).toBeCloseTo(-2, 6);
    expect(z[1]).toBeCloseTo(1, 6);
    // A double zero is found only when supplied as a candidate.
    expect(realZeros([BigInt(1), BigInt(-2), BigInt(1)], -5, 5, [1]).length).toBe(1);
  });

  it('selects points on a line exactly', () => {
    expect(
      pointsOnLine(
        [
          [0, 0],
          [1, 1],
          [2, 3],
        ],
        [0, 0],
        [3, 3]
      ).length
    ).toBe(2);
  });

  it('evaluates in floating point consistently with the exact value', () => {
    const P = curveThrough([
      [1, 2],
      [3, -1],
      [0, 4],
    ])!;
    const f = evaluator(P);
    expect(Math.abs(f(1, 2))).toBeLessThan(1e-12);
  });
});

describe('joints', () => {
  for (const k of [1, 2, 3, 4, 5]) {
    it(`the ${k}×${k}×${k} grid has 3k² lines and k³ joints`, () => {
      const r = countJoints(gridLines(k));
      expect(r.lines).toBe(3 * k * k);
      expect(r.joints).toBe(k ** 3);
      expect(r.joints).toBeLessThanOrEqual(r.lines ** 1.5);
    });
  }

  it('the saddle’s two rulings meet everywhere but form no joints, until verticals are added', () => {
    const m = 3;
    const flat = countJoints(reguliLines(m));
    expect(flat.joints).toBe(0);
    expect(flat.intersections).toBe((2 * m + 1) ** 2);
    const withVerticals = countJoints(reguliLines(m, true));
    expect(withVerticals.joints).toBe((2 * m + 1) ** 2);
  });

  it('lines in one plane have no joints', () => {
    const lines = [
      { p: [0, 0, 0] as const, u: [1, 0, 0] as const },
      { p: [0, 0, 0] as const, u: [0, 1, 0] as const },
      { p: [0, 0, 0] as const, u: [1, 1, 0] as const },
    ];
    expect(countJoints(lines).joints).toBe(0);
    expect(spans3([[1, 0, 0], [0, 1, 0], [1, 1, 0]])).toBe(false);
    expect(spans3([[1, 0, 0], [0, 1, 0], [0, 0, 1]])).toBe(true);
  });

  it('removes repeated lines and builds lattice families', () => {
    expect(distinctLines([{ p: [0, 0, 0], u: [1, 1, 1] }, { p: [2, 2, 2], u: [-3, -3, -3] }]).length).toBe(1);
    const lat = latticeLines(40, 3, 5);
    expect(lat.length).toBe(40);
    expect(distinctLines(lat).length).toBe(40);
    const r = countJoints(lat);
    expect(r.joints).toBeLessThanOrEqual(r.intersections);
  });

  it('clips lines to a box', () => {
    const seg = clipLine({ p: [0, 0, 0], u: [1, 1, 0] }, [-1, -1, -1], [2, 3, 1])!;
    expect(seg[0]).toEqual([-1, -1, 0]);
    expect(seg[1]).toEqual([2, 2, 0]);
    expect(clipLine({ p: [0, 0, 5], u: [1, 0, 0] }, [-1, -1, -1], [1, 1, 1])).toBeNull();
  });
});

describe('cap sets', () => {
  it('third points close lines', () => {
    expect(third(0, 1, 1)).toBe(2);
    for (let x = 0; x < 27; x++) for (let y = 0; y < 27; y++) expect(third(x, third(x, y, 3), 3)).toBe(y);
  });

  for (const n of [1, 2, 3]) {
    it(`recomputes the largest cap for n = ${n}`, () => {
      const s = new ExactCapSearch(n).run();
      expect(s.best.length).toBe(KNOWN_MAX_CAPS[n]);
      expect(isCap(s.best, n)).toBe(true);
    });
  }

  it('heuristic caps are genuine caps no larger than the known maxima', () => {
    for (const n of [4, 5]) {
      const s = new CapLocalSearch(n, 3);
      s.step(150);
      expect(isCap(s.best, n)).toBe(true);
      expect(s.best.length).toBeLessThanOrEqual(KNOWN_MAX_CAPS[n]);
      expect(s.best.length).toBeGreaterThan(n === 4 ? 12 : 25);
    }
  });

  it('the Ellenberg–Gijswijt bound sits above the known maxima and grows like 2.756ⁿ', () => {
    for (let n = 1; n <= 6; n++) expect(ellenbergGijswijtBound(n)).toBeGreaterThanOrEqual(KNOWN_MAX_CAPS[n]);
    expect(ellenbergGijswijtBound(3)).toBe(30);
    const ratio = (ellenbergGijswijtBound(300) / ellenbergGijswijtBound(297)) ** (1 / 3);
    expect(ratio).toBeGreaterThan(2.7);
    expect(ratio).toBeLessThan(2.8);
  });

  it('rejects non-caps', () => {
    expect(isCap([0, 1, 2], 1)).toBe(false);
    expect(isCap([0, 0], 1)).toBe(false);
  });
});
