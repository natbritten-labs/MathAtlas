import { describe, expect, it } from 'vitest';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { components, degrees, makeGraph, neighbours, unpackEdges, type Graph } from '@/lib/graph-theory/graph';
import { adjacencyMatrix, eigen, resistance, voltages } from '@/lib/graph-theory/spectral';
import { conductance, farApart, lazyStep, normalisedSpectrum, settled, sweepCut, worstBottleneck } from '@/lib/graph-theory/walks';
import { farFriends, giantShare, gnp, Merger, newcomers, passLetter, regular, smallWorld } from '@/lib/graph-theory/random';
import { attack, betweenness, byLinksLeft, communities, meanDistance, modularity } from '@/lib/graph-theory/networks';
import { finalSize, outbreak, protect, spread, threshold } from '@/lib/graph-theory/spreading';
import { ForceLayout } from '@/lib/graph-theory/layout';
import { REST, segment, SUBJECT } from '@/lib/graph-theory/segment';
import { tableOn, verdict, type Table } from '@/lib/graph-theory/elimination';
import { countSpanningTrees, laplacian, listSpanningTrees } from '@/lib/graph-theory/trees';
import { clustering } from '@/lib/graph-theory/connectivity';
import { RACES } from '@/lib/graph-theory/data/baseball';
import { AIRPORTS, ROUTES } from '@/lib/graph-theory/data/airports';
import { NEURONS, SYNAPSES } from '@/lib/graph-theory/data/worm';
import { BRIDGE_NAMES, JUNCTIONS, STREETS } from '@/lib/graph-theory/data/venice';
import * as P from '@/lib/graph-theory/presets';

const random = (n: number, m: number, rand: () => number) => makeGraph(n, Array.from({ length: m }, () => [Math.floor(rand() * n), Math.floor(rand() * n)]));
const samples = (count: number, seed: number, n: number, m: number): Graph[] => {
  const rand = makeRandom(seed);
  return Array.from({ length: count }, () => random(3 + Math.floor(rand() * (n - 2)), 2 + Math.floor(rand() * m), rand));
};

describe('spectra', () => {
  it('match closed forms, and each vector satisfies its equation', () => {
    const c = eigen(laplacian(P.cycle(9).graph)).values;
    const want = Array.from({ length: 9 }, (_, k) => 2 - 2 * Math.cos((2 * Math.PI * k) / 9)).sort((a, b) => a - b);
    c.forEach((v, i) => expect(v).toBeCloseTo(want[i], 9));
    expect(eigen(adjacencyMatrix(P.petersen().graph)).values.map((v) => Math.round(v))).toEqual([-2, -2, -2, -2, 1, 1, 1, 1, 1, 3]);
    for (const g of samples(20, 2, 12, 24)) {
      const L = laplacian(g);
      const { values, vectors } = eigen(L);
      values.forEach((l, k) => L.forEach((r, i) => expect(r.reduce((s, x, j) => s + x * vectors[k][j], 0)).toBeCloseTo(l * vectors[k][i], 8)));
      expect(values.filter((v) => Math.abs(v) < 1e-9)).toHaveLength(components(g).count);
      if (components(g).count === 1) expect(values.slice(1).reduce((p, v) => p * v, 1 / g.n) / Number(countSpanningTrees(g))).toBeCloseTo(1, 8);
    }
  });
  it('resistance is the share of spanning trees through an edge, and adds up to n − 1', () => {
    for (const g of [P.wheel(6).graph, P.hypercube(3).graph, P.moserSpindle().graph]) {
      const trees = listSpanningTrees(g, 1e6);
      g.edges.forEach(([a, b], k) => expect(resistance(g, a, b)).toBeCloseTo(trees.filter((t) => t.includes(k)).length / trees.length, 8));
      expect(g.edges.reduce((s, [a, b]) => s + resistance(g, a, b), 0)).toBeCloseTo(g.n - 1, 8);
    }
    expect(resistance(P.path(5).graph, 0, 4)).toBeCloseTo(4, 9);
    expect(voltages(makeGraph(4, [[0, 1], [2, 3]]), 0, 2)).toBeNull();
  });
});

