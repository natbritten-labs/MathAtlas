import { describe, expect, it } from 'vitest';
import { type Pt, seededRandom, selfIntersections } from '@/lib/topology/plane-curves';
import { cantorFunction, cantorIntervals, cantorLength, rationalInCantor, ternaryDigits, ternaryOfRational } from '@/lib/topology/cantor';
import { MAX_ORDER, curvePath, curvePoint, preimages } from '@/lib/topology/space-filling';
import { brickWall, componentsWithout, coversSquare, intervalCover, intervalMaxOverlap, maxOverlap, meetsOppositeSides, randomWall } from '@/lib/topology/covering-dimension';
import { planPath, segmentFree } from '@/lib/topology/motion-planning';
import { bettiAt, ripsPersistence, samplePoints } from '@/lib/topology/persistence';
import { findInscribedSquares } from '@/lib/topology/inscribed-square';
import { distanceToPolygon } from '@/lib/topology/plane-curves';

describe('the Cantor set', () => {
  it('has 2ⁿ intervals of total length (2/3)ⁿ', () => {
    for (let d = 0; d <= 10; d++) {
      const iv = cantorIntervals(d);
      expect(iv).toHaveLength(2 ** d);
      expect(iv.reduce((s, [a, b]) => s + b - a, 0)).toBeCloseTo(cantorLength(d), 12);
    }
  });

  it('ternary expansions: 1/4 = 0.(02), 3/4 = 0.(20), 1/2 = 0.(1), 1/3 = 0.1', () => {
    expect(ternaryOfRational(1, 4)).toEqual({ prefix: [], period: [0, 2] });
    expect(ternaryOfRational(3, 4)).toEqual({ prefix: [], period: [2, 0] });
    expect(ternaryOfRational(1, 2)).toEqual({ prefix: [], period: [1] });
    expect(ternaryOfRational(1, 3)).toEqual({ prefix: [1], period: [] });
  });

  it('membership: 1/4, 3/4, 1/3, 2/3, 1/10 and 0 are in; 1/2 and 4/9... checked', () => {
    expect(rationalInCantor(1, 4)).toBe(true);
    expect(rationalInCantor(3, 4)).toBe(true);
    expect(rationalInCantor(1, 3)).toBe(true);
    expect(rationalInCantor(2, 3)).toBe(true);
    expect(rationalInCantor(1, 10)).toBe(true); // 0.0022002200…₃
    expect(rationalInCantor(0, 1)).toBe(true);
    expect(rationalInCantor(1, 2)).toBe(false);
    expect(rationalInCantor(4, 9)).toBe(false); // 0.11₃
  });

  it('a point in a removed third is reported removed at the right step', () => {
    expect(ternaryDigits(0.5, 6).removedAt).toBe(1);
    expect(ternaryDigits(0.25, 12).removedAt).toBeNull();
    expect(ternaryDigits(1 / 6, 6).removedAt).toBe(2);
  });

  it('the Cantor function is ½ on the middle third and 1/3 at 1/4', () => {
    expect(cantorFunction(0.5)).toBe(0.5);
    expect(cantorFunction(0.25)).toBeCloseTo(1 / 3, 10);
    expect(cantorFunction(0.75)).toBeCloseTo(2 / 3, 10);
  });
});

