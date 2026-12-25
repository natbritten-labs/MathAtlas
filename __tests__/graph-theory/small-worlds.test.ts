import { describe, expect, it } from 'vitest';
import { meanSteps } from '@/components/GraphTheory/SmallWorlds/PassTheLetter';
import { tail } from '@/components/GraphTheory/SmallWorlds/ScaleFreeDemo';
import { degrees, makeGraph } from '@/lib/graph-theory/graph';
import { newcomers, smallWorld } from '@/lib/graph-theory/random';
import { makeRandom } from '@/lib/quantum-mechanics/random';

describe('small worlds and hubs', () => {
  it('moves the same links and more as the chance grows', () => {
    const local = ([a, b]: readonly number[]) => Math.min(b - a, 200 - b + a) <= 4;
    let before = new Set<string>();
    for (const p of [0, 0.01, 0.05, 0.2, 0.6]) {
      const g = smallWorld(200, 4, p, makeRandom(4));
      expect(g.edges).toHaveLength(800);
      const long = new Set(g.edges.filter((e) => !local(e)).map(String));
      expect(long.size).toBeGreaterThanOrEqual(before.size);
      if (p <= 0.05) before.forEach((e) => expect(long.has(e)).toBe(true));
      before = long;
    }
  });

  it('predicts how many vertices have many links under both rules', () => {
    const n = 40000;
    for (const byLinks of [true, false]) {
      const d = degrees(makeGraph(n, newcomers(n, 2, byLinks, makeRandom(3))));
      for (const k of [3, 5, 8, 12]) {
        const share = d.filter((x) => x >= k).length / n;
        expect(share / tail(byLinks, k)).toBeGreaterThan(0.85);
        expect(share / tail(byLinks, k)).toBeLessThan(1.15);
      }
    }
    // The tail is the sum of the shares in the theorem.
    for (const k of [2, 5, 20]) {
      let sum = 0;
      for (let j = k; j < 200000; j++) sum += 12 / (j * (j + 1) * (j + 2));
      expect(sum).toBeCloseTo(tail(true, k), 8);
    }
  });

  it('delivers letters fastest in between', () => {
    const at = (r: number) => meanSteps(300, r, 500, 2);
    const [none, good, two, four] = [0, 1.5, 2, 4].map(at);
    expect(good).toBeLessThan(none);
    expect(two).toBeLessThan(none + 3);
    expect(four).toBeGreaterThan(3 * two);
    const tiny = [0, 1, 1.5, 2, 3].map((r) => meanSteps(30, r, 700, 5));
    expect(Math.max(...tiny)).toBeLessThan(20);
  });
});
