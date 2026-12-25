import { describe, expect, it } from 'vitest';
import { forgetting } from '@/components/GraphTheory/Expanders/ForgetfulWalk';
import { seenFrom } from '@/components/GraphTheory/Expanders/RoomToGrow';
import { byInverse, growth, honeycomb, secondLargest } from '@/lib/graph-theory/expanders';
import { makeGraph, neighbours, isConnected } from '@/lib/graph-theory/graph';
import * as P from '@/lib/graph-theory/presets';
import { gnp, regular } from '@/lib/graph-theory/random';
import { adjacencyMatrix, eigen } from '@/lib/graph-theory/spectral';
import { conductance, normalisedSpectrum, sweepCut, worstBottleneck } from '@/lib/graph-theory/walks';
import { makeRandom } from '@/lib/quantum-mechanics/random';

describe('expanders', () => {
  it('links go both ways, with three for everyone', () => {
    for (const links of [honeycomb(8, 6), byInverse(101), byInverse(1009), neighbours(regular(1000, 3, makeRandom(6)))]) {
      links.forEach((l, v) => {
        expect(l.length).toBe(3);
        l.forEach((w) => expect(links[w]).toContain(v));
      });
    }
    byInverse(101).forEach(([, , y], x) => expect((x * y) % 101).toBe(x ? 1 : 0));
    expect(byInverse(1009).flatMap((l, v) => (l.includes(v) ? [v] : []))).toEqual([0, 1, 1008]);
  });

  it('finds the second eigenvalue that the full spectrum has', () => {
    const g = regular(60, 3, makeRandom(2));
    const all = eigen(adjacencyMatrix(g)).values;
    expect(secondLargest(neighbours(g), 3)).toBeCloseTo(all[58], 5);
    // For the honeycomb with no border the eigenvalues are known.
    const [w, h] = [12, 8];
    const M = Array.from({ length: w * h }, () => new Array<number>(w * h).fill(0));
    honeycomb(w, h).forEach((l, v) => l.forEach((u) => M[v][u]++));
    const exact = eigen(M).values;
    expect(secondLargest(honeycomb(w, h), 3)).toBeCloseTo(exact[w * h - 2], 5);
  });

  it('spreads faster by chance and by the rule than in a honeycomb', () => {
    const [chance, rule, comb] = [neighbours(regular(1000, 3, makeRandom(6))), byInverse(1009), honeycomb(40, 24)];
    expect(secondLargest(comb, 3)).toBeGreaterThan(2.95);
    expect(secondLargest(rule, 3)).toBeLessThan(2.95);
    expect(secondLargest(chance, 3)).toBeLessThan(2.9);
    expect(growth(chance, 5).length).toBeLessThan(growth(comb, 5).length);
    expect(growth(chance, 5).at(-1)).toBe(1000);
    const seen = seenFrom(rule, 5);
    expect(seen.most).toBe(growth(rule, 5).length - 1);
    expect(seen.angle.every((a) => a >= 0 && a <= 2 * Math.PI + 1e-9)).toBe(true);
  });

  it('obeys the inequality of Cheeger, and the sweep finds a cut within it', () => {
    const rand = makeRandom(5);
    for (let k = 0; k < 40; k++) {
      const g = makeGraph(10, gnp(10, 0.35, rand));
      if (!isConnected(g)) continue;
      const mu = normalisedSpectrum(g).values[1];
      const h = worstBottleneck(g).ratio;
      const s = sweepCut(g);
      expect(h).toBeGreaterThanOrEqual(mu / 2 - 1e-9);
      expect(h).toBeLessThanOrEqual(Math.sqrt(2 * mu) + 1e-9);
      expect(s.ratio).toBeGreaterThanOrEqual(h - 1e-9);
      expect(s.ratio).toBeLessThanOrEqual(Math.sqrt(2 * mu) + 1e-9);
      expect(conductance(g, s.inside).ratio).toBeCloseTo(s.ratio, 12);
    }
  });

  it('forgets at the speed of the second eigenvalue', () => {
    for (const [k, g] of [['ring', P.cycle(64).graph], ['net', P.grid(8, 8).graph], ['chance', regular(64, 4, makeRandom(3))]] as const) {
      const d = forgetting(k, 0);
      expect(d.every((v, i) => !i || v <= d[i - 1] + 1e-12)).toBe(true);
      const at = k === 'ring' ? 390 : k === 'net' ? 200 : 60;
      expect(d[at + 1] / d[at]).toBeCloseTo(1 - normalisedSpectrum(g).values[1] / 2, 2);
    }
    const first = (k: Parameters<typeof forgetting>[0]) => forgetting(k, 0).findIndex((v) => v < 0.01);
    expect(first('chance')).toBeLessThan(first('net'));
    expect(first('ring')).toBe(-1);
    expect(first('crowds')).toBe(-1);
  });
});
