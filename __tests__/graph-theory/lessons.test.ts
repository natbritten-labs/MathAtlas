import { describe, expect, it } from 'vitest';
import { swapEnds } from '@/components/GraphTheory/Properties/DegreeCalculator';
import { friendsOf } from '@/components/GraphTheory/Properties/FriendshipParadox';
import { growMaze } from '@/components/GraphTheory/Trees/SpanningTreeFinder';
import { roundTree } from '@/components/GraphTheory/Trees/PruferCode';
import { scatter } from '@/components/GraphTheory/Tours/TourRace';
import { solidGraph } from '@/components/GraphTheory/Tours/HamiltonianPathExplorer';
import { sample, smallPicture } from '@/components/GraphTheory/Flow/CutItOut';
import { outSince, shareOut } from '@/components/GraphTheory/Flow/OutOfTheRace';
import { RACES } from '@/lib/graph-theory/data/baseball';
import { tableOn, verdict } from '@/lib/graph-theory/elimination';
import { paintScene } from '@/lib/graph-theory/scenes';
import { segment } from '@/lib/graph-theory/segment';
import { near, venice } from '@/components/GraphTheory/shared/venice';
import { degrees, distances, isConnected, makeGraph, neighbours } from '@/lib/graph-theory/graph';
import { growDiamond, inDiamond, type Domino } from '@/lib/graph-theory/aztec';
import { countTilings, randomTiling } from '@/lib/graph-theory/matching';
import { crossings } from '@/lib/graph-theory/planarity';
import { newcomers } from '@/lib/graph-theory/random';
import { cheapest, roadMap, routeTo } from '@/lib/graph-theory/routes';
import { completePath, knightMoves } from '@/lib/graph-theory/tours';
import { treeFromCode } from '@/lib/graph-theory/trees';
import { makeRandom } from '@/lib/quantum-mechanics/random';

describe('degrees and friends', () => {
  it('keeps every degree when ends are swapped, and never doubles an edge', () => {
    const edges = newcomers(30, 2, true, makeRandom(2));
    const after = makeGraph(30, swapEnds(edges, makeRandom(5), 400));
    expect(after.edges).toHaveLength(edges.length);
    expect(degrees(after)).toEqual(degrees(makeGraph(30, edges)));
  });
  it('finds friends better connected on average, never worse', () => {
    for (let seed = 1; seed < 20; seed++) {
      const g = makeGraph(30, newcomers(30, 2, true, makeRandom(seed)));
      const mean = (2 * g.edges.length) / 30;
      const theirs = friendsOf(g).reduce((s: number, v) => s + (v ?? 0), 0) / 30;
      expect(theirs).toBeGreaterThanOrEqual(mean);
    }
  });
});

describe('mazes and trees', () => {
  it('grows a spanning tree in each of three ways', () => {
    for (const how of ['fair', 'deep', 'broad'] as const) {
      const g = makeGraph(20 * 13, growMaze(20, 13, how, 3));
      expect(g.edges).toHaveLength(20 * 13 - 1);
      expect(isConnected(g)).toBe(true);
    }
  });
  it('has the share of dead ends that theory gives, when every maze is equally likely', () => {
    const at = 8 / Math.PI ** 2 * (1 - 2 / Math.PI);
    let ends = 0;
    for (let seed = 1; seed <= 6; seed++) ends += degrees(makeGraph(10000, growMaze(100, 100, 'fair', seed))).filter((d) => d === 1).length / 60000;
    expect(at).toBeCloseTo(0.2945, 4);
    expect(ends).toBeCloseTo(at, 1.9);
  });
  it('draws trees without a crossing', () => {
    const rand = makeRandom(8);
    for (let k = 0; k < 40; k++) {
      const t = treeFromCode(Array.from({ length: 12 }, () => Math.floor(rand() * 14)));
      expect(crossings(t, roundTree(t))).toHaveLength(0);
    }
  });
});

describe('tours', () => {
  it('rides a knight round boards of even area and home again', () => {
    for (const [w, h] of [[8, 8], [6, 6], [5, 6], [3, 10], [12, 12]]) {
      const adj = knightMoves(w, h);
      const got = completePath(adj, [0, adj[0][0]], { closed: true, limit: 60000 });
      if (typeof got !== 'object') throw new Error(`${w}×${h}: ${got}`);
      expect(new Set(got.path).size).toBe(w * h);
      expect(got.path.slice(0, 2)).toEqual([0, adj[0][0]]);
      got.path.forEach((v, i) => expect(adj[v]).toContain(got.path[(i + 1) % got.path.length]));
    }
  });
  it('knows that boards of odd area, and boards four wide, have no round trip', () => {
    for (const [w, h] of [[5, 5], [3, 5], [4, 5], [4, 4]]) expect(completePath(knightMoves(w, h), [0], { closed: true })).toBe('none');
  });
  it('completes every beginning of five corners on the dodecahedron, as Hamilton promised', () => {
    const adj = neighbours(solidGraph('dodeca'));
    let begun = 0;
    const walk = (p: number[]) => {
      if (p.length === 5) {
        begun++;
        expect(typeof completePath(adj, p, { closed: true })).toBe('object');
      } else for (const v of adj[p[p.length - 1]]) if (!p.includes(v)) walk([...p, v]);
    };
    walk([0]);
    expect(begun).toBe(24);
  });
  it('knows the solids, and that the rhombic dodecahedron has no round trip', () => {
    expect(['dodeca', 'cube', 'icosa', 'rhombic'].map((s) => [solidGraph(s).n, solidGraph(s).edges.length])).toEqual([[20, 30], [8, 12], [12, 30], [14, 24]]);
    expect(completePath(neighbours(solidGraph('rhombic')), [0], { closed: true })).toBe('none');
  });
  it('scatters as many cities as asked for', () => {
    for (let n = 5; n <= 60; n += 5) expect(scatter(n, n)).toHaveLength(n);
  });
});

