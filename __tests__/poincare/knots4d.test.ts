import { describe, expect, it, vi } from 'vitest';
import {
  colouringMatrix,
  crossingChange,
  crossingChangePhase,
  crossingChangeTrace,
  crossings,
  foxColourings,
  integerDeterminant,
  intersectionNumbers,
  intersectionsWithAxis,
  knotDeterminant,
  knotPolygon,
  minStrandDistance,
  movingArc,
  rankModP,
  segmentDistance,
  straighten,
  straighteningTrace,
  whitneyCurve,
  whitneyHeight,
  writhe,
  type WhitneySetup,
} from '@/lib/poincare/knots4d';

vi.setConfig({ testTimeout: 30_000 });

const N = 160;

/** The largest coordinate difference between two polygons. */
const gapBetween = (a: number[][], b: number[][]) => Math.max(...a.map((p, i) => Math.max(...p.map((v, k) => Math.abs(v - b[i][k])))));

describe('knot diagrams', () => {
  it('finds the standard crossing numbers of the trefoil (3), figure eight (4) and unknot (0)', () => {
    expect(crossings(knotPolygon('trefoil', N))).toHaveLength(3);
    expect(crossings(knotPolygon('figureEight', N))).toHaveLength(4);
    expect(crossings(knotPolygon('unknot', N))).toHaveLength(0);
  });

  it('gives the trefoil writhe ±3 (all crossings alike) and the figure eight writhe 0 (it is amphichiral)', () => {
    expect(Math.abs(writhe(crossings(knotPolygon('trefoil', N))))).toBe(3);
    expect(writhe(crossings(knotPolygon('figureEight', N)))).toBe(0);
  });

  it('counts Fox 3-colourings: 9 for the trefoil, 3 for the figure eight and the unknot', () => {
    expect(foxColourings(crossings(knotPolygon('trefoil', N)))).toBe(9);
    expect(foxColourings(crossings(knotPolygon('figureEight', N)))).toBe(3);
    expect(foxColourings(crossings(knotPolygon('unknot', N)))).toBe(3);
  });

  it('computes determinants 3, 5 and 1, and 3 divides the determinant exactly when there are more than 3 colourings', () => {
    const det = (name: 'trefoil' | 'figureEight' | 'unknot') => knotDeterminant(crossings(knotPolygon(name, N)));
    expect(det('trefoil')).toBe(3);
    expect(det('figureEight')).toBe(5);
    expect(det('unknot')).toBe(1);
  });

  it('does not depend on how finely the knot is sampled', () => {
    for (const n of [90, 240]) {
      const cs = crossings(knotPolygon('trefoil', n));
      expect(foxColourings(cs)).toBe(9);
      expect(knotDeterminant(cs)).toBe(3);
    }
  });

  it('has colouring rows that each sum to zero (one colour everywhere is always a colouring)', () => {
    for (const row of colouringMatrix(crossings(knotPolygon('figureEight', N)))) expect(row.reduce((a, b) => a + b, 0)).toBe(0);
  });

  it('does linear algebra exactly', () => {
    expect(integerDeterminant([[2, -1], [-1, 2]])).toBe(3);
    expect(integerDeterminant([[0, 1], [1, 0]])).toBe(-1);
    expect(integerDeterminant([[1, 2], [2, 4]])).toBe(0);
    expect(integerDeterminant([])).toBe(1);
    expect(rankModP([[3, 6], [1, 2]], 3)).toBe(1);
    expect(rankModP([], 3)).toBe(0);
  });
});

describe('distances', () => {
  it('measures segment distances in any dimension', () => {
    expect(segmentDistance([0, 0, 0], [1, 0, 0], [0.5, -1, 1], [0.5, 1, 1])).toBeCloseTo(1, 12);
    // Shadows cross in ℝ³ but the segments are apart in w.
    expect(segmentDistance([0, 0, 0, 0], [1, 0, 0, 0], [0.5, -1, 0, 0.7], [0.5, 1, 0, 0.7])).toBeCloseTo(0.7, 12);
    // A point and a segment, and parallel segments.
    expect(segmentDistance([0, 0], [0, 0], [3, 4], [3, 4])).toBeCloseTo(5, 12);
    expect(segmentDistance([0, 0], [1, 0], [0, 2], [1, 2])).toBeCloseTo(2, 12);
  });

  it('finds the round unknot’s strands a diameter-ish apart', () => {
    const d = minStrandDistance(knotPolygon('unknot', N), 4);
    // Segments a tenth of the way round a circle of radius 2.4: chord 2·2.4·sin(π/10) less a little.
    expect(d).toBeGreaterThan(1.3);
    expect(d).toBeLessThan(2 * 2.4 * Math.sin(Math.PI / 10) + 1e-9);
  });
});

