import { describe, expect, it } from 'vitest';
import {
  buildFactor,
  buildVariety,
  holomorphicEuler,
  hodgeRoom,
  hypersurfaceEuler,
  hypersurfaceKSquared,
  K3_PICARD_FACTS,
  kunnethBetti,
  kunnethSteps,
  NAMED_VARIETIES,
  noetherCheck,
  picardBound,
  productOfCurvesKSquared,
  sumSteps,
  type FactorSpec,
  type VarietySpec,
} from '@/lib/hodge/diamond-extras';
import {
  bettiNumbers,
  curveDiamond,
  eulerCharacteristicOf,
  hasHodgeSymmetry,
  hypersurfaceDiamond,
  productDiamond,
  signature,
} from '@/lib/hodge/hodge-numbers';

/** Every variety the first two demos' picker offers. */
function pickerSpecs(): VarietySpec[] {
  const specs: VarietySpec[] = [];
  for (let g = 0; g <= 6; g++) specs.push({ kind: 'curve', genus: g });
  for (let n = 1; n <= 4; n++) for (let d = 1; d <= 7; d++) specs.push({ kind: 'hypersurface', dim: n, degree: d });
  for (let g = 1; g <= 4; g++) specs.push({ kind: 'abelian', dim: g });
  for (let n = 1; n <= 4; n++) specs.push({ kind: 'projective', dim: n });
  for (const name of ['k3', 'cubicSurface', 'quinticThreefold', 'ellipticCurve'] as const) specs.push({ kind: 'named', name });
  return specs;
}

const FACTORS: FactorSpec[] = [
  ...[0, 1, 2, 3, 4].map((genus) => ({ kind: 'curve', genus }) as FactorSpec),
  { kind: 'p1' },
  { kind: 'p2' },
  { kind: 'k3' },
  { kind: 'elliptic' },
];

describe('Euler characteristic: diamond against closed form', () => {
  it('hypersurfaces n = 0 … 4, d = 1 … 7 match ((1 − d)^(n+2) − 1)/d + n + 2', () => {
    for (let n = 0; n <= 4; n++)
      for (let d = 1; d <= 7; d++) expect(eulerCharacteristicOf(hypersurfaceDiamond(n, d))).toBe(hypersurfaceEuler(n, d));
  });

  it('gives the known values: d points, a plane cubic 0, a K3 24, the quintic −200', () => {
    for (let d = 1; d <= 7; d++) expect(hypersurfaceEuler(0, d)).toBe(d);
    expect(hypersurfaceEuler(1, 3)).toBe(0);
    expect(hypersurfaceEuler(2, 4)).toBe(24);
    expect(hypersurfaceEuler(2, 3)).toBe(9);
    expect(hypersurfaceEuler(3, 5)).toBe(-200);
  });

  it('every picker variety agrees with its closed form', () => {
    for (const spec of pickerSpecs()) {
      const v = buildVariety(spec);
      expect(eulerCharacteristicOf(v.diamond), JSON.stringify(spec)).toBe(v.eulerClosedForm);
    }
  });
});

describe('Noether’s formula χ(𝒪) = (K² + e)/12', () => {
  it('holds for surfaces of every degree 1 … 7 in P³', () => {
    for (let d = 1; d <= 7; d++) {
      const v = buildVariety({ kind: 'hypersurface', dim: 2, degree: d });
      const check = noetherCheck(v.diamond, v.kSquared)!;
      expect(check).not.toBeNull();
      expect(check.fromFormula).toBe(check.fromDiamond);
    }
  });

  it('K² = d(d − 4)²: 9 for a plane, 8 for a quadric, 3 for the cubic surface, 0 for the quartic, 5 for the quintic', () => {
    expect([1, 2, 3, 4, 5].map(hypersurfaceKSquared)).toEqual([9, 8, 3, 0, 5]);
  });

  it('holds for P², the abelian surface, the K3 and the cubic surface', () => {
    for (const spec of [
      { kind: 'projective', dim: 2 },
      { kind: 'abelian', dim: 2 },
      { kind: 'named', name: 'k3' },
      { kind: 'named', name: 'cubicSurface' },
    ] as VarietySpec[]) {
      const v = buildVariety(spec);
      const check = noetherCheck(v.diamond, v.kSquared)!;
      expect(check.fromFormula, JSON.stringify(spec)).toBe(check.fromDiamond);
    }
    expect(noetherCheck(NAMED_VARIETIES.k3.diamond, 0)!.fromDiamond).toBe(2);
    expect(noetherCheck(buildVariety({ kind: 'abelian', dim: 2 }).diamond, 0)!.fromDiamond).toBe(0);
  });

  it('holds for products of curves with g₁, g₂ ≤ 4', () => {
    for (let g1 = 0; g1 <= 4; g1++)
      for (let g2 = 0; g2 <= 4; g2++) {
        const h = productDiamond(curveDiamond(g1), curveDiamond(g2));
        const check = noetherCheck(h, productOfCurvesKSquared(g1, g2))!;
        expect(check.fromFormula).toBe(check.fromDiamond);
        expect(check.fromDiamond).toBe((1 - g1) * (1 - g2) + 0);
      }
  });

  it('returns null away from surfaces or without K², never NaN', () => {
    expect(noetherCheck(curveDiamond(2), 0)).toBeNull();
    expect(noetherCheck(hypersurfaceDiamond(3, 5), 0)).toBeNull();
    expect(noetherCheck(hypersurfaceDiamond(2, 4), null)).toBeNull();
    expect(noetherCheck(hypersurfaceDiamond(2, 4), Number.NaN)).toBeNull();
    for (const spec of pickerSpecs()) {
      const v = buildVariety(spec);
      if (v.diamond.length !== 3) expect(v.kSquared).toBeNull();
    }
  });

  it('χ(𝒪) is the alternating sum of the top row', () => {
    expect(holomorphicEuler(hypersurfaceDiamond(3, 5))).toBe(0);
    expect(holomorphicEuler(curveDiamond(3))).toBe(-2);
  });
});

