import { describe, expect, it } from 'vitest';
import {
  abelianDiamond, bettiNumbers, binomial, boundedCompositions, curveDiamond, diamondRow, dimension, eulerCharacteristicOf,
  hasHodgeSymmetry, hypersurfaceDiamond, NAMED_DIAMONDS, pointDiamond, productDiamond, projectiveSpaceDiamond, signature,
} from '@/lib/hodge/hodge-numbers';

describe('Hodge numbers', () => {
  it('gives the famous diamonds: K3, the cubic surface, the quintic threefold, plane curves', () => {
    const k3 = NAMED_DIAMONDS.k3();
    expect(k3).toEqual([[1, 0, 1], [0, 20, 0], [1, 0, 1]]);
    expect(signature(k3)).toBe(-16);
    expect(eulerCharacteristicOf(k3)).toBe(24);
    expect(NAMED_DIAMONDS.cubicSurface()[1][1]).toBe(7);
    const quintic = NAMED_DIAMONDS.quinticThreefold();
    expect(quintic[2][1]).toBe(101);
    expect(quintic[3][0]).toBe(1);
    expect(quintic[1][1]).toBe(1);
    expect(eulerCharacteristicOf(quintic)).toBe(-200);
    for (let d = 1; d <= 9; d++) expect(hypersurfaceDiamond(1, d)[1][0]).toBe(Math.abs(((d - 1) * (d - 2)) / 2));
  });

  it('matches the Euler characteristic of a degree-d surface in P³, d³ − 4d² + 6d, and of hypersurfaces generally', () => {
    for (let d = 1; d <= 8; d++) expect(eulerCharacteristicOf(hypersurfaceDiamond(2, d))).toBe(d ** 3 - 4 * d ** 2 + 6 * d);
    // χ of a degree-d hypersurface in P^{n+1}: ((1 − d)^{n+2} − 1)/d + n + 2.
    for (let n = 0; n <= 4; n++)
      for (let d = 1; d <= 6; d++) expect(eulerCharacteristicOf(hypersurfaceDiamond(n, d))).toBe(((1 - d) ** (n + 2) - 1) / d + n + 2);
  });

  it('treats degree one and two correctly: a hyperplane is projective space, a quadric surface is P¹ × P¹', () => {
    expect(hypersurfaceDiamond(3, 1)).toEqual(projectiveSpaceDiamond(3));
    expect(hypersurfaceDiamond(2, 2)).toEqual(productDiamond(projectiveSpaceDiamond(1), projectiveSpaceDiamond(1)));
    expect(hypersurfaceDiamond(0, 5)).toEqual([[5]]);
  });

  it('multiplies diamonds by Künneth: products of elliptic curves are abelian surfaces', () => {
    const e = curveDiamond(1);
    expect(productDiamond(e, e)).toEqual(abelianDiamond(2));
    expect(productDiamond(productDiamond(e, e), e)).toEqual(abelianDiamond(3));
    expect(productDiamond(pointDiamond(), curveDiamond(3))).toEqual(curveDiamond(3));
    expect(abelianDiamond(2)[1][1]).toBe(4);
    expect(bettiNumbers(abelianDiamond(4))).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => binomial(8, k)));
  });

  it('has the Hodge symmetries and a signature only in even dimension', () => {
    for (const h of [hypersurfaceDiamond(4, 3), abelianDiamond(3), productDiamond(curveDiamond(2), NAMED_DIAMONDS.k3())]) expect(hasHodgeSymmetry(h)).toBe(true);
    expect(hasHodgeSymmetry([[1, 2], [0, 1]])).toBe(false);
    expect(signature(curveDiamond(2))).toBeNull();
    expect(signature(abelianDiamond(2))).toBe(0);
    expect(signature(projectiveSpaceDiamond(2))).toBe(1);
  });

  it('reads rows and counts bounded compositions', () => {
    expect(diamondRow(NAMED_DIAMONDS.k3(), 2).map((c) => c.value)).toEqual([1, 20, 1]);
    expect(diamondRow(curveDiamond(5), 1)).toEqual([{ p: 1, q: 0, value: 5 }, { p: 0, q: 1, value: 5 }]);
    expect(dimension(abelianDiamond(3))).toBe(3);
    expect(boundedCompositions(4, 4, 2)).toBe(19);
    expect(boundedCompositions(-1, 3, 2)).toBe(0);
    expect(() => hypersurfaceDiamond(2, 0)).toThrow();
  });
});
