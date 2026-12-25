import { describe, expect, it } from 'vitest';
import { bridges, USUAL } from '@/components/GraphTheory/RealNetworks/BusyBridges';
import { airports } from '@/components/GraphTheory/RealNetworks/CloseTheAirports';
import { isAmphid, worm } from '@/components/GraphTheory/RealNetworks/GroupsInABrain';
import { venice } from '@/components/GraphTheory/shared/venice';
import { components, degrees, makeGraph } from '@/lib/graph-theory/graph';
import { attack, betweenness, byLinksLeft, communities, modularity, shuffled } from '@/lib/graph-theory/networks';
import { cheapest, roadMap } from '@/lib/graph-theory/routes';
import { makeRandom } from '@/lib/quantum-mechanics/random';

describe('airports', () => {
  it('fall apart when hubs close, and hardly at random', () => {
    const { graph, airports: list } = airports();
    expect(list).toHaveLength(graph.n);
    expect(list.every((a) => a.city && Math.abs(a.lat) < 90 && Math.abs(a.lon) <= 180)).toBe(true);
    const hubs = attack(graph, byLinksLeft(graph, 400));
    const rand = makeRandom(1);
    const any = attack(graph, Array.from({ length: graph.n }, (_, v) => v).sort(() => rand() - 0.5).slice(0, 400));
    expect(hubs[330] / graph.n).toBeLessThan(0.25);
    expect(any[330] / (graph.n - 330)).toBeGreaterThan(0.85);
    const d = degrees(graph).sort((a, b) => b - a);
    expect(d[0]).toBeGreaterThan(200);
    expect(d[499]).toBeLessThan(20);
  });
});

describe('the worm', () => {
  const { names, kinds, edges, weights } = worm();
  const nose = names.flatMap((s, v) => (isAmphid(s) ? [v] : []));
  const together = (group: number[]) => Math.max(...group.map((g) => nose.filter((v) => group[v] === g).length));
  it('has all 24 cells of the amphids, and usually groups most of them by the wiring alone', () => {
    expect(nose).toHaveLength(24);
    expect(weights).toHaveLength(edges.length);
    expect(new Set(kinds)).toEqual(new Set(['a', 's', 'i', 'm']));
    const runs = Array.from({ length: 12 }, (_, k) => together(communities(names.length, edges, makeRandom(k + 1))));
    expect(runs.filter((k) => k >= 20).length).toBeGreaterThanOrEqual(8);
  });
  it('loses that and most of its modularity when shuffled', () => {
    const n = names.length;
    const mixed = shuffled(edges, makeRandom(7));
    expect(degrees({ n, edges: mixed })).toEqual(degrees({ n, edges }));
    expect(makeGraph(n, mixed).edges).toHaveLength(edges.length);
    const [real, other] = [edges, mixed].map((e) => communities(n, e, makeRandom(1)));
    expect(together(other)).toBeLessThan(12);
    expect(modularity(n, mixed, other)).toBeLessThan(0.65 * modularity(n, edges, real));
  });
});

describe('Venice', () => {
  const city = venice();
  const all = bridges(city);
  it('has the four bridges over the Grand Canal, and falls in two without them', () => {
    const four = ['Ponte di Rialto', 'Ponte dell’Accademia', 'Ponte degli Scalzi', 'Ponte della Costituzione'].map((name) => all.filter((b) => b.name === name));
    expect(four.map((f) => f.length)).toEqual([1, 1, 1, 1]);
    const gone = new Set(four.flatMap(([b]) => b.edges));
    const sizes = components({ n: city.n, edges: city.edges.filter((_, k) => !gone.has(k)) }).sizes.filter((s) => s > 1);
    expect(sizes).toHaveLength(2);
    expect(Math.min(...sizes)).toBeGreaterThan(400);
    expect(all.flatMap((b) => b.edges).sort((a, b) => a - b)).toEqual(city.bridge.flatMap((b, k) => (b ? [k] : [])));
  });
  it('has the mean walk that the demo compares with', () => {
    const { edge } = betweenness(city, city.metres);
    const pairs = (city.n * (city.n - 1)) / 2;
    expect(Math.round(edge.reduce((s, l, k) => s + l * city.metres[k], 0) / pairs)).toBe(USUAL);
  });
  it('sums walks over streets to the sum of all distances, also in parts', () => {
    const some = Array.from({ length: 40 }, (_, i) => i * 53);
    const { edge } = betweenness(city, city.metres, some);
    const map = roadMap(city.n, city.edges);
    const total = some.reduce((s, v) => s + cheapest(map, city.metres, v).cost.reduce((a, b) => a + b, 0), 0);
    expect(edge.reduce((s, l, k) => s + l * city.metres[k], 0) / (total / 2)).toBeCloseTo(1, 9);
  });
});
