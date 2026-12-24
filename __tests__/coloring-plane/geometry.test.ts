import { describe, expect, it } from 'vitest';
import { golombPoints, hexagonsIn, L_DIRECTIONS, pointsG, pointsH, pointsJ, pointsK, pointsL, pointsM, pointsW, spindlePoints, withinDisc } from '@/lib/coloring-plane/constructions';
import { isProper, clashes, neighbors, unitDistanceGraph } from '@/lib/coloring-plane/graph';
import { exactlyUnit, graphOfCyc, haugland, HeptagramGrowth } from '@/lib/coloring-plane/heptagrams';
import { add, EIGHTH_TURN, HALF_SPINDLE_TURN, keyOf, lengthSquared, ORIGIN, point, power, QUARTER_TURN, rotate, SIXTH, SPINDLE_TURN, subtract, unitApart } from '@/lib/coloring-plane/points';
import { ONE, Surd, ZERO } from '@/lib/coloring-plane/surd';

describe('exact numbers', () => {
  it('multiplies roots without rounding', () => {
    const x = Surd.root(3).times(Surd.root(11));
    expect(x.equals(Surd.root(33))).toBe(true);
    expect(Surd.root(3).times(Surd.root(3)).equals(Surd.of(3))).toBe(true);
    expect(Surd.root(15).times(Surd.root(3)).equals(Surd.root(5, 3))).toBe(true);
    expect(Surd.of(1, 3).plus(Surd.of(1, 6)).key).toBe(Surd.of(1, 2).key);
    expect(x.minus(x).equals(ZERO)).toBe(true);
    expect(Surd.root(33, 1, 6).value).toBeCloseTo(Math.sqrt(33) / 6, 14);
  });

  it('knows that every turn is a rotation, exactly', () => {
    for (const t of [SIXTH, SPINDLE_TURN, HALF_SPINDLE_TURN, QUARTER_TURN, EIGHTH_TURN]) expect(lengthSquared(t).equals(ONE)).toBe(true);
    expect(keyOf(power(SIXTH, 6))).toBe(keyOf(point(ONE, ZERO)));
    expect(keyOf(rotate(HALF_SPINDLE_TURN, HALF_SPINDLE_TURN))).toBe(keyOf(SPINDLE_TURN));
    expect(keyOf(add(SIXTH, subtract(ORIGIN, SIXTH)))).toBe(keyOf(ORIGIN));
  });

  it('is not fooled by a pair that is almost one apart', () => {
    const p = point(Surd.of(1_000_000_001, 1_000_000_000), ZERO);
    expect(unitApart(ORIGIN, p)).toBe(false);
    expect(unitApart(ORIGIN, point(ONE, ZERO))).toBe(true);
    expect(unitDistanceGraph([ORIGIN, p]).edges).toHaveLength(0);
  });
});

describe('the constructions', () => {
  it.each([
    ['the Moser spindle', spindlePoints, 7, 11],
    ['Golomb’s graph', golombPoints, 10, 18],
    ['H', pointsH, 7, 12],
    ['J', pointsJ, 31, 72],
    ['K', pointsK, 61, 150],
    ['L', pointsL, 121, 301],
    ['W', pointsW, 301, 1230],
    ['M', pointsM, 1345, 8268],
    ['de Grey’s graph', pointsG, 1581, 7877],
  ])('%s has the published size', (_, build, n, edges) => {
    const g = unitDistanceGraph(build());
    expect([g.n, g.edges.length]).toEqual([n, edges]);
    for (const [a, b] of g.edges) expect(Math.abs(Math.hypot(g.xs[a] - g.xs[b], g.ys[a] - g.ys[b]) - 1)).toBeLessThan(1e-12);
  });

  it('agrees with comparing every pair', () => {
    const points = pointsK();
    const slow = points.flatMap((p, i) => points.slice(i + 1).filter((q) => unitApart(p, q)));
    expect(unitDistanceGraph(points).edges).toHaveLength(slow.length);
  });

  it('finds 52 hexagons in L, each a center with six corners one apart', () => {
    const hexagons = hexagonsIn(pointsL(), L_DIRECTIONS);
    expect(hexagons).toHaveLength(52);
    const adj = neighbors(unitDistanceGraph(pointsL())).map((l) => new Set(l));
    for (const [center, ...ring] of hexagons)
      ring.forEach((v, i) => {
        expect(adj[center].has(v)).toBe(true);
        expect(adj[v].has(ring[(i + 1) % 6])).toBe(true);
      });
  });

  it('cuts a disc out of a graph', () => {
    const g = unitDistanceGraph(pointsJ());
    expect(withinDisc(g, 1).n).toBe(7);
    expect(withinDisc(g, 1).edges).toHaveLength(12);
  });

  it('tells a clash from an unpainted vertex', () => {
    const g = unitDistanceGraph(pointsH());
    expect(clashes(g, [0, -1, -1, -1, -1, -1, -1])).toHaveLength(0);
    expect(clashes(g, [0, 0, 1, 1, 2, 1, 2])).toHaveLength(2);
    expect(isProper(g, [0, 1, 2, 1, 2, 1, 2], 3)).toBe(true);
    expect(isProper(g, [0, 1, 2, 1, 2, 1, -1], 3)).toBe(false);
  });
});

describe('the heptagram graphs of Heule and Przybocki', () => {
  it('starts from Haugland’s graph, 21 points and 42 edges', () => {
    const g = graphOfCyc(haugland());
    expect([g.n, g.edges.length]).toEqual([21, 42]);
  });

  it('grows through the vertex and edge counts of their Table 1', () => {
    const growth = new HeptagramGrowth();
    const at = (t: number) => {
      while (growth.step < t) growth.grow();
      const g = graphOfCyc(growth.points);
      return [g.n, g.edges.length];
    };
    expect(at(0)).toEqual([14, 21]);
    expect(at(17)).toEqual([806, 4480]);
    expect(at(27)).toEqual([1233, 7973]);
    const [a, b] = graphOfCyc(growth.points).edges[100];
    expect(exactlyUnit(growth.points[a], growth.points[b])).toBe(true);
  });
});
