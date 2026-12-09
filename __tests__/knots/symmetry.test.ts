import { describe, expect, it } from 'vitest';
import { knotsTo10, knotsTo12 } from '@/lib/knots/table';
import { chirality, chiralityClass } from '@/lib/knots/symmetry';

describe('chirality across the table', () => {
  it('never contradicts KnotInfo: amphicheiral knots have symmetric Jones polynomials and signature 0', async () => {
    for (const k of (await knotsTo12()).filter((k) => k.crossings > 0)) {
      const c = chirality(k);
      if (c.amphicheiral) {
        expect(c.jonesDetects, k.name).toBe(false);
        expect(c.signatureDetects, k.name).toBe(false);
      }
    }
  });

  it('finds the four chiral knots up to 10 crossings that the Jones polynomial and signature both miss', () => {
    const missed = knotsTo10()
      .filter((k) => k.crossings > 0)
      .map(chirality)
      .filter((c) => chiralityClass(c) === 'missed')
      .map((c) => c.knot.name);
    expect(missed).toEqual(['10_48', '10_71', '10_91', '10_104']);
  });

  it('reads invertibility from the symmetry column', () => {
    const k817 = chirality(knotsTo10().find((k) => k.name === '8_17')!);
    expect(k817.amphicheiral).toBe(true);
    expect(k817.invertible).toBe(false);
    const first = knotsTo10().find((k) => k.crossings > 0 && !chirality(k).invertible)!;
    expect(first.name).toBe('8_17');
  });
});
