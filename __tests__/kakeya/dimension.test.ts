import { describe, expect, it } from 'vitest';
import {
  BoxCounter,
  cantorDust,
  coverArea,
  dimensionEstimate,
  dyadicScales,
  filledSquare,
  fitLine,
  hausdorffCoverSum,
  inverseSequenceBoxes,
  kochCurve,
  lineSegment,
  matchedPerronDepth,
  perronRegion,
  randomPoints,
  setPieces,
  sierpinski,
  SETS,
} from '@/lib/kakeya/dimension';

const slope = (id: string, from = 3, to = 9, step = 0.5) => {
  const bc = new BoxCounter(setPieces(id));
  return dimensionEstimate(dyadicScales(from, to, step).map((delta) => ({ delta, count: bc.count(delta) }))).slope;
};

describe('exact box counts', () => {
  it('counts the Cantor dust and the Sierpinski triangle exactly at their own scales', () => {
    const cantor = new BoxCounter(cantorDust(7));
    for (let j = 0; j <= 7; j++) expect(cantor.count(3 ** -j)).toBe(4 ** j);
    const sier = new BoxCounter(sierpinski(9));
    for (let j = 0; j <= 9; j++) expect(sier.count(2 ** -j)).toBe(3 ** j);
  });

  it('counts the unit square as ⌈1/δ⌉²', () => {
    const sq = new BoxCounter(filledSquare());
    expect(sq.count(0.25)).toBe(16);
    expect(sq.count(0.3)).toBe(16);
    expect(sq.count(1 / 100)).toBe(10000);
  });

  it('counts a segment and single points', () => {
    const seg = new BoxCounter([
      [
        [0.05, 0.05],
        [0.95, 0.05],
      ],
    ]);
    expect(seg.count(0.1)).toBe(10);
    const pts = new BoxCounter([[[0.15, 0.15]], [[0.17, 0.12]], [[0.85, 0.5]]]);
    expect(pts.count(0.1)).toBe(2);
    expect(pts.count(0.001)).toBe(3);
  });

  it('lists the boxes it counts', () => {
    const boxes: [number, number][] = [];
    const n = new BoxCounter(cantorDust(2)).count(1 / 9, boxes);
    expect(boxes).toHaveLength(n);
    expect(n).toBe(16);
  });

  it('copes with bad input', () => {
    expect(new BoxCounter([]).count(0.1)).toBe(0);
    expect(new BoxCounter(filledSquare()).count(0)).toBe(0);
    expect(new BoxCounter(filledSquare()).count(Number.NaN)).toBe(0);
    expect(new BoxCounter([[[Number.NaN, 0]]]).size).toBe(0);
  });
});

describe('dimension estimates from the slope', () => {
  it('matches the known dimensions within tolerance', () => {
    expect(slope('cantor', 3, 10, 0.25)).toBeCloseTo(Math.log(4) / Math.log(3), 1);
    expect(slope('sierpinski')).toBeCloseTo(Math.log(3) / Math.log(2), 1);
    expect(slope('koch')).toBeCloseTo(Math.log(4) / Math.log(3), 1);
    expect(slope('segment')).toBeCloseTo(1, 1);
    expect(slope('square')).toBeCloseTo(2, 1);
  });

  it('sees a finite set as dimension 0 at fine scales and 2 at coarse ones', () => {
    const bc = new BoxCounter(randomPoints(500));
    const fine = dimensionEstimate(dyadicScales(14, 18, 1).map((delta) => ({ delta, count: bc.count(delta) }))).slope;
    const coarse = dimensionEstimate(dyadicScales(1, 3, 0.5).map((delta) => ({ delta, count: bc.count(delta) }))).slope;
    expect(Math.abs(fine)).toBeLessThan(0.05);
    expect(coarse).toBeGreaterThan(1.8);
  });

  it('has a known value for every set listed', () => {
    for (const s of SETS) expect(setPieces(s.id).length).toBeGreaterThan(0);
    expect(setPieces('nonsense')).toEqual([]);
    expect(kochCurve(0)).toHaveLength(1);
    expect(lineSegment()).toHaveLength(1);
  });

  it('fits lines exactly and refuses too little data', () => {
    const f = fitLine([0, 1, 2], [1, 3, 5]);
    expect(f.slope).toBeCloseTo(2, 12);
    expect(f.intercept).toBeCloseTo(1, 12);
    expect(f.r2).toBeCloseTo(1, 12);
    expect(Number.isNaN(fitLine([1], [1]).slope)).toBe(true);
    expect(Number.isNaN(fitLine([1, 1], [1, 2]).slope)).toBe(true);
  });
});

describe('the set {1/n}', () => {
  const brute = (N: number, delta: number) => {
    const s = new Set<number>();
    for (let n = 1; n <= N; n++) s.add(Math.floor(1 / n / delta));
    return s.size;
  };

  it('counts boxes exactly, matching brute force', () => {
    for (const [N, d] of [
      [1000, 0.001],
      [5000, 0.0003],
      [200, 0.05],
      [10, 1e-6],
      [1, 0.1],
    ]) {
      expect(inverseSequenceBoxes(N, d)).toBe(brute(N, d));
    }
  });

  it('has box-counting slope near 1/2', () => {
    const pts = dyadicScales(6, 16, 1).map((delta) => ({ delta, count: inverseSequenceBoxes(1e6, delta) }));
    expect(dimensionEstimate(pts).slope).toBeCloseTo(0.5, 1);
  });

  it('admits covers whose s-sum tends to zero for every s > 0', () => {
    for (const s of [0.5, 0.25, 0.1]) {
      const a = hausdorffCoverSum(s, 1e-10).sum;
      const b = hausdorffCoverSum(s, 1e-100).sum;
      expect(b).toBeLessThan(a);
      expect(hausdorffCoverSum(s, 1e-250).sum).toBeLessThan(0.1);
    }
    expect(hausdorffCoverSum(0, 0.1).sum).toBe(Infinity);
  });
});

describe('Perron trees across scales', () => {
  it('fits the tree in the unit square and matches depth to scale', () => {
    const tree = perronRegion(5, 0.8);
    for (const t of tree) for (const [x, y] of t) {
      expect(x).toBeGreaterThanOrEqual(-1e-12);
      expect(x).toBeLessThanOrEqual(1 + 1e-12);
      expect(y).toBeGreaterThanOrEqual(-1e-12);
      expect(y).toBeLessThanOrEqual(1 + 1e-12);
    }
    expect(matchedPerronDepth(1 / 8)).toBe(4);
    expect(matchedPerronDepth(1e-9)).toBe(9);
    expect(matchedPerronDepth(0)).toBe(0);
  });

  it('has a box-cover area that falls slowly as the matched tree deepens', () => {
    const areas = [3, 5, 7].map((j) => {
      const d = 2 ** -j;
      return coverArea(new BoxCounter(perronRegion(matchedPerronDepth(d), 0.8)).count(d), d);
    });
    expect(areas[1]).toBeLessThan(areas[0]);
    expect(areas[2]).toBeLessThan(areas[1]);
    // Far slower than a segment's cover, which halves with every halving of δ.
    expect(areas[2] / areas[0]).toBeGreaterThan(0.25);
  });
});
