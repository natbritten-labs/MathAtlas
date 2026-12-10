import { describe, expect, it } from 'vitest';
import { parseKnotInfoHomfly } from '@/lib/knots/homfly';
import { mirror } from '@/lib/knots/diagram';
import { computeKeys, homflyKey, logLinearFit, partition, separatedPairs, tableKeys } from '@/lib/knots/separation';
import { PRIME_KNOT_COUNTS, diagramOf, findKnot, knotsTo10, knotsTo12 } from '@/lib/knots/table';

const knots = knotsTo10().filter((k) => k.crossings > 0);

describe('invariant keys', () => {
  it('match KnotInfo up to 10 crossings', () => {
    for (const k of knots) {
      const c = computeKeys(diagramOf(k));
      expect(c.determinant).toBe(String(k.determinant));
      expect(c.signature).toBe(String(Math.abs(k.signature)));
      expect(c.alexander).toBe(k.alexander.join(','));
      expect(c.homfly).toBe(homflyKey(parseKnotInfoHomfly(k.homfly!)));
    }
  });

  it('do not see mirror images', () => {
    for (const name of ['3_1', '5_2', '8_19', '10_124']) {
      const d = diagramOf(findKnot(name)!);
      expect(computeKeys(mirror(d))).toEqual(computeKeys(d));
    }
  });
});

describe('partitions', () => {
  it('count classes and separated pairs', () => {
    const p = partition([1, 2, 3, 4, 5, 6], [(n) => String(n % 2)]);
    expect(p.classes.map((g) => g.length)).toEqual([3, 3]);
    expect(p.pinned).toBe(0);
    expect(separatedPairs(p)).toBe(9);
    expect(partition([1, 2, 3], []).classes).toHaveLength(1);
  });

  it('Jones alone cannot tell 5_1 from 10_132', () => {
    const p = partition(knots, [(k) => computeKeys(diagramOf(k)).jones]);
    const with51 = p.classes.find((g) => g.some((k) => k.name === '5_1'))!;
    expect(with51.map((k) => k.name).sort()).toEqual(['10_132', '5_1']);
  });

  it('volume does not separate mutants, genus separates the Conway and Kinoshita–Terasaka knots', async () => {
    const all = await knotsTo12();
    const c = all.find((k) => k.name === '11n_34')!;
    const kt = all.find((k) => k.name === '11n_42')!;
    expect(tableKeys(c).volume).toBe(tableKeys(kt).volume);
    expect(tableKeys(c).genus).not.toBe(tableKeys(kt).genus);
  });
});

describe('growth fit', () => {
  it('fits an exact exponential exactly', () => {
    const f = logLinearFit([[1, 3], [2, 9], [3, 27]], 1, 3);
    expect(f.factor).toBeCloseTo(3, 10);
    expect(f.predict(4)).toBeCloseTo(81, 6);
  });

  it('under-predicts the 20-crossing count from 15–19 crossings', () => {
    const f = logLinearFit(PRIME_KNOT_COUNTS, 15, 19);
    expect(f.predict(20)).toBeLessThan(1_847_319_428);
    expect(() => logLinearFit(PRIME_KNOT_COUNTS, 19, 19)).toThrow();
  });
});
