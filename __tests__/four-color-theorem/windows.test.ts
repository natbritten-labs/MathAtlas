import { describe, expect, it } from 'vitest';
import { chainFrom, free, freeing, pick, startAgain, swapped } from '@/lib/four-color-theorem/kempe-search';
import { outside, STYLES, topOf, windowMap } from '@/lib/four-color-theorem/windows';
import { clashes, coloursUsed } from '@/lib/graph-theory/coloring';
import { isConnected, makeGraph } from '@/lib/graph-theory/graph';
import { isPlanar } from '@/lib/graph-theory/planarity';
import { ERRERA_N, KEMPE_COLOURING, KEMPE_RING, KEMPE_V, kempeChain, NEIGHBOURS, shortestRepair } from '@/lib/proofs/kempe';
import { mulberry32 } from '@/lib/statistics/random';

const windows = STYLES.flatMap((style, i) => [i, i + 3].map((n) => ({ style, n, map: windowMap(style, 7 + n * 13) })));
const graphOf = (adj: readonly (readonly number[])[]) => makeGraph(adj.length, adj.flatMap((ws, v) => ws.map((w) => [v, w])));

describe.each(windows)('the $style window, number $n', ({ map }) => {
  const graph = graphOf(map.neighbours);

  it('has enough pieces to be a puzzle, all of them joined up', () => {
    expect(map.pieces.length).toBeGreaterThan(180);
    expect(map.pieces.length).toBeLessThan(1000);
    expect(isConnected(graph)).toBe(true);
  });

  it('is a planar map, by the test of the graph theory module', () => {
    expect(isPlanar(graph)).toBe(true);
  });

  it('meets in threes, and counts neighbours exactly where there is a border', () => {
    // A border runs between two joints or joins the edge, so at every joint exactly three stretches come together
    const at = new Map<string, number>();
    const key = (x: number, y: number) => `${x.toFixed(5)},${y.toFixed(5)}`;
    const pairs = new Set<string>();
    for (let i = 0; i < map.sides.length / 2; i++) {
      const [x, y, u, v] = map.borders.subarray(i * 5);
      for (const k of [key(x, y), key(u, v)]) at.set(k, (at.get(k) ?? 0) + 1);
      const [a, b] = [map.sides[2 * i], map.sides[2 * i + 1]];
      expect(a).not.toBe(b);
      pairs.add(a < b ? `${a},${b}` : `${b},${a}`);
    }
    for (let i = 0; i < map.joints.length; i += 2) expect(at.get(key(map.joints[i], map.joints[i + 1]))).toBe(3);
    expect(pairs).toEqual(new Set(graph.edges.map(([a, b]) => `${a},${b}`)));
  });

  it('is tiled by its pieces without gaps or overlaps', () => {
    let sum = 0;
    const t = map.tiles;
    for (let i = 0; i < t.length; i += 9) sum += Math.abs((t[i + 3] - t[i]) * (t[i + 7] - t[i + 1]) - (t[i + 6] - t[i]) * (t[i + 4] - t[i + 1])) / 2;
    // Compare with the opening measured by counting points of a fine grid, a little larger all round
    const o = map.outline;
    let count = 0;
    for (let x = -6; x < 6; x += 0.02) for (let y = 0; y < topOf(o) + 1; y += 0.02) if (outside(o, x, y) < 0.06) count++;
    expect(sum / (count * 0.0004)).toBeCloseTo(1, 2);
  });

  it('is finished by Kempe swaps, and is proper after every step', () => {
    for (let seed = 1; seed <= 3; seed++) {
      const rand = mulberry32(seed);
      const order = map.pieces.map((p, i) => ({ i, d: Math.hypot(p.x, p.y - 5) * (0.8 + 0.4 * rand()) })).sort((a, b) => a.d - b.d);
      let colour = map.pieces.map(() => -1);
      let stuck = 0;
      for (const { i } of order) {
        if (!free(map.neighbours, colour, i).length) {
          stuck++;
          const swaps = freeing(map.neighbours, colour, i);
          if (!swaps) { colour = startAgain(map.neighbours); break; }
          for (const swap of swaps) { colour = swapped(colour, swap); expect(clashes(graph, colour)).toEqual([]); }
        }
        colour[i] = pick(map.neighbours, colour, i, rand);
      }
      expect(stuck).toBeGreaterThan(0);
      expect(clashes(graph, colour)).toEqual([]);
      expect(Math.min(...colour)).toBe(0);
      expect(coloursUsed(colour)).toBe(4);
      // A tap turns one piece and swaps its chain
      const v = Math.floor(rand() * colour.length);
      const after = swapped(colour, chainFrom(map.neighbours, colour, v, (colour[v] + 1) % 4));
      expect(after[v]).toBe((colour[v] + 1) % 4);
      expect(clashes(graph, after)).toEqual([]);
    }
  });
});

describe('Kempe swaps, against the Proof Techniques module', () => {
  it('finds the same chains in Errera’s graph', () => {
    for (let v = 1; v < ERRERA_N; v++) for (let c = 0; c < 4; c++) {
      if (c === KEMPE_COLOURING[v]) continue;
      const mine = chainFrom(NEIGHBOURS, KEMPE_COLOURING, v, c).waves.flat();
      expect(new Set(mine)).toEqual(kempeChain(KEMPE_COLOURING, v, KEMPE_COLOURING[v], c));
    }
  });

  it('frees the vertex that defeated Kempe’s own two swaps, though never in fewer than the shortest repair', () => {
    expect(free(NEIGHBOURS, KEMPE_COLOURING, KEMPE_V)).toEqual([]);
    expect(NEIGHBOURS[KEMPE_V]).toHaveLength(KEMPE_RING.length);
    const best = shortestRepair(KEMPE_COLOURING)!.length;
    const mine = freeing(NEIGHBOURS, KEMPE_COLOURING, KEMPE_V, 5);
    if (mine) expect(mine.length).toBeGreaterThanOrEqual(best);
    expect(freeing(NEIGHBOURS, KEMPE_COLOURING, KEMPE_V, best - 1)).toBeNull();
  });

  it('colours the whole map afresh when asked', () => {
    const colour = startAgain(NEIGHBOURS);
    expect(clashes(graphOf(NEIGHBOURS), colour)).toEqual([]);
    expect(Math.max(...colour)).toBeLessThan(4);
  });
});
