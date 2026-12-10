import { describe, expect, it } from 'vitest';
import { diagramOf, findKnot, knotsTo10 } from '@/lib/knots/table';
import { conwayFromSeifert, conwayPolynomial, formatConwayZ } from '@/lib/knots/conway';
import { alexanderPolynomial, conwayFromAlexander } from '@/lib/knots/alexander';
import { disjointUnion, switchCrossings } from '@/lib/knots/diagram';
import { smooth } from '@/lib/knots/moves';
import { braidClosure } from '@/lib/knots/braids';
import { trefoilCurve, whiteheadDouble } from '@/lib/knots/curves';
import { projectCurves } from '@/lib/knots/project';
import { jones } from '@/lib/knots/bracket';
import { equals, ONE } from '@/lib/knots/poly';

const pad = (p: readonly number[], n = 16) => Array.from({ length: n }, (_, i) => p[i] ?? 0);

describe('Conway polynomial', () => {
  it('matches KnotInfo for every knot to 10 crossings', () => {
    for (const k of knotsTo10().slice(1)) {
      const z = conwayPolynomial(diagramOf(k));
      expect(z, k.name).toEqual(conwayFromAlexander(k.alexander));
      expect(z.filter((_, i) => i % 2 === 0), k.name).toEqual(k.conway);
    }
  });

  it('satisfies the skein relation ∇(L+) − ∇(L−) = z∇(L0) at every crossing of every knot to 9 crossings', () => {
    for (const k of knotsTo10().slice(1).filter((k) => k.crossings <= 9)) {
      const d = diagramOf(k);
      d.x.forEach((_, i) => {
        const here = conwayPolynomial(d), there = conwayPolynomial(switchCrossings(d, [i])), zero = conwayPolynomial(smooth(d, i));
        const [plus, minus] = d.sign[i] === 1 ? [here, there] : [there, here];
        expect(pad(plus).map((v, j) => v - pad(minus)[j]), `${k.name} crossing ${i}`).toEqual(pad([0, ...zero]));
      });
    }
  });

  it('gives the classic links: Hopf ±z, split links 0, unknot 1', () => {
    expect(conwayPolynomial(braidClosure([1, 1]))).toEqual([0, 1]);
    expect(conwayPolynomial(braidClosure([-1, -1]))).toEqual([0, -1]);
    expect(conwayPolynomial(disjointUnion(diagramOf(findKnot('3_1')!), diagramOf(findKnot('3_1')!)))).toEqual([0]);
    expect(conwayPolynomial({ x: [], sign: [], loops: 1 })).toEqual([1]);
    expect(conwayPolynomial({ x: [], sign: [], loops: 2 })).toEqual([0]);
    expect(conwayFromSeifert([])).toEqual([1]);
    expect(formatConwayZ([1, 0, -2])).toBe('1 − 2z²');
  });

  it('sees the untwisted Whitehead double of the trefoil as Δ = 1, though its Jones polynomial is not 1', () => {
    const d = projectCurves([whiteheadDouble(trefoilCurve(), 0, 1)]).diagram;
    expect(alexanderPolynomial(d)).toEqual([1]);
    expect(conwayPolynomial(d)).toEqual([1]);
    expect(equals(jones(d), ONE)).toBe(false);
    // One full twist: Δ = −t + 3 − t⁻¹.
    expect(alexanderPolynomial(projectCurves([whiteheadDouble(trefoilCurve(), 1, 1)]).diagram)).toEqual([-1, 3, -1]);
  });
});
