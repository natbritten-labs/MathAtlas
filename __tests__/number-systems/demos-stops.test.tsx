import { describe, expect, it } from 'vitest';
import { DoublingDemo } from '@/components/NumberSystems/Eight/DoublingDemo';
import { SquareSumsDemo } from '@/components/NumberSystems/Eight/SquareSumsDemo';
import { ZeroHuntDemo } from '@/components/NumberSystems/Eight/ZeroHuntDemo';
import { multiply, normSquared, pairVec, zeroPairs } from '@/lib/number-systems/hypercomplex';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('why it stops at eight', { DoublingDemo, ZeroHuntDemo, SquareSumsDemo });

describe('what the zero hunt says', () => {
  const zeros = zeroPairs(16);
  it('about sums without a partner', () => {
    const has = new Set(zeros.map(([p]) => `${p.a},${p.b}`));
    for (let a = 1; a < 16; a++) for (let b = a + 1; b < 16; b++) {
      const lonely = a === 8 || b === 8 || b - a === 8 || b < 8 || a > 8;
      expect(has.has(`${a},${b}`)).toBe(!lonely);
    }
  });
  it('about sizes: a product of two such sums has squared size 0, 4 or 8, or 4 with a common unit', () => {
    const seen = new Set<number>();
    for (let a = 1; a < 16; a++) for (let b = a + 1; b < 16; b++) for (let c = 1; c < 16; c++) for (let d = c + 1; d < 16; d++) for (const s of [1, -1] as const) for (const t of [1, -1] as const)
      seen.add(normSquared(multiply(pairVec(16, { a, b, sign: s }), pairVec(16, { a: c, b: d, sign: t }))));
    expect([...seen].sort((p, q) => p - q)).toEqual([0, 4, 8]);
  });
});