describe('walks', () => {
  it('settle to the degrees at the rate the spectrum gives', () => {
    const g = P.hypercube(3).graph;
    const { values } = normalisedSpectrum(g);
    expect(values[1]).toBeCloseTo(2 / 3, 9);
    let p: Float64Array = Float64Array.from({ length: 8 }, (_, i) => (i ? 0 : 1));
    const pi = settled(g);
    let before = farApart(p, pi);
    for (let t = 0; t < 40; t++) {
      p = lazyStep(neighbours(g), p);
      const now = farApart(p, pi);
      expect(now).toBeLessThanOrEqual(before + 1e-15);
      if (t > 20) expect(now / before).toBeCloseTo(1 - values[1] / 2, 3);
      before = now;
    }
    expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
  });
  it('Cheeger: the worst bottleneck lies between half the gap and the root of twice the gap', () => {
    for (const g of [...samples(40, 5, 11, 26), P.petersen().graph, P.cycle(12).graph]) {
      if (components(g).count > 1) continue;
      const gap = normalisedSpectrum(g).values[1];
      const { ratio, inside } = worstBottleneck(g);
      expect(conductance(g, inside).ratio).toBeCloseTo(ratio, 12);
      expect(ratio).toBeGreaterThanOrEqual(gap / 2 - 1e-9);
      expect(ratio).toBeLessThanOrEqual(Math.sqrt(2 * gap) + 1e-9);
      const sweep = sweepCut(g).ratio;
      expect(sweep).toBeGreaterThanOrEqual(ratio - 1e-9);
      expect(sweep).toBeLessThanOrEqual(Math.sqrt(2 * gap) + 1e-9);
    }
  });
});

describe('random graphs', () => {
  it('have the expected number of edges, and a giant of the predicted size', () => {
    const rand = makeRandom(8);
    const n = 100000;
    for (const c of [0.5, 1.5, 3]) {
      const edges = gnp(n, c / n, rand);
      expect(Math.abs(edges.length - (c * n) / 2)).toBeLessThan(5 * Math.sqrt((c * n) / 2));
      const m = new Merger(n);
      for (const [a, b] of edges) m.join(a, b);
      expect(m.largest / n).toBeCloseTo(giantShare(c), c > 1 ? 1.7 : 2);
      expect(m.sizes().length).toBe(m.count);
    }
    expect(giantShare(2)).toBeCloseTo(0.7968, 4);
    expect(gnp(50, 0, rand)).toEqual([]);
    expect(gnp(20, 1, rand)).toHaveLength(190);
    expect(new Set(gnp(60, 0.5, rand).map(String)).size).toBeGreaterThan(700);
  });
  it('small worlds keep their links and lose their length', () => {
    const rand = makeRandom(1);
    const [ring, mixed] = [smallWorld(400, 4, 0, rand), smallWorld(400, 4, 0.05, rand)];
    expect([ring.edges.length, mixed.edges.length]).toEqual([1600, 1600]);
    expect(clustering(ring).average).toBeCloseTo((3 * 3) / (2 * 7), 9);
    expect(meanDistance(mixed)).toBeLessThan(meanDistance(ring) / 3);
    expect(clustering(mixed).average).toBeGreaterThan(0.75 * clustering(ring).average);
  });
  it('newcomers who prefer the well connected make hubs', () => {
    const rand = makeRandom(4);
    const top = (byLinks: boolean) => Math.max(...degrees(makeGraph(5000, newcomers(5000, 2, byLinks, rand))));
    expect(top(true)).toBeGreaterThan(3 * top(false));
    expect(newcomers(5000, 2, true, rand)).toHaveLength(3 + 2 * 4997);
  });
  it('regular graphs are regular', () => {
    const rand = makeRandom(3);
    for (const [n, d] of [[10, 3], [40, 3], [60, 4], [200, 3]]) expect(new Set(degrees(regular(n, d, rand)))).toEqual(new Set([d]));
    expect(() => regular(5, 3, rand)).toThrow();
  });
  it('letters always arrive, soonest when far friends thin out as the square of distance', () => {
    const n = 100;
    const mean = (r: number) => {
      const rand = makeRandom(5);
      const far = farFriends(n, r, rand);
      let total = 0;
      for (let k = 0; k < 400; k++) {
        const [a, b] = [Math.floor(rand() * n * n), Math.floor(rand() * n * n)];
        const way = passLetter(n, far, a, b);
        expect(way.at(-1)).toBe(b);
        total += way.length - 1;
      }
      return total / 400;
    };
    expect(mean(2)).toBeLessThan(mean(4) * 0.6);
  });
});

