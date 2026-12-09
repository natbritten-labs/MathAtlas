import { describe, expect, it } from 'vitest';
import { countColourings } from '@/lib/knots/colourings';
import { colouringClasses, colouringProfile, countFromProfile, essential } from '@/lib/knots/foxgrid';
import { diagramOf, knotsTo10 } from '@/lib/knots/table';

describe('colouring profiles', () => {
  it('give the same counts as the direct method, for every n from 2 to 15', () => {
    for (const k of knotsTo10().filter((k) => k.crossings > 0 && k.crossings <= 8)) {
      const d = diagramOf(k);
      const p = colouringProfile(d);
      for (let n = 2; n <= 15; n++) expect(countFromProfile(p, n), `${k.name} mod ${n}`).toBe(countColourings(d, n));
    }
  });

  it('multiply out to the determinant', () => {
    for (const k of knotsTo10().filter((k) => k.crossings > 0)) {
      const p = colouringProfile(diagramOf(k));
      expect(essential(p).reduce((a, b) => a * b, 1), k.name).toBe(k.determinant);
    }
  });

  it('group knots that no modulus can separate', () => {
    const knots = knotsTo10().filter((k) => k.crossings > 0);
    const groups = colouringClasses(knots);
    expect(groups.flat().length).toBe(knots.length);
    // 4_1 and 5_1 both have determinant 5, with the same Smith entries: no colouring tells them apart.
    const g41 = groups.find((g) => g.some((k) => k.name === '4_1'))!;
    expect(g41.map((k) => k.name)).toContain('5_1');
  });

  it('handles the unknot', () => {
    const p = colouringProfile({ x: [], sign: [], loops: 1 });
    expect(countFromProfile(p, 7)).toBe(7);
  });
});