describe('Venice', () => {
  const city = venice();
  it('has bridges and streets of sensible length, all in one piece', () => {
    expect(city.bridge.filter(Boolean).length).toBeGreaterThan(150);
    expect([...distances(neighbours(makeGraph(city.n, city.edges)), [0])].every((d) => d >= 0)).toBe(true);
  });
  it('gives up metres to save bridges, and never the other way', () => {
    const map = roadMap(city.n, city.edges);
    const [a, b] = [near(city, 12.3208, 45.4407), near(city, 12.3386, 45.4339)];
    let [metres, bridges] = [0, Infinity];
    for (const toll of [0, 50, 150, 400, 1e6]) {
      const links = routeTo(city.edges, cheapest(map, city.metres.map((m, k) => m + (city.bridge[k] ? toll : 0)), a), b)!;
      const m = links.reduce((s, k) => s + city.metres[k], 0);
      const n = links.filter((k) => city.bridge[k]).length;
      expect(m).toBeGreaterThanOrEqual(metres);
      expect(n).toBeLessThanOrEqual(bridges);
      [metres, bridges] = [m, n];
    }
    // The Grand Canal lies between them, so no route does without a bridge.
    expect(bridges).toBeGreaterThan(0);
  });
});

describe('dominoes', () => {
  it('grows proper coverings of the diamond, each equally often', () => {
    const rand = makeRandom(1);
    let d: Domino[] = [];
    for (let n = 1; n <= 30; n++) {
      d = growDiamond(n - 1, d, rand);
      expect(d).toHaveLength(n * (n + 1));
      const cells = new Set(d.flatMap(({ x, y, way }) => [`${x},${y}`, way % 2 ? `${x},${y + 1}` : `${x + 1},${y}`]));
      expect(cells.size).toBe(2 * n * (n + 1));
      expect([...cells].every((c) => inDiamond(n, ...(c.split(',').map(Number) as [number, number])))).toBe(true);
    }
    const seen = new Map<string, number>();
    for (let k = 0; k < 8000; k++) {
      const two = growDiamond(1, growDiamond(0, [], rand), rand);
      const key = two.map(({ x, y, way }) => `${x},${y},${way % 2}`).sort().join(' ');
      seen.set(key, (seen.get(key) ?? 0) + 1);
    }
    expect(seen.size).toBe(8);
    for (const c of seen.values()) expect(Math.abs(c - 1000)).toBeLessThan(150);
  });
  it('agrees with the row by row count of the diamond', () => {
    for (let n = 1; n <= 4; n++) {
      const open = Array.from({ length: 4 * n * n }, (_, i) => inDiamond(n, (i % (2 * n)) - n, Math.floor(i / (2 * n)) - n));
      expect(countTilings(2 * n, open)).toBe(BigInt(2) ** BigInt((n * (n + 1)) / 2));
    }
  });
  it('picks coverings of a small board fairly, and says when there are none', () => {
    const open = Array(12).fill(true);
    open[5] = open[6] = false;
    const ways = Number(countTilings(4, open));
    const rand = makeRandom(4);
    const seen = new Map<string, number>();
    for (let k = 0; k < 3000; k++) {
      const t = randomTiling(4, open, rand)!;
      expect(new Set(t.flat()).size).toBe(10);
      expect(t.flat().every((v) => open[v])).toBe(true);
      expect(t.every(([a, b]) => b - a === 4 || (b - a === 1 && a % 4 < 3))).toBe(true);
      seen.set(String(t), (seen.get(String(t)) ?? 0) + 1);
    }
    expect(seen.size).toBe(ways);
    for (const c of seen.values()) expect(Math.abs(c - 3000 / ways)).toBeLessThan(250);
    expect(randomTiling(3, Array(9).fill(true), rand)).toBeNull();
    expect(randomTiling(3, Array(12).fill(true), rand)).toHaveLength(6);
  });
});

describe('cuts at work', () => {
  it('finds each painted subject from the sample strokes', () => {
    for (const [scene, most] of [['fish', 110], ['toadstool', 130], ['moon', 40]] as const) {
      const { inside } = segment(smallPicture(scene), sample(scene), 1.5)!;
      const { subject } = paintScene(scene, 132, 88);
      expect(subject.reduce((s, v, i) => s + (v !== inside[i] ? 1 : 0), 0)).toBeLessThan(most);
    }
  });
  it('knows a team is out no later than the totals do, and gives the dates told in the lesson', () => {
    RACES.forEach((race, r) => race.teams.forEach((_, x) => {
      const { plain, flow } = outSince(r, x);
      if (plain !== null) expect(flow).toBeLessThanOrEqual(plain);
    }));
    const colorado = outSince(0, 4);
    expect([colorado.flow, colorado.plain].map((d) => tableOn(RACES[0], d!).date)).toEqual(['9/8', '9/17']);
  });
  it('shares out every game, keeping rivals below the line whenever that is possible', () => {
    RACES.forEach((race, r) => {
      for (const day of [0, 10, 20]) race.teams.forEach((_, x) => {
        const { table } = tableOn(RACES[r], day);
        const won = shareOut(table, x);
        const v = verdict(table, x);
        let over = 0;
        race.teams.forEach((_, i) => {
          if (i === x) return;
          race.teams.forEach((_, j) => j !== x && expect(won[i][j] + won[j][i]).toBe(table.against[i][j]));
          expect(won[i].every((g) => g >= 0)).toBe(true);
          if (table.wins[i] + won[i].reduce((a, b) => a + b, 0) > v.best) over++;
        });
        expect(over > 0).toBe(v.out);
      });
    });
  });
});
