import { describe, expect, it } from 'vitest';
import { knotsTo10, diagramOf } from '@/lib/knots/table';
import { homfly, parseKnotInfoHomfly } from '@/lib/knots/homfly';
import { homflyToConway, homflyToJones } from '@/lib/knots/specialise';
import { conwayFromAlexander } from '@/lib/knots/alexander';
import { equals } from '@/lib/knots/poly';

describe('HOMFLY-PT specialisations', () => {
  it('give the Jones and Conway polynomials of every knot to 10 crossings', () => {
    for (const k of knotsTo10().slice(1)) {
      const P = parseKnotInfoHomfly(k.homfly!);
      expect(equals(homflyToJones(P), k.jones), k.name).toBe(true);
      expect(homflyToConway(P), k.name).toEqual(conwayFromAlexander(k.alexander));
    }
  });

  it('agree with the HOMFLY-PT computed live from the PD code', () => {
    for (const k of knotsTo10().slice(1, 40)) {
      expect(equals(homflyToJones(homfly(diagramOf(k))), k.jones), k.name).toBe(true);
    }
  });
});