describe('Künneth', () => {
  it('the step list sums to productDiamond for every pair of factors', () => {
    for (const fx of FACTORS)
      for (const fy of FACTORS) {
        const x = buildFactor(fx).diamond;
        const y = buildFactor(fy).diamond;
        const steps = kunnethSteps(x, y);
        const n = x.length + y.length - 2;
        expect(sumSteps(steps, n)).toEqual(productDiamond(x, y));
        for (const s of steps) {
          expect(s.value).toBe(x[s.a][s.b] * y[s.c][s.d]);
          expect(s.value).not.toBe(0);
        }
        for (let i = 1; i < steps.length; i++) expect(steps[i].p + steps[i].q).toBeGreaterThanOrEqual(steps[i - 1].p + steps[i - 1].q);
      }
  });

  it('partial sums grow towards the product', () => {
    const x = buildFactor({ kind: 'k3' }).diamond;
    const steps = kunnethSteps(x, x);
    expect(sumSteps(steps, 4, 0).flat().every((v) => v === 0)).toBe(true);
    const total = (h: number[][]) => h.flat().reduce((s, v) => s + v, 0);
    expect(total(sumSteps(steps, 4, 5))).toBeLessThan(total(productDiamond(x, x)));
    expect(sumSteps(steps, 4, steps.length + 10)).toEqual(productDiamond(x, x));
  });

  it('Betti numbers of products match the Künneth sum of Betti numbers, and χ multiplies', () => {
    for (const fx of FACTORS)
      for (const fy of FACTORS) {
        const x = buildFactor(fx).diamond;
        const y = buildFactor(fy).diamond;
        const h = productDiamond(x, y);
        expect(bettiNumbers(h)).toEqual(kunnethBetti(bettiNumbers(x), bettiNumbers(y)));
        expect(eulerCharacteristicOf(h)).toBe(eulerCharacteristicOf(x) * eulerCharacteristicOf(y) + 0);
        expect(hasHodgeSymmetry(h)).toBe(true);
      }
    expect(kunnethBetti([], [1])).toEqual([]);
  });

  it('E × E′ has h^{1,1} = 4 and K3 × K3 has b₄ = 2 + 22² … known values', () => {
    const e = buildFactor({ kind: 'elliptic' }).diamond;
    expect(productDiamond(e, e)[1][1]).toBe(4);
    const k3 = buildFactor({ kind: 'k3' }).diamond;
    expect(bettiNumbers(productDiamond(k3, k3))[4]).toBe(1 + 22 * 22 + 1);
  });
});

describe('catalogue and Hodge classes', () => {
  it('every catalogue diamond has Hodge symmetry and h^{p,p} ≥ 1 (powers of the hyperplane class)', () => {
    for (const spec of pickerSpecs()) {
      const h = buildVariety(spec).diamond;
      expect(hasHodgeSymmetry(h), JSON.stringify(spec)).toBe(true);
      for (let p = 0; p < h.length; p++) expect(h[p][p]).toBeGreaterThanOrEqual(1);
    }
  });

  it('known diamonds: K3 middle row 1, 20, 1 with signature −16; quintic h^{2,1} = 101; cubic surface h^{1,1} = 7', () => {
    const k3 = NAMED_VARIETIES.k3.diamond;
    expect([k3[2][0], k3[1][1], k3[0][2]]).toEqual([1, 20, 1]);
    expect(signature(k3)).toBe(-16);
    expect(NAMED_VARIETIES.quinticThreefold.diamond[2][1]).toBe(101);
    expect(NAMED_VARIETIES.cubicSurface.diamond[1][1]).toBe(7);
  });

  it('room for Hodge classes: b_{2p} and h^{p,p}', () => {
    const k3 = NAMED_VARIETIES.k3.diamond;
    expect(hodgeRoom(k3, 1)).toEqual({ b: 22, hpp: 20, row: [1, 20, 1] });
    const quintic = NAMED_VARIETIES.quinticThreefold.diamond;
    expect(hodgeRoom(quintic, 1)!.b).toBe(1);
    expect(hodgeRoom(quintic, 2)!.b).toBe(1);
    expect(hodgeRoom(quintic, 4)).toBeNull();
    expect(hodgeRoom(quintic, -1)).toBeNull();
    for (const spec of pickerSpecs()) {
      const h = buildVariety(spec).diamond;
      const b = bettiNumbers(h);
      for (let p = 0; p < h.length; p++) {
        const room = hodgeRoom(h, p)!;
        expect(room.b).toBe(b[2 * p]);
        expect(room.hpp).toBeLessThanOrEqual(room.b);
      }
    }
  });

  it('Picard facts respect ρ ≤ h^{1,1} = 20', () => {
    const bound = picardBound(NAMED_VARIETIES.k3.diamond)!;
    expect(bound).toBe(20);
    for (const fact of K3_PICARD_FACTS) {
      expect(fact.rho).toBeGreaterThanOrEqual(1);
      expect(fact.rho).toBeLessThanOrEqual(bound);
    }
    expect(picardBound([[1]])).toBeNull();
  });
});