describe('space-filling curves', () => {
  it('approximating paths visit every cell once, moving to a neighbouring cell each step', () => {
    for (const kind of ['hilbert', 'peano'] as const) {
      for (let k = 1; k <= Math.min(5, MAX_ORDER[kind]); k++) {
        const path = curvePath(kind, k);
        const side = kind === 'hilbert' ? 2 ** k : 3 ** k;
        expect(path).toHaveLength(side * side);
        expect(new Set(path.map((p) => p.join())).size).toBe(side * side);
        for (let i = 1; i < path.length; i++) expect(Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])).toBeCloseTo(1 / side, 12);
      }
    }
  });

  it('the limit curve runs from corner to corner', () => {
    expect(curvePoint('hilbert', 0)).toEqual([expect.closeTo(0, 5), expect.closeTo(0, 5)]);
    expect(curvePoint('hilbert', 1)[0]).toBeCloseTo(1, 5);
    expect(curvePoint('hilbert', 1)[1]).toBeCloseTo(0, 5);
    expect(curvePoint('peano', 1)[0]).toBeCloseTo(1, 5);
    expect(curvePoint('peano', 1)[1]).toBeCloseTo(1, 5);
    expect(curvePoint('hilbert', Number.NaN)).toEqual(curvePoint('hilbert', 0));
    expect(curvePoint('hilbert', 0.5)[0]).toBeCloseTo(0.5, 5);
    expect(curvePoint('hilbert', 0.5)[1]).toBeCloseTo(0.5, 5);
  });

  it('every preimage found maps back to the point, and some points have several', () => {
    let multiple = 0;
    for (const kind of ['hilbert', 'peano'] as const) {
      const base = kind === 'hilbert' ? 2 : 3;
      const coarse = kind === 'hilbert' ? 3 : 2;
      const extra = 8;
      const g = base ** coarse;
      for (let i = 0; i <= g; i++) {
        for (let j = 0; j <= g; j++) {
          const scale = base ** extra;
          const pre = preimages(kind, i * scale, j * scale, coarse + extra);
          expect(pre.length).toBeGreaterThan(0);
          for (const { t } of pre) {
            const [x, y] = curvePoint(kind, t, 24);
            expect(Math.hypot(x - i / g, y - j / g)).toBeLessThan(1e-3);
          }
          if (pre.length > 1) multiple++;
        }
      }
    }
    expect(multiple).toBeGreaterThan(0);
    expect(preimages('hilbert', 0, 0, 10)).toHaveLength(1);
    expect(preimages('hilbert', 1024, 0, 10)).toHaveLength(1);
    // The centre of the square is reached three times by Hilbert's curve, at t = 1/6, 1/2 and 5/6.
    const centre = preimages('hilbert', 2048, 2048, 12).map((p) => p.t);
    expect(centre).toHaveLength(3);
    [1 / 6, 1 / 2, 5 / 6].forEach((t, k) => expect(centre[k]).toBeCloseTo(t, 6));
  });
});

describe('covering dimension', () => {
  it('a plain grid has corners where 4 squares meet; staggering the rows brings it down to 3', () => {
    const grid = brickWall(4, 4, [0, 0, 0, 0]);
    expect(maxOverlap(grid).depth).toBe(4);
    const bricks = brickWall(4, 4, [0, 0.5, 0, 0.5]);
    expect(coversSquare(bricks)).toBe(true);
    expect(maxOverlap(bricks).depth).toBe(3);
    expect(meetsOppositeSides(bricks)).toBe(false);
  });

  it('random walls with no brick across the square always have a triple point', () => {
    for (let seed = 1; seed < 40; seed++) {
      const w = randomWall(seed, 3 + (seed % 5), 3 + (seed % 4));
      expect(coversSquare(w)).toBe(true);
      expect(maxOverlap(w).depth).toBeGreaterThanOrEqual(3);
    }
  });

  it('intervals cover a segment with overlaps of only 2', () => {
    for (let seed = 1; seed < 20; seed++) expect(intervalMaxOverlap(intervalCover(seed, 6, 0.05))).toBe(2);
  });

  it('removing a point cuts a segment in two but leaves a disc in one piece', () => {
    expect(componentsWithout(40, 1, () => true, [20, 0])).toBe(2);
    const disc = (i: number, j: number) => (i - 20) ** 2 + (j - 20) ** 2 <= 400;
    expect(componentsWithout(41, 41, disc, [20, 20])).toBe(1);
  });
});

describe('motion planning', () => {
  const wall: Pt[][] = [
    [
      [0.45, 0],
      [0.55, 0],
      [0.55, 0.7],
      [0.45, 0.7],
    ],
  ];

  it('a small robot goes round the wall; a large one cannot squeeze through the gap', () => {
    const small = planPath(wall, 0.05, [0.2, 0.2], [0.8, 0.2]);
    expect(small.path).not.toBeNull();
    for (let i = 1; i < small.path!.length; i++) expect(segmentFree(small.path![i - 1], small.path![i], 0.049, wall)).toBe(true);
    const big = planPath(wall, 0.18, [0.2, 0.25], [0.8, 0.25]);
    expect(big.path).toBeNull();
    expect(big.reason).toBe('disconnected');
    expect(big.components).toBeGreaterThanOrEqual(2);
  });

  it('reports a blocked start', () => {
    expect(planPath(wall, 0.05, [0.5, 0.3], [0.8, 0.2]).reason).toBe('start-blocked');
  });
});