describe('measures', () => {
  it('betweenness agrees with listing every shortest route', () => {
    for (const g of samples(40, 12, 8, 14)) {
      const adj = neighbours(g);
      const want = new Float64Array(g.n);
      const wantEdge = new Float64Array(g.edges.length);
      for (let s = 0; s < g.n; s++) {
        for (let t = s + 1; t < g.n; t++) {
          let routes = [[s]];
          while (routes.length && !routes.some((r) => r.at(-1) === t) && routes[0].length <= g.n) routes = routes.flatMap((r) => adj[r.at(-1)!].filter((w) => !r.includes(w)).map((w) => [...r, w]));
          const found = routes.filter((r) => r.at(-1) === t);
          for (const r of found) {
            r.slice(1, -1).forEach((v) => (want[v] += 1 / found.length));
            r.slice(1).forEach((v, i) => (wantEdge[g.edges.findIndex((e) => e.includes(v) && e.includes(r[i]))] += 1 / found.length));
          }
        }
      }
      for (const b of [betweenness(g), betweenness(g, g.edges.map(() => 3))]) {
        b.vertex.forEach((v, i) => expect(v).toBeCloseTo(want[i], 9));
        b.edge.forEach((v, i) => expect(v).toBeCloseTo(wantEdge[i], 9));
      }
    }
  });
  it('an attack run backwards gives the sizes of the pieces left', () => {
    for (const g of samples(20, 3, 12, 18)) {
      const order = byLinksLeft(g);
      const sizes = attack(g, order);
      expect(sizes).toHaveLength(g.n + 1);
      for (let k = 0; k <= g.n; k++) {
        const gone = new Set(order.slice(0, k));
        const h = components(makeGraph(g.n, g.edges.filter(([a, b]) => !gone.has(a) && !gone.has(b))));
        expect(sizes[k]).toBe(k === g.n ? 0 : Math.max(...h.sizes));
      }
    }
  });
  it('finds planted groups', () => {
    const rand = makeRandom(2);
    const edges = Array.from({ length: 60 * 59 / 2 }, () => 0).flatMap((_, k) => {
      const a = Math.floor((1 + Math.sqrt(1 + 8 * k)) / 2);
      const b = k - (a * (a - 1)) / 2;
      return rand() < (a % 3 === b % 3 ? 0.5 : 0.02) ? [[b, a] as [number, number]] : [];
    });
    const group = communities(60, edges, rand);
    expect(new Set(group).size).toBe(3);
    expect(modularity(60, edges, group)).toBeGreaterThan(0.5);
    for (let v = 3; v < 60; v++) expect(group[v]).toBe(group[v % 3]);
  });
});

describe('spreading', () => {
  it('running it in time and all at once give the same mean size', () => {
    const rand = makeRandom(9);
    const g = regular(200, 4, rand);
    const adj = neighbours(g);
    const N = 400;
    let [a, b] = [0, 0];
    for (let k = 0; k < N; k++) {
      const o = outbreak(200, [k % 200]);
      while (o.ill) spread(o, adj, 0.8, 0.5, rand);
      expect(o.state.filter((s) => s === 2).length).toBe(o.everIll);
      expect(o.passed.reduce((s, v) => s + v, 0)).toBe(o.everIll - 1);
      a += o.everIll / N;
      b += finalSize(adj, 0.8, [k % 200], new Set(), rand) / N;
    }
    expect(Math.abs(a - b)).toBeLessThan(16);
  });
  it('protecting hubs, or friends, beats protecting at random in a network with hubs', () => {
    const rand = makeRandom(1);
    const g = makeGraph(2000, newcomers(2000, 2, true, rand));
    const adj = neighbours(g);
    const mean = (rule: 'random' | 'friend' | 'hubs') => {
      let total = 0;
      for (let k = 0; k < 60; k++) {
        const shield = new Set(protect(g, 200, rule, rand));
        expect(shield.size).toBe(200);
        total += finalSize(adj, 1, [Math.floor(rand() * 2000)], shield, rand);
      }
      return total;
    };
    expect(mean('friend')).toBeLessThan(0.75 * mean('random'));
    expect(mean('hubs')).toBeLessThan(mean('friend'));
    expect(threshold([3, 3, 3])).toBeCloseTo(0.5);
    expect(threshold([1, 1])).toBe(Infinity);
  });
});

describe('layout', () => {
  it('the tree gives nearly the exact forces, and the exact ones when nothing is lumped', () => {
    const rand = makeRandom(7);
    const f = new ForceLayout(400, [], rand);
    const size = f.prepare();
    for (let i = 0; i < 400; i += 17) {
      let [x, y] = [0, 0];
      for (let j = 0; j < 400; j++) {
        if (i === j) continue;
        const [dx, dy] = [f.x[i] - f.x[j], f.y[i] - f.y[j]];
        x += dx / (dx * dx + dy * dy + 0.02);
        y += dy / (dx * dx + dy * dy + 0.02);
      }
      const exact = f.push(i, size, 0);
      expect(Math.hypot(exact[0] - x, exact[1] - y)).toBeLessThan(1e-2 * (1 + Math.hypot(x, y)));
      const quick = f.push(i, size, 0.9);
      expect(Math.hypot(quick[0] - x, quick[1] - y)).toBeLessThan(0.15 * (3 + Math.hypot(x, y)));
    }
  });
  it('settles, stays finite with coinciding points, and brings neighbours together', () => {
    const g = P.grid(12, 12).graph;
    const f = new ForceLayout(g.n, g.edges, makeRandom(2));
    for (let k = 0; k < 400; k++) f.step();
    const len = (a: number, b: number) => Math.hypot(f.x[a] - f.x[b], f.y[a] - f.y[b]);
    const edge = g.edges.reduce((s, [a, b]) => s + len(a, b), 0) / g.edges.length;
    expect(len(0, 143)).toBeGreaterThan(4 * edge);
    const heap = new ForceLayout(50, [[0, 1]], () => 0.5);
    for (let k = 0; k < 30; k++) heap.step();
    expect([...heap.x, ...heap.y].every(Number.isFinite)).toBe(true);
  });
});

