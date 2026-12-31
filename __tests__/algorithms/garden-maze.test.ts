import { describe, expect, it } from 'vitest';
import { FIRST } from '@/components/Algorithms/Room/first';
import { OPENING_WORDS } from '@/components/Algorithms/Room/words';
import type { Edge } from '@/lib/algorithms/core/graph';
import { boruvka, DisjointSets } from '@/lib/algorithms/core/mst';
import { bellmanFord } from '@/lib/algorithms/core/paths';
import { floodedPlaces, GAPS, growGarden, HUB, HUB_RADIUS, MAZE_RADIUS, paths, PLACES, RING_WIDTH, search, WADING } from '@/lib/algorithms/garden-maze';

const N = PLACES.length;
const SEEDS = [1, 2, 3, 5, 8, 13, FIRST.garden];

/** Steps to every place, by a plain queue that knows nothing of costs */
function queueSteps(edges: readonly Edge[], start: number) {
  const steps = new Array<number>(N).fill(Infinity);
  steps[start] = 0;
  const queue = [start];
  for (const p of queue) {
    for (const { u, v } of edges) {
      const next = u === p ? v : v === p ? u : -1;
      if (next >= 0 && steps[next] === Infinity) { steps[next] = steps[p] + 1; queue.push(next); }
    }
  }
  return steps;
}

describe('the plan of the maze', () => {
  it('has gaps only between places that touch, each once', () => {
    expect(N).toBe(277);
    expect(new Set(GAPS.map((g) => `${g.u},${g.v}`)).size).toBe(GAPS.length);
    for (const { u, v, hedge } of GAPS) {
      const [a, b] = [PLACES[u], PLACES[v]];
      // The hedge stands between the two
      if (hedge.kind === 'arc') {
        expect(b.ring - a.ring).toBe(1);
        expect(b.radius - hedge.radius).toBeCloseTo(RING_WIDTH / 2);
        if (u !== HUB) {
          expect(hedge.radius - a.radius).toBeCloseTo(RING_WIDTH / 2);
          // The outer place lies within the span of the inner one
          expect(Math.cos(a.angle - b.angle)).toBeGreaterThan(0.96);
        }
      } else {
        expect(a.ring).toBe(b.ring);
        expect(Math.cos(a.angle - hedge.angle)).toBeCloseTo(Math.cos(b.angle - hedge.angle));
      }
    }
    expect(PLACES.every((p, i) => i === HUB || (p.radius > HUB_RADIUS && p.radius < MAZE_RADIUS))).toBe(true);
  });
});

describe('growing a garden', () => {
  it.each(SEEDS)('leaves a minimum spanning tree open, and then more (seed %i)', (seed) => {
    const garden = growGarden(seed);
    const tree = garden.steps.filter((s) => s.accepted).map((s) => s.edge);
    expect(tree).toHaveLength(N - 1);
    // Borůvka's method finds the same total
    expect(tree.reduce((sum, k) => sum + garden.edges[k].w, 0)).toBeCloseTo(boruvka(N, garden.edges).weight, 9);
    // Looked at from the smallest number up, and refused exactly when a loop would close
    const joined = new DisjointSets(N);
    let last = -1;
    for (const { edge, accepted } of garden.steps) {
      expect(garden.edges[edge].w).toBeGreaterThanOrEqual(last);
      last = garden.edges[edge].w;
      expect(joined.union(garden.edges[edge].u, garden.edges[edge].v)).toBe(accepted);
    }
    expect(garden.extra.length).toBeGreaterThan(5);
    expect(garden.open.filter(Boolean)).toHaveLength(tree.length + garden.extra.length);
    // Every place can be reached
    expect(Math.max(...queueSteps(paths(garden), HUB))).toBeLessThan(Infinity);
  });
});

describe('searching it', () => {
  it.each(SEEDS)('settles places in order of true distance, dry and flooded (seed %i)', (seed) => {
    const garden = growGarden(seed);
    for (const wet of [undefined, floodedPlaces(seed)]) {
      const edges = paths(garden, wet);
      const [start, goal] = [N - 1 - (seed % 40), HUB];
      const s = search(edges, start, goal);
      const { dist } = bellmanFord(N, edges, start, false);
      if (!wet) expect(dist).toEqual(queueSteps(edges, start));
      expect(s.order[0]).toBe(start);
      expect(s.order[s.order.length - 1]).toBe(goal);
      s.order.forEach((p, i) => {
        expect(s.dist[p]).toBeCloseTo(dist[p], 9);
        if (!i) return;
        expect(s.dist[p]).toBeGreaterThanOrEqual(s.dist[s.order[i - 1]]);
        expect(s.litAt[p]).toBeGreaterThan(s.litAt[s.order[i - 1]]);
      });
      // Nothing nearer than the goal was left out
      dist.forEach((d, p) => { if (d < dist[goal]) expect(s.order).toContain(p); });
      // The route follows open paths, and its steps add up
      let total = 0;
      for (let i = 1; i < s.route.length; i++) {
        const [a, b] = [s.route[i - 1], s.route[i]];
        total += edges.find((e) => (e.u === a && e.v === b) || (e.u === b && e.v === a))!.w;
      }
      expect([s.route[0], s.route[s.route.length - 1]]).toEqual([start, goal]);
      expect(total).toBeCloseTo(dist[goal], 9);
    }
  });
});

describe('the opening', () => {
  const garden = growGarden(FIRST.garden);
  const wet = floodedPlaces(FIRST.flood);
  const words = OPENING_WORDS.map(([, line]) => line).join(' ');

  it('is what the words say', () => {
    const dry = search(paths(garden), FIRST.start, HUB);
    const flooded = search(paths(garden, wet), FIRST.start, HUB);
    // A fork: three ways to go
    expect(paths(garden).filter((e) => e.u === FIRST.start || e.v === FIRST.start)).toHaveLength(3);
    expect(words).toContain(`${dry.route.length - 1} steps long`);
    expect(words).toContain(`a different one: ${flooded.route.length - 1} steps, and all of them dry`);
    expect(flooded.route.some((p) => wet[p])).toBe(false);
    expect(dry.route.some((p) => wet[p])).toBe(true);
    expect(flooded.dist[HUB]).toBe(flooded.route.length - 1);
    expect(WADING).toBe(5);
  });
});