describe('persistent homology', () => {
  it('H₀ deaths are the edges of a minimum spanning tree', () => {
    const pts = samplePoints('blob', 25, 0, 3);
    const d = ripsPersistence(pts);
    expect(d.h0).toHaveLength(25);
    expect(d.h0.filter((b) => b.death === Infinity)).toHaveLength(1);
    // Prim's algorithm for comparison.
    const inTree = new Set([0]);
    let total = 0;
    while (inTree.size < pts.length) {
      let best = Infinity;
      let who = -1;
      for (const i of inTree) for (let j = 0; j < pts.length; j++) if (!inTree.has(j)) {
        const dd = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
        if (dd < best) [best, who] = [dd, j];
      }
      inTree.add(who);
      total += best;
    }
    expect(d.h0.filter((b) => b.death < Infinity).reduce((s, b) => s + b.death, 0)).toBeCloseTo(total, 10);
  });

  it('evenly spaced points on a circle have one long loop', () => {
    const n = 12;
    const pts: Pt[] = Array.from({ length: n }, (_, k) => [Math.cos((2 * Math.PI * k) / n), Math.sin((2 * Math.PI * k) / n)]);
    const d = ripsPersistence(pts);
    const long = d.h1.filter((b) => b.death - b.birth > 0.3);
    expect(long).toHaveLength(1);
    expect(long[0].birth).toBeCloseTo(2 * Math.sin(Math.PI / n), 10);
    expect(long[0].death).toBeGreaterThan(1.6);
    expect(long[0].death).toBeLessThanOrEqual(2);
    expect(bettiAt(d, 1)).toEqual([1, 1]);
  });

  it('a noisy circle shows one dominant loop and a blob none', () => {
    const circle = ripsPersistence(samplePoints('circle', 30, 0.04, 8));
    expect(circle.h1[0].death - circle.h1[0].birth).toBeGreaterThan(0.6);
    expect(circle.h1.slice(1).every((b) => b.death - b.birth < 0.3)).toBe(true);
    const blob = ripsPersistence(samplePoints('blob', 30, 0, 8));
    expect(blob.h1.every((b) => b.death - b.birth < 0.4)).toBe(true);
  });

  it('two circles show two loops', () => {
    const d = ripsPersistence(samplePoints('two-circles', 40, 0.01, 4));
    expect(d.h1.filter((b) => b.death - b.birth > 0.25)).toHaveLength(2);
  });
});

describe('inscribed squares', () => {
  it('finds squares in a triangle and an irregular polygon, with corners on the curve', () => {
    const tri: Pt[] = [
      [0, 0],
      [3, 0],
      [1, 2],
    ];
    const blob: Pt[] = [
      [0, 0],
      [2, -0.4],
      [3.1, 0.8],
      [2.2, 2.4],
      [0.9, 1.7],
      [-0.6, 2.2],
      [-0.9, 0.9],
    ];
    for (const poly of [tri, blob]) {
      expect(selfIntersections(poly)).toHaveLength(0);
      const found = findInscribedSquares(poly);
      expect(found.length).toBeGreaterThan(0);
      for (const sq of found) {
        for (const c of sq.corners) expect(distanceToPolygon(poly, c)).toBeLessThan(1e-4);
        const [a, b, c, d] = sq.corners;
        const side = (p: Pt, q: Pt) => Math.hypot(q[0] - p[0], q[1] - p[1]);
        expect(side(a, b)).toBeCloseTo(side(b, c), 9);
        expect(side(c, d)).toBeCloseTo(side(d, a), 9);
        expect(side(a, c)).toBeCloseTo(Math.SQRT2 * side(a, b), 9);
      }
    }
  });

  it('stays finite on a random wiggly curve', () => {
    const rand = seededRandom(2);
    const poly: Pt[] = Array.from({ length: 120 }, (_, k) => {
      const a = (2 * Math.PI * k) / 120;
      const r = 1 + 0.25 * Math.sin(3 * a) + 0.05 * rand();
      return [r * Math.cos(a), r * Math.sin(a)];
    });
    const t0 = Date.now();
    const found = findInscribedSquares(poly);
    expect(Date.now() - t0).toBeLessThan(3000);
    expect(found.length).toBeGreaterThan(0);
  });
});