describe('cutting a picture', () => {
  it('finds a noisy disc from two strokes', () => {
    const rand = makeRandom(5);
    const [w, h] = [48, 36];
    const inDisc = (i: number) => Math.hypot((i % w) - 24, Math.floor(i / w) - 18) < 11;
    const rgb = Float32Array.from({ length: 3 * w * h }, (_, k) => (inDisc(Math.floor(k / 3)) ? 0.7 : 0.3) + 0.25 * (rand() - 0.5));
    const marks = new Uint8Array(w * h);
    for (let x = 18; x < 30; x++) marks[18 * w + x] = SUBJECT;
    for (let x = 0; x < w; x++) marks[w + x] = REST;
    const { inside } = segment({ width: w, height: h, rgb }, marks, 1.5)!;
    let wrong = 0;
    for (let i = 0; i < w * h; i++) if ((inside[i] === 1) !== inDisc(i)) wrong++;
    expect(wrong).toBeLessThan(15);
    expect(segment({ width: w, height: h, rgb }, new Uint8Array(w * h), 1)).toBeNull();
  });
});

describe('races', () => {
  it('settles small tables as trying every result does', () => {
    const rand = makeRandom(6);
    let outs = 0;
    for (let k = 0; k < 150; k++) {
      const n = 4;
      const against = Array.from({ length: n }, () => new Array<number>(n).fill(0));
      for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) against[i][j] = against[j][i] = Math.floor(rand() * 3);
      const wins = Array.from({ length: n }, () => Math.floor(rand() * 5));
      const t: Table = { teams: ['a', 'b', 'c', 'd'], wins, against, left: against.map((r) => r.reduce((a, b) => a + b, 0)) };
      const games = against.flatMap((r, i) => r.flatMap((c, j) => (i < j && i !== 0 ? Array.from({ length: c }, () => [i, j]) : [])));
      const best = wins[0] + t.left[0];
      let can = false;
      for (let s = 0; s < 1 << games.length && !can; s++) {
        const w = [...wins];
        games.forEach(([i, j], g) => w[(s >> g) & 1 ? i : j]++);
        can = w.slice(1).every((x) => x <= best);
      }
      const v = verdict(t, 0);
      expect(v.out).toBe(!can);
      if (v.out) {
        outs++;
        expect(v.average).toBeGreaterThan(best);
      } else for (let i = 1; i < n; i++) expect(wins[i] + v.results![i].reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(best);
    }
    expect(outs).toBeGreaterThan(20);
  });
  it('Colorado was out on 8 September 2001, nine days before the usual count shows it', () => {
    const race = RACES[0];
    const x = race.teams.indexOf('Colorado');
    let [flow, usual] = ['', ''];
    for (let d = 0; d < tableOn(race, 0).days; d++) {
      const { table, date } = tableOn(race, d);
      const v = verdict(table, x);
      if (v.out && !flow) flow = date;
      if (Math.max(...table.wins) > v.best && !usual) usual = date;
    }
    expect([flow, usual]).toEqual(['9/8', '9/17']);
    // Final standings of 2001.
    expect(tableOn(race, 999).table.wins).toEqual([92, 90, 86, 79, 73]);
  });
});

describe('the data', () => {
  it('has the sizes its notes state, in one piece each', () => {
    for (const [text, n, m] of [[ROUTES, 998, null], [SYNAPSES, 179, 1628], [STREETS, 2260, 3262]] as const) {
      const g = unpackEdges(text);
      expect(g.n).toBe(n);
      if (m) expect(g.edges).toHaveLength(m);
      expect(components(makeGraph(g.n, g.edges)).count).toBe(1);
    }
    expect(AIRPORTS.split(';')).toHaveLength(998);
    expect(NEURONS.split(' ')).toHaveLength(179);
    expect(JUNCTIONS.split(' ')).toHaveLength(2260);
    const streets = unpackEdges(STREETS);
    const named = BRIDGE_NAMES.split(';').map((s) => s.split(':')[0].split('-').map((v) => parseInt(v, 36)));
    for (const [a, b] of named) {
      const k = streets.edges.findIndex(([p, q]) => p === Math.min(a, b) && q === Math.max(a, b));
      expect(streets.values[k][0] % 2).toBe(1);
    }
  });
});
