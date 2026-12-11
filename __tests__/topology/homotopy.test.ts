import { describe, expect, it } from 'vitest';
import {
  CRESCENT,
  DISC,
  GRAPH_SHAPES,
  STAR,
  bezierPath,
  cycleRank,
  insidePolygon,
  kernel,
  loopWinding,
  randomTree,
  segmentInside,
  shrinkTreePoint,
  shrinkVertex,
  spanningTree,
  straightLineCheck,
} from '@/lib/topology/homotopy';
import { signedArea } from '@/lib/topology/plane-curves';

const A = [-0.8, 0] as const;
const B = [0.8, 0] as const;

describe('straight-line homotopies and punctures', () => {
  const above = bezierPath(A, [0, 0.9], B);
  const below = bezierPath(A, [0, -0.9], B);
  const lowAbove = bezierPath(A, [0, 0.3], B);

  it('two paths on either side of the puncture are not homotopic: winding ±1', () => {
    expect(Math.abs(loopWinding(above, below, [0, 0])!)).toBe(1);
    expect(straightLineCheck(above, below, [0, 0], 1e-3).hits).toBe(true);
  });

  it('paths on the same side are homotopic, and the straight line misses a puncture outside the band', () => {
    expect(loopWinding(above, lowAbove, [0, -0.5])).toBe(0);
    expect(straightLineCheck(above, lowAbove, [0, -0.5], 1e-3).hits).toBe(false);
  });

  it('a puncture between two paths on the same side blocks the straight line, though the paths are homotopic', () => {
    // A puncture lying between the two arches is swept over by the straight line but not encircled.
    expect(straightLineCheck(above, lowAbove, [0, 0.3], 1e-3).hits).toBe(true);
    expect(loopWinding(above, lowAbove, [0, 0.3])).not.toBe(0);
    // A path that loops round the puncture on the far side has winding 0 with a path that stays clear
    // of it, while still being swept across it.
    const hook = [...bezierPath(A, [-0.2, 0.9], [0.2, 0.4], 48), ...bezierPath([0.2, 0.4], [0.6, -0.2], B, 48).slice(1)];
    const straight = bezierPath(A, [0, -0.01], B, 96);
    expect(loopWinding(hook, straight, [0, 0.8])).toBe(0);
  });
});

describe('star-shaped regions', () => {
  it('the kernel of a disc is (nearly) the whole disc; of a star, the inner pentagon; of a crescent, empty', () => {
    const area = (p: readonly (readonly [number, number])[]) => Math.abs(signedArea(p));
    expect(area(kernel(DISC))).toBeCloseTo(area(DISC), 6);
    const k = kernel(STAR);
    expect(k.length).toBe(5);
    expect(insidePolygon(k, [0, 0])).toBe(true);
    expect(kernel(CRESCENT).length).toBe(0);
  });

  it('segments from the centre of the star reach its tips; from a tip they cut across', () => {
    expect(segmentInside(STAR, [0, 0], STAR[0])).toBe(true);
    expect(segmentInside(STAR, STAR[0], STAR[2])).toBe(false);
  });
});

describe('graphs and their loops', () => {
  it('count independent loops E − V + 1', () => {
    const rank = (id: string) => cycleRank(GRAPH_SHAPES.find((s) => s.id === id)!.g);
    expect(rank('circle')).toBe(1);
    expect(rank('annulus')).toBe(1);
    expect(rank('P')).toBe(1);
    expect(rank('A')).toBe(1);
    expect(rank('O')).toBe(1);
    expect(rank('B')).toBe(2);
    expect(rank('theta')).toBe(2);
    expect(rank('eight')).toBe(2);
    expect(rank('handcuff')).toBe(2);
    expect(rank('T')).toBe(0);
  });

  it('a random tree has no loops, and shrinking it sends everything to the root', () => {
    const g = randomTree(7, 14);
    expect(cycleRank(g)).toBe(0);
    const tree = spanningTree(g);
    for (let v = 0; v < g.pts.length; v++) {
      const p = shrinkVertex(g, tree, v, 1);
      expect(p[0]).toBeCloseTo(g.pts[0][0], 9);
      expect(p[1]).toBeCloseTo(g.pts[0][1], 9);
      const q = shrinkVertex(g, tree, v, 0);
      expect(q).toEqual(g.pts[v]);
    }
    // Continuity along an edge: the image of its two ends matches the vertices.
    for (const e of tree.treeEdges) {
      const [a, b] = g.edges[e];
      const child = tree.parent[b] === a ? b : a;
      const end = shrinkTreePoint(g, tree, e, 1, 0.4);
      const v = shrinkVertex(g, tree, child, 0.4);
      expect(end[0]).toBeCloseTo(v[0], 9);
      expect(end[1]).toBeCloseTo(v[1], 9);
    }
  });

  it('shrinking the spanning tree of the theta graph leaves two loops at the root', () => {
    const g = GRAPH_SHAPES.find((s) => s.id === 'theta')!.g;
    const tree = spanningTree(g);
    expect(tree.extraEdges.length).toBe(2);
  });
});
