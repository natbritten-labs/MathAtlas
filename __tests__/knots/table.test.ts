import { beforeAll, describe, expect, it } from 'vitest';
import { PRIME_KNOT_COUNTS, type KnotRecord, countsByCrossings, diagramOf, knotsTo10, knotsTo12 } from '@/lib/knots/table';
import { jones } from '@/lib/knots/bracket';
import { alexanderFromSeifert, alexanderPolynomial, conwayFromAlexander, determinantOf } from '@/lib/knots/alexander';
import { homfly, parseKnotInfoHomfly } from '@/lib/knots/homfly';
import { equals, equals2 } from '@/lib/knots/poly';
import { dtCode, isPlanar } from '@/lib/knots/diagram';
import { colouringDeterminant, countColourings } from '@/lib/knots/colourings';
import { goeritz, signatureFromSeifert } from '@/lib/knots/signature';
import { braidClosure, braidSeifertMatrix } from '@/lib/knots/braids';

/**
 * The computable invariants bundled from KnotInfo are recomputed here from the knot's PD code (or
 * braid word) and compared: Jones, Alexander, Conway, determinant and signature for all 2,977 prime
 * knots up to 12 crossings, HOMFLY-PT and 3-colourings to 10 crossings. Genus, unknotting number,
 * 4-genus, volume, symmetry type and the other bundled values are KnotInfo's and are not recomputed.
 */
let all: KnotRecord[] = [];
beforeAll(async () => {
  all = (await knotsTo12()).slice(1); // skip the unknot
});

describe('the bundled knot table', () => {
  it('has the right number of prime knots for each crossing number', () => {
    const counts = countsByCrossings(all);
    for (const [n, c] of PRIME_KNOT_COUNTS.filter(([n]) => n <= 12)) expect(counts.get(n), `${n} crossings`).toBe(c);
    expect(knotsTo10().length).toBe(250);
  });

  it('quotes tabulation totals that add up (1,701,936 to 16 crossings with the unknot; 352,152,252 to 19)', () => {
    const upTo = (m: number) => PRIME_KNOT_COUNTS.filter(([n]) => n <= m).reduce((s, [, c]) => s + c, 0);
    expect(upTo(16) + 1).toBe(1_701_936); // Hoste–Thistlethwaite–Weeks count the unknot too
    expect(upTo(19)).toBe(352_152_252);
  });

  it('gives planar PD codes with the stated crossing number', () => {
    for (const k of all) {
      const d = diagramOf(k);
      expect(isPlanar(d), k.name).toBe(true);
      expect(d.x.length, k.name).toBe(k.crossings);
    }
  });

  it('recomputes the Jones polynomial from every PD code', () => {
    for (const k of all) expect(equals(jones(diagramOf(k)), k.jones), k.name).toBe(true);
  });

  it('recomputes the Alexander and Conway polynomials and the determinant', () => {
    for (const k of all) {
      const d = diagramOf(k);
      const A = alexanderPolynomial(d);
      expect(A, k.name).toEqual(k.alexander);
      // KnotInfo lists the coefficients of z⁰, z², z⁴, … (a knot has only even powers).
      expect(conwayFromAlexander(A).filter((_, i) => i % 2 === 0), k.name).toEqual(k.conway);
      expect(determinantOf(A), k.name).toBe(k.determinant);
      expect(colouringDeterminant(d), k.name).toBe(k.determinant);
    }
  });

  it('recomputes the signature by Gordon–Litherland, with either chessboard colouring', () => {
    for (const k of all) {
      const d = diagramOf(k);
      for (const flip of [false, true]) {
        const g = goeritz(d, flip);
        expect(g.signature, k.name).toBe(k.signature);
        expect(g.determinant, k.name).toBe(k.determinant);
      }
    }
  });

  it('recomputes Jones, Alexander and signature from every braid word, via the closure and its Seifert matrix', () => {
    for (const k of all) {
      expect(equals(jones(braidClosure(k.braid)), k.jones), k.name).toBe(true);
      const { V } = braidSeifertMatrix(k.braid);
      expect(alexanderFromSeifert(V), k.name).toEqual(k.alexander);
      expect(signatureFromSeifert(V), k.name).toBe(k.signature);
    }
  });

  it('recomputes the HOMFLY-PT polynomial for every knot up to 10 crossings', () => {
    for (const k of all.filter((k) => k.crossings <= 10)) {
      expect(k.homfly, k.name).not.toBeNull();
      expect(equals2(homfly(diagramOf(k)), parseKnotInfoHomfly(k.homfly!)), k.name).toBe(true);
    }
  });

  it('finds 3-colourings exactly when 3 divides the determinant', () => {
    for (const k of all.filter((k) => k.crossings <= 10)) {
      const d = diagramOf(k);
      expect(countColourings(d, 3) > 3, k.name).toBe(k.determinant % 3 === 0);
    }
  });

  it('writes all-positive DT codes for alternating diagrams', () => {
    for (const k of all.filter((k) => k.alternating)) {
      expect(dtCode(diagramOf(k)).every((v) => v > 0), k.name).toBe(true);
    }
  });
});
