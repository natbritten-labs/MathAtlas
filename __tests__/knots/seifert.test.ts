import { beforeAll, describe, expect, it } from 'vitest';
import { type KnotRecord, diagramOf, findKnot, knotsTo10, knotsTo12 } from '@/lib/knots/table';
import { loopCurve, seifert, seifertPicture, seifertSurface } from '@/lib/knots/seifert';
import { alexanderFromSeifert, alexanderPolynomial } from '@/lib/knots/alexander';
import { signature, signatureFromSeifert } from '@/lib/knots/signature';
import { integerDeterminant } from '@/lib/knots/colourings';
import { scramble, tangledUnknot } from '@/lib/knots/examples';
import { braidClosure } from '@/lib/knots/braids';
import { EMPTY, connectedSum, mirror } from '@/lib/knots/diagram';
import { drawDiagram } from '@/lib/knots/layout';
import { projectCurves, viewRotation } from '@/lib/knots/project';
import { jones } from '@/lib/knots/bracket';
import { equals } from '@/lib/knots/poly';

let all: KnotRecord[] = [];
beforeAll(async () => {
  all = (await knotsTo12()).slice(1);
});

describe('Seifert surfaces from PD codes', () => {
  it('recovers the Alexander polynomial and signature of every knot to 12 crossings from the Seifert matrix', () => {
    expect(all.length).toBe(2977);
    for (const k of all) {
      const S = seifert(diagramOf(k));
      expect(S.V.length, k.name).toBe(2 * S.genus);
      expect(alexanderFromSeifert(S.V), k.name).toEqual(k.alexander);
      expect(signatureFromSeifert(S.V), k.name).toBe(k.signature);
    }
  });

  it('gives V − Vᵀ determinant 1 (the intersection form of the loops) and genus at least the table genus', () => {
    for (const k of all.filter((k) => k.crossings <= 10)) {
      const S = seifert(diagramOf(k));
      const skew = S.V.map((row, i) => row.map((v, j) => v - S.V[j][i]));
      expect(Math.abs(integerDeterminant(skew)), k.name).toBe(1);
      expect(S.genus, k.name).toBeGreaterThanOrEqual(k.genus);
      // Murasugi and Crowell: reduced alternating diagrams give a minimal-genus surface.
      if (k.alternating) expect(S.genus, k.name).toBe(k.genus);
    }
    expect(seifert(diagramOf(findKnot('9_42')!)).genus).toBe(3);
    expect(findKnot('9_42')!.genus).toBe(2);
  });

  it('works on tangled, nested, mirrored, braided and composite diagrams', () => {
    for (const k of knotsTo10().slice(1, 60)) {
      for (const seed of [1, 2, 3]) {
        const d = scramble(diagramOf(k), 3, seed, true);
        const S = seifert(d);
        expect(alexanderFromSeifert(S.V), k.name).toEqual(k.alexander);
        expect(signatureFromSeifert(S.V), k.name).toBe(k.signature);
        expect(signatureFromSeifert(seifert(mirror(d)).V) + k.signature, k.name).toBe(0);
      }
    }
    const b = braidClosure([1, 1, 1, -2, 1, -2, 3, -2, 3]);
    expect(alexanderFromSeifert(seifert(b).V)).toEqual(alexanderPolynomial(b));
    expect(signatureFromSeifert(seifert(b).V)).toBe(signature(b));
    const sum = connectedSum(diagramOf(findKnot('3_1')!), diagramOf(findKnot('5_2')!));
    expect(alexanderFromSeifert(seifert(sum).V)).toEqual(alexanderPolynomial(sum));
    expect(seifert(sum).genus).toBe(2);
    const u = tangledUnknot(4, 7);
    expect(alexanderFromSeifert(seifert(u).V)).toEqual([1]);
    expect(seifert(EMPTY)).toMatchObject({ genus: 0, V: [] });
  });

  it('builds a surface in space whose boundary is the knot, seen from several directions', () => {
    for (const k of knotsTo10().slice(1)) {
      const d = diagramOf(k);
      const S = seifert(d);
      const pic = seifertPicture(d, S, drawDiagram(d));
      const surf = seifertSurface(d, S, pic);
      expect(surf.discs.length).toBe(S.circles.length);
      expect(surf.bands.length).toBe(d.x.length);
      for (const p of surf.boundary) for (const c of p) expect(Number.isFinite(c)).toBe(true);
      const top = projectCurves([surf.boundary]);
      expect(top.diagram.x.length, k.name).toBe(d.x.length);
      expect(equals(jones(top.diagram), k.jones), k.name).toBe(true);
      const tilted = projectCurves([surf.boundary], viewRotation(0.4, 0.3));
      expect(equals(jones(tilted.diagram), k.jones), k.name).toBe(true);
      for (const loop of S.loops) expect(loopCurve(S, pic, surf, loop).length).toBeGreaterThan(4);
    }
  });
});
