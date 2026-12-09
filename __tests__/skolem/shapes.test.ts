import { describe, expect, it } from 'vitest';
import { charPoly } from '@/lib/skolem/recurrence';
import { firstCollision } from '@/lib/skolem/degenerate';
import { polyRoots } from '@/lib/skolem/roots';
import { CENSUS_CATEGORIES, Order5Census, decidedByKnownMethods, dominantShape, padicDominantCount, quickDegeneracy } from '@/lib/skolem/shapes';
import { exampleById } from '@/lib/skolem/data';

const cp = (coeffs: number[]) => charPoly(coeffs.map((c) => BigInt(c)));
const shapeOf = (id: string) => dominantShape(cp([...exampleById(id).coeffs]));

describe('p-adic dominance from the Newton polygon', () => {
  it('counts the roots of largest p-adic absolute value', () => {
    // x² − 2x + 5 at p = 5: one root is a 5-adic unit, the other has valuation 1.
    expect(padicDominantCount(cp([2, -5]), 5)).toBe(1);
    // (x² − 2x + 5)(x² − 3x + 5)(x − 1): three unit roots at 5, so no help there.
    expect(padicDominantCount(cp([6, -21, 41, -50, 25]), 5)).toBe(3);
    // x³ − 2: all three roots have valuation 1/3 at p = 2.
    expect(padicDominantCount(cp([0, 0, 2]), 2)).toBe(3);
    // A prime not dividing the constant term: every root is a unit.
    expect(padicDominantCount(cp([1, 1]), 3)).toBe(2);
  });
});

describe('dominant shapes', () => {
  it('sorts the presets', () => {
    expect(shapeOf('fibonacci').shape).toBe('single-real');
    expect(shapeOf('berstel').shape).toBe('conjugate-pair');
    expect(shapeOf('bavencoffe-5').shape).toBe('conjugate-pair');
    expect(shapeOf('alternating').shape).toBe('degenerate');
    expect(shapeOf('alternating').degenerateOrder).toBe(2);
    const wall = shapeOf('order-five-wall');
    expect(wall.shape).toBe('two-pairs-and-smaller');
    expect(wall.padicPrime).toBeNull();
    expect(decidedByKnownMethods(wall)).toBe(false);
    // Order 4, two pairs on one circle and nothing smaller: decidable.
    const four = dominantShape(cp([5, -16, 25, -25]));
    expect(four.shape).toBe('two-pairs');
    expect(decidedByKnownMethods(four)).toBe(true);
    // A repeated real root dominating.
    expect(dominantShape(cp([3, 0, -4])).shape).toBe('single-real');
  });

  it('finds degeneracy exactly as the full gcd test does', () => {
    const R = [-2, -1, 0, 1, 2];
    for (const a1 of R)
      for (const a2 of R)
        for (const a3 of [-2, -1, 1, 2]) {
          const p = cp([a1, a2, a3]);
          expect(quickDegeneracy(p, polyRoots(p)) !== null, `${[a1, a2, a3]}`).toBe(firstCollision(p) !== null);
        }
    for (const a1 of [-1, 0, 1])
      for (const a2 of [-1, 0, 1])
        for (const a3 of [-1, 0, 1])
          for (const a4 of [-1, 1]) {
            const p = cp([a1, a2, a3, a4]);
            expect(quickDegeneracy(p, polyRoots(p)) !== null, `${[a1, a2, a3, a4]}`).toBe(firstCollision(p) !== null);
          }
  });
});

describe('the order-5 census', () => {
  it('box 3: none of the hard shape; box 4: six outside every known method', () => {
    const c3 = new Order5Census(3);
    c3.advance(c3.total);
    expect(c3.total).toBe(14406);
    expect(CENSUS_CATEGORIES.reduce((s, k) => s + c3.counts[k], 0)).toBe(c3.total);
    expect(c3.counts.wall + c3.counts['wall-padic']).toBe(0);
    const c4 = new Order5Census(4);
    c4.advance(c4.total);
    expect(c4.counts.wall).toBe(6);
    expect(c4.counts['wall-padic']).toBe(2);
    expect(c4.examples.wall).toContainEqual([0, -2, -1, -2, -4]);
  }, 60_000);

  it('the walls are genuine: equal moduli survive a much tighter tolerance', () => {
    const c4 = new Order5Census(4, 10);
    c4.advance(c4.total);
    for (const a of [...c4.examples.wall, ...c4.examples['wall-padic']]) {
      const s = dominantShape(cp(a), 1e-12);
      expect(s.shape, `${a}`).toBe('two-pairs-and-smaller');
    }
  }, 60_000);

  it('walks every polynomial once, skipping a₅ = 0', () => {
    const c = new Order5Census(1);
    expect(c.total).toBe(81 * 2);
    const seen = new Set<string>();
    for (let i = 0; i < c.total; i++) {
      const a = c.coeffsAt(i);
      expect(a[4]).not.toBe(0);
      seen.add(a.join(','));
    }
    expect(seen.size).toBe(c.total);
  });
});
