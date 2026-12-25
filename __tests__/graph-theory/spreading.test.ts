import { describe, expect, it } from 'vitest';
import { degrees, makeGraph, neighbours } from '@/lib/graph-theory/graph';
import { crossedFrom, pieces, randomNet } from '@/lib/graph-theory/percolation';
import { giantShare, gnp, newcomers, regular } from '@/lib/graph-theory/random';
import { largeShare, reach, threshold } from '@/lib/graph-theory/spreading';
import { makeRandom } from '@/lib/quantum-mechanics/random';

describe('outbreaks', () => {
  it('reach the predicted share with the predicted chance', () => {
    const n = 5000;
    for (const g of [makeGraph(n, gnp(n, 4 / n, makeRandom(4))), regular(n, 4, makeRandom(4)), makeGraph(n, newcomers(n, 2, true, makeRandom(4)))]) {
      const adj = neighbours(g);
      const d = degrees(g);
      const rand = makeRandom(1);
      for (const t of [0.45, 0.7]) {
        const runs = Array.from({ length: 1200 }, () => reach(adj, t, Math.floor(rand() * n), rand) / n);
        const large = runs.filter((r) => r > 0.02);
        expect(Math.abs(large.length / 1200 - largeShare(d, t))).toBeLessThan(0.075);
        expect(Math.abs(large.reduce((a, b) => a + b, 0) / large.length - largeShare(d, t))).toBeLessThan(0.06);
      }
      const low = threshold(d) * 0.7;
      expect(largeShare(d, low)).toBeLessThan(1e-3);
      expect(largeShare(d, threshold(d) * 1.3)).toBeGreaterThan(0.01);
    }
  });
  it('agree with the giant of a random graph', () => {
    // Links that are numbered by chance and kept with chance t give a random graph with t times the links.
    const d = degrees(makeGraph(200000, gnp(200000, 4 / 200000, makeRandom(2))));
    expect(Math.abs(largeShare(d, 0.5) - giantShare(2))).toBeLessThan(0.01);
    expect(threshold(d)).toBeCloseTo(0.25, 2);
    expect(largeShare([0, 0], 0.5)).toBe(0);
  });
});

describe('percolation', () => {
  it('says from which p on a net can be crossed', () => {
    const rand = makeRandom(3);
    for (let k = 0; k < 60; k++) {
      const net = randomNet(2 + (k % 9), rand);
      const p = crossedFrom(net);
      expect(pieces(net, p).across.size).toBe(0);
      expect(pieces(net, p + 1e-6).across.size).toBeGreaterThan(0);
    }
  });
  it('is a fair game at one half: exactly, for two rows and three columns', () => {
    // Two rows and three columns have seven links; try every way of opening them.
    let crossed = 0;
    for (let s = 0; s < 1 << 7; s++) {
      const open = (i: number) => ((s >> i) & 1 ? 0 : 1);
      const net = { n: 2, right: Float32Array.from([open(0), open(1), 2, open(2), open(3), 2]), down: Float32Array.from([open(4), open(5), open(6), 2, 2, 2]) };
      if (pieces(net, 0.5).across.size) crossed++;
    }
    expect(crossed).toBe(64);
  });
  it('changes near one half in large nets, and more sharply', () => {
    const rand = makeRandom(5);
    const spread = (n: number) => {
      const all = Array.from({ length: 150 }, () => crossedFrom(randomNet(n, rand))).sort((a, b) => a - b);
      expect(Math.abs(all[75] - 0.5)).toBeLessThan(0.03);
      return all[135] - all[15];
    };
    expect(spread(40)).toBeLessThan(0.6 * spread(8));
  });
});
