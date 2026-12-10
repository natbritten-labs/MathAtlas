import { beforeAll, describe, expect, it } from 'vitest';
import { braidClosure } from '@/lib/knots/braids';
import { torusCurve } from '@/lib/knots/curves';
import { componentCount } from '@/lib/knots/diagram';
import { pretzelCurve, pretzelDeterminant, torusBraid, torusComponents, torusCrossingNumber, torusGenus, twistKnotCurve } from '@/lib/knots/families';
import { identify } from '@/lib/knots/identify';
import { projectCurves } from '@/lib/knots/project';
import { torusAlexander } from '@/lib/knots/satellite';
import { type KnotRecord, knotsTo12 } from '@/lib/knots/table';

let table: KnotRecord[];
beforeAll(async () => {
  table = await knotsTo12();
});

// Jones and Alexander together do not always pin a knot down: 5_1 shares both with 10_132, and 7_1
// with 12n_749. The smallest match is the one meant.
const nameOf = (d: Parameters<typeof identify>[0]) => {
  const ms = identify(d, table).matches;
  const least = Math.min(...ms.map((m) => m.knot.crossings));
  return ms.filter((m) => m.knot.crossings === least).map((m) => m.knot.name);
};

// Every torus knot in the table: T(p, q) with 2 ≤ p < q coprime and crossing number at most 12.
const TORUS: [number, number, string][] = [
  [2, 3, '3_1'],
  [2, 5, '5_1'],
  [2, 7, '7_1'],
  [3, 4, '8_19'],
  [2, 9, '9_1'],
  [3, 5, '10_124'],
  [2, 11, '11a_367'],
];

describe('torus knots', () => {
  it('lists every torus knot up to 12 crossings', () => {
    const found: string[] = [];
    for (let p = 2; p <= 12; p++) for (let q = p + 1; q <= 13; q++) if (torusComponents(p, q) === 1 && torusCrossingNumber(p, q) <= 12) found.push(`${p},${q}`);
    expect(found.sort()).toEqual(TORUS.map(([p, q]) => `${p},${q}`).sort());
  });

  it.each(TORUS)('T(%i, %i) is %s, with the formulas matching KnotInfo', (p, q, name) => {
    const k = table.find((r) => r.name === name)!;
    expect(k.crossings).toBe(torusCrossingNumber(p, q));
    expect(k.genus).toBe(torusGenus(p, q));
    expect(k.alexander).toEqual(torusAlexander(p, q));
    const curve = projectCurves(torusCurve(p, q, 400));
    expect(curve.clean).toBe(true);
    expect(nameOf(curve.diagram)).toEqual([name]);
    expect(identify(curve.diagram, table).matches.find((m) => m.knot === k)!.mirror).toBe(false);
    const braid = braidClosure(torusBraid(p, q), p);
    expect(identify(braid, table).matches.find((m) => m.knot === k)!.mirror).toBe(false);
    // The torus curve and the braid have the same handedness.
    expect(braid.sign.every((s) => s === 1)).toBe(true);
  });

  it('T(p, q) and T(q, p) are the same knot', () => {
    for (const [p, q, name] of TORUS.filter(([p, q]) => p * q <= 15)) {
      const braid = braidClosure(torusBraid(q, p), q);
      expect(nameOf(braid)).toEqual([name]);
    }
  });

  it('gives links when p and q share a factor', () => {
    expect(torusComponents(2, 4)).toBe(2);
    expect(torusComponents(3, 6)).toBe(3);
    expect(componentCount(projectCurves(torusCurve(2, 4, 300)).diagram)).toBe(2);
  });
});

describe('pretzel and twist knots', () => {
  it('twist knots with 1 to 8 half twists', () => {
    const want = ['3_1', '4_1', '5_2', '6_1', '7_2', '8_1', '9_2', '10_1'];
    want.forEach((name, i) => {
      const p = projectCurves(twistKnotCurve(i + 1));
      expect(p.clean).toBe(true);
      expect(componentCount(p.diagram)).toBe(1);
      expect(nameOf(p.diagram)).toEqual([name]);
    });
  });

  it.each([
    [[-2, 3, 3], '8_19'],
    [[-2, 3, 5], '10_124'],
    [[3, 3, -3], '9_46'],
    [[-2, 3, 7], '12n_242'],
    [[1, 1, 1], '3_1'],
  ])('P(%j) is %s', (a, name) => {
    const p = projectCurves(pretzelCurve(a as number[]));
    expect(p.clean).toBe(true);
    expect(nameOf(p.diagram)).toEqual([name]);
    const k = table.find((r) => r.name === name)!;
    expect(k.determinant).toBe(pretzelDeterminant(a[0], a[1], a[2]));
  });

  it('P(p, q, r) with p, q, r odd is a knot, and with two even entries a link', () => {
    expect(componentCount(projectCurves(pretzelCurve([3, 5, 7])).diagram)).toBe(1);
    expect(componentCount(projectCurves(pretzelCurve([2, 4, 3])).diagram)).toBeGreaterThan(1);
  });
});