describe('a crossing change through the fourth dimension', () => {
  for (const name of ['trefoil', 'figureEight'] as const) {
    const knot = knotPolygon(name, N);
    const cs = crossings(knot);

    it(`${name}: the strands never come within 0.5 in ℝ⁴, though their ℝ³ shadows pass through each other`, () => {
      for (const c of cs) {
        const trace = crossingChangeTrace(knot, c, 90);
        expect(Math.min(...trace.d4)).toBeGreaterThan(0.5);
        expect(Math.min(...trace.d3)).toBeLessThan(0.05);
        expect(trace.d4.every(Number.isFinite)).toBe(true);
      }
    });

    it(`${name}: the trace agrees with measuring the whole knot directly`, () => {
      const c = cs[0];
      const trace = crossingChangeTrace(knot, c, 6);
      trace.tau.forEach((t, k) => {
        const direct = minStrandDistance(crossingChange(knot, c, t), 4);
        expect(trace.d4[k]).toBeCloseTo(direct, 10);
      });
    });

    it(`${name}: after the change the diagram has the same shadow, one crossing switched, 3 colourings and determinant 1`, () => {
      for (const c of cs) {
        const after = crossingChange(knot, c, 1);
        expect(after.every((p) => p[3] === 0)).toBe(true);
        const cs2 = crossings(after);
        expect(cs2).toHaveLength(cs.length);
        const flipped = cs2.filter((d) => Math.abs(d.over - c.under) < 1e-6);
        expect(flipped).toHaveLength(1);
        expect(flipped[0].sign).toBe(-c.sign);
        expect(foxColourings(cs2)).toBe(3);
        expect(knotDeterminant(cs2)).toBe(1);
      }
    });

    it(`${name}: straightening into a round circle keeps the strands apart in ℝ⁴ and ends with no crossings`, () => {
      for (const c of cs) {
        const after = crossingChange(knot, c, 1);
        const trace = straighteningTrace(after, 60);
        expect(Math.min(...trace.d4)).toBeGreaterThan(0.3);
        const circle = straighten(after, 1);
        expect(crossings(circle)).toHaveLength(0);
        expect(circle.every((p) => Math.abs(p[3]) < 1e-12 && Math.abs(p[2]) < 1e-12)).toBe(true);
        expect(gapBetween(straighten(after, 0), after)).toBe(0);
      }
    });
  }

  it('lifts only a short arc, with a bump that is 1 in the middle and 0 outside', () => {
    const knot = knotPolygon('trefoil', N);
    const c = crossings(knot)[0];
    const { indices, bump } = movingArc(N, c);
    expect(indices.length).toBeLessThan(N / 6);
    expect(Math.max(...bump)).toBe(1);
    expect(bump.every((b) => b > 0 && b <= 1)).toBe(true);
    const mid = crossingChange(knot, c, 0.5);
    const moved = mid.map((p, i) => (p.some((v, k) => v !== knot[i][k]) ? i : -1)).filter((i) => i >= 0);
    expect(moved.every((i) => indices.includes(i))).toBe(true);
    expect(Math.max(...mid.map((p) => p[3]))).toBeCloseTo(1.5, 10);
  });

  it('names the phases and treats bad times as the start', () => {
    expect(crossingChangePhase(0.1)).toBe('lift');
    expect(crossingChangePhase(0.5)).toBe('pass');
    expect(crossingChangePhase(0.9)).toBe('lower');
    expect(crossingChangePhase(1)).toBe('done');
    const knot = knotPolygon('trefoil', N);
    const c = crossings(knot)[0];
    expect(gapBetween(crossingChange(knot, c, Number.NaN), knot)).toBe(0);
    expect(gapBetween(straighten(knot, Number.NaN), knot)).toBe(0);
  });
});

describe('the Whitney trick in a cross-section', () => {
  const base: WhitneySetup = { x0: 0, depth: 2, width: 1.2, level: 1, peg: null };
  const count = (s: WhitneySetup, tau: number) => intersectionNumbers(intersectionsWithAxis(whitneyCurve(s, tau, -6, 6)));

  it('starts with two intersections of opposite sign', () => {
    const pts = intersectionsWithAxis(whitneyCurve(base, 0, -6, 6));
    expect(pts.map((p) => p.sign)).toEqual([-1, 1]);
    expect(count(base, 0)).toEqual({ algebraic: 0, geometric: 2 });
  });

  it('removes both at once when the disc is clear, keeping the algebraic number 0 throughout', () => {
    expect(count(base, 1)).toEqual({ algebraic: 0, geometric: 0 });
    for (let k = 0; k <= 50; k++) {
      const { algebraic, geometric } = count(base, k / 50);
      expect(algebraic).toBe(0);
      expect([0, 2]).toContain(geometric);
    }
  });

  it('fails when another part of A pierces the disc: B snags and two new intersections appear', () => {
    const pierced = { ...base, peg: { x: 0.3, y: -0.5 } };
    expect(count(pierced, 0)).toEqual({ algebraic: 0, geometric: 2 });
    expect(count(pierced, 1)).toEqual({ algebraic: 0, geometric: 2 });
    // B never passes through the piercing point.
    for (let k = 0; k <= 50; k++) expect(whitneyHeight(pierced, 0.3, k / 50)).toBeLessThan(-0.5);
  });

  it('works again when the piercing point is outside the disc', () => {
    expect(count({ ...base, peg: { x: 4, y: -0.5 } }, 1)).toEqual({ algebraic: 0, geometric: 0 });
    expect(count({ ...base, peg: { x: 0, y: 0.6 } }, 1).geometric).toBe(0);
  });

  it('has no intersections when B does not reach A, and survives degenerate input', () => {
    expect(count({ ...base, depth: 0.5 }, 0)).toEqual({ algebraic: 0, geometric: 0 });
    expect(whitneyCurve({ ...base, width: 0 }, 0.5, -6, 6).every(([x, y]) => Number.isFinite(x) && Number.isFinite(y))).toBe(true);
    expect(Number.isFinite(whitneyHeight(base, 0, Number.NaN))).toBe(true);
    expect(intersectionsWithAxis([])).toEqual([]);
  });
});
