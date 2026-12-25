import { describe, expect, it } from 'vitest';
import { story } from '@/components/GraphTheory/RandomGraphs/OneEdgeAtATime';
import { begun } from '@/components/GraphTheory/RandomGraphs/SuddenChange';
import { joinUp, pairs } from '@/components/GraphTheory/RandomGraphs/TheGiant';
import { components, degrees, girth, makeGraph } from '@/lib/graph-theory/graph';
import { isPlanar } from '@/lib/graph-theory/planarity';
import { giantShare } from '@/lib/graph-theory/random';
import { growing, inTheLimit, onsets, scaleOf } from '@/lib/graph-theory/thresholds';
import { makeRandom } from '@/lib/quantum-mechanics/random';

describe('the giant', () => {
  it('has the predicted share, and stays small below one link each', () => {
    const n = 100000;
    const list = pairs(n, 1);
    for (const c of [1.5, 2, 4]) expect(Math.abs(joinUp(n, list, (c * n) / 2).largest / n - giantShare(c))).toBeLessThan(0.012);
    expect(joinUp(n, list, 0.4 * n).largest).toBeLessThan(400);
    const s = joinUp(n, list, n).sizes();
    expect(s.reduce((a, b) => a + b, 0)).toBe(n);
    expect(s[1]).toBeLessThan(60);
  });
});

describe('the story of one graph', () => {
  it('names each event at the edge where it happens', () => {
    for (const seed of [2, 3, 4, 5]) {
      const { edges, events } = story(80, seed);
      const at = Object.fromEntries(events.map((e) => [e.name, e.at]));
      const upTo = (k: number) => makeGraph(80, edges.slice(0, k));
      const has: Record<string, (k: number) => boolean> = {
        'first cycle': (k) => girth(upTo(k)) < Infinity && girth(upTo(k)) > 0,
        'first triangle': (k) => girth(upTo(k)) === 3,
        'over half in one piece': (k) => Math.max(...components(upTo(k)).sizes) > 40,
        crossings: (k) => !isPlanar(upTo(k)),
        'nobody alone': (k) => Math.min(...degrees(upTo(k))) > 0,
        'one piece': (k) => components(upTo(k)).count === 1,
      };
      for (const [name, test] of Object.entries(has)) {
        expect(at[name], name).toBeGreaterThan(0);
        expect([test(at[name] - 1), test(at[name])], name).toEqual([false, true]);
      }
    }
  });
});

describe('onsets', () => {
  it('agree with looking at the graph itself', () => {
    for (let seed = 1; seed < 25; seed++) {
      const n = 4 + (seed % 9);
      const o = onsets(n, makeRandom(seed));
      // The same numbers in the same order.
      const rand = makeRandom(seed);
      const w: [number, number, number][] = [];
      for (let a = 0; a < n; a++) for (let b = 0; b < a; b++) w.push([a, b, Math.fround(rand())]);
      const graph = (p: number) => makeGraph(n, w.filter((e) => e[2] <= p));
      const four = (p: number) => {
        const has = new Set(graph(p).edges.map(String));
        for (let a = 0; a < n; a++) for (let b = 0; b < a; b++) for (let c = 0; c < b; c++) for (let d = 0; d < c; d++) if ([[d, c], [d, b], [d, a], [c, b], [c, a], [b, a]].every((e) => has.has(String(e)))) return true;
        return false;
      };
      const before = (p: number) => p - 1e-7;
      for (const [p, test] of [
        [o.joined, (q: number) => components(graph(q)).count === 1],
        [o.nobodyAlone, (q: number) => Math.min(...degrees(graph(q))) > 0],
        [o.triangle, (q: number) => girth(graph(q)) === 3],
        [o.four, four],
      ] as const) expect([test(before(p)), test(p)]).toEqual([false, true]);
    }
  });

  it('begin where the first example of them appears in a growing graph', () => {
    for (let seed = 1; seed < 40; seed++) {
      const n = 4 + (seed % 20);
      const o = onsets(n, makeRandom(seed));
      const g = growing(n, 1, makeRandom(seed));
      expect(g.edges.length).toBe((n * (n - 1)) / 2);
      for (const [first, p] of [[g.triangle!, o.triangle], [g.four!, o.four]] as const) {
        expect(first.from).toBeCloseTo(p, 6);
        const has = new Set(g.edges.filter((_, k) => g.from[k] <= Math.fround(first.from)).map(([a, b]) => `${a},${b}`));
        for (const a of first.who) for (const b of first.who) if (a > b) expect(has.has(`${a},${b}`)).toBe(true);
      }
    }
  });

  it('come near the limit', () => {
    const rand = makeRandom(9);
    const all = Array.from({ length: 250 }, () => onsets(150, rand));
    const share = (what: 'triangle' | 'four' | 'joined', c: number) => begun(all.map((o) => o[what] / scaleOf(what, 150)).sort((a, b) => a - b), c);
    for (const c of [1, 1.8, 2.5]) expect(Math.abs(share('triangle', c) - inTheLimit('triangle', c))).toBeLessThan(0.11);
    expect(Math.abs(share('four', 1.6) - inTheLimit('four', 1.6))).toBeLessThan(0.2);
    expect(share('joined', 0.6)).toBeLessThan(0.1);
    expect(share('joined', 2)).toBeGreaterThan(0.95);
    expect(all.filter((o) => o.joined === o.nobodyAlone).length).toBeGreaterThan(200);
    expect(all.every((o) => o.joined >= o.nobodyAlone && o.four >= o.triangle)).toBe(true);
  });
});
