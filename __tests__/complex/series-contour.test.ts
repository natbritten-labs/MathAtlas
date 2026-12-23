// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { abs, add, cx, mul, scale, sub, TAU, ZERO, type Complex } from '@/lib/complex/arithmetic';
import { formula } from '@/lib/complex/formula';
import { circle } from '@/lib/complex/find';
import { laurent, radiusFromCoefficients, radiusFromSingularities, residueAt, singularities, sumSeries, taylor } from '@/lib/complex/series';
import { distanceToPath, integratePath, integrateReal, resample, timesTwoPiI, windingNumber } from '@/lib/complex/contour';

const close = (a: Complex, b: Complex, tol = 1e-9) => expect(abs(sub(a, b))).toBeLessThan(tol * Math.max(1, abs(b)));
const box = { left: -4, right: 4, bottom: -4, top: 4 };

describe('Taylor series', () => {
  it('matches known expansions', () => {
    const e = taylor(formula('e^z'), ZERO, 12)!;
    let fact = 1;
    e.forEach((a, k) => {
      if (k) fact *= k;
      close(a, cx(1 / fact), 1e-14);
    });
    taylor(formula('1/(1+z^2)'), ZERO, 10)!.forEach((a, k) => close(a, cx(k % 2 ? 0 : (-1) ** (k / 2)), 1e-14));
    close(taylor(formula('tan(z)'), ZERO, 8)![7], cx(17 / 315), 1e-13);
  });

  it.each(['sin(z) e^z', 'log(2+z)', 'sqrt(z+3)', 'atan(z/2)', 'asin(z/3)', 'acos(z/3)', 'tanh(z)+cosh(z)-sinh(z)', '(z+3)^i', '1/(z^2+4)', 'cos(sqrt(z+5))', 'gamma(z+3)'])(
    '%s: series arithmetic agrees with Cauchy’s integral',
    (s) => {
      const f = formula(s);
      const c = cx(0.3, 0.2);
      const a = taylor(f, c, 12)!;
      const b = laurent(f.at, c, 0.5, 0, 11);
      a.forEach((v, k) => expect(abs(sub(v, b[k]))).toBeLessThan(1e-11 * 2 ** k + 1e-12));
      close(sumSeries(a, c, cx(0.35, 0.25)), f.at(0.35, 0.25), 1e-10);
    },
  );

  it('has nothing to say at a singularity', () => {
    expect(taylor(formula('1/z'), ZERO, 5)).toBeNull();
    expect(taylor(formula('conj(z)'), ZERO, 5)).toBeNull();
  });

  it('finds the radius twice: from the coefficients, and as the distance to the nearest singularity', () => {
    for (const [s, c, want] of [
      ['1/(1+z^2)', cx(0), 1],
      ['1/(1+z^2)', cx(1), Math.SQRT2],
      ['log(z)', cx(2, 1), Math.sqrt(5)],
      ['tan(z)', cx(0), Math.PI / 2],
      ['sqrt(z^2+z+2)', cx(0), Math.SQRT2],
      ['sin(z)/(z-3)', cx(0), 3],
    ] as const) {
      const f = formula(s);
      expect(radiusFromSingularities(singularities(f, box), c)).toBeCloseTo(want, 8);
      expect(Math.abs(radiusFromCoefficients(taylor(f, c, 80)!) / want - 1)).toBeLessThan(0.05);
    }
    expect(radiusFromCoefficients(taylor(formula('e^z'), ZERO, 80)!)).toBeGreaterThan(20);
  });
});

describe('singularities', () => {
  const kinds = (s: string) => singularities(formula(s), box).map((p) => `${p.kind}${p.kind === 'pole' ? p.order : ''}@${p.z.re.toFixed(3)},${p.z.im.toFixed(3)}`.replace(/-0\.000/g, '0.000')).sort();
  it.each([
    ['sin(z)/z', ['removable@0.000,0.000']],
    ['(1-cos(z))/z^2', ['removable@0.000,0.000']],
    ['1/(z^2+1)^2', ['pole2@0.000,-1.000', 'pole2@0.000,1.000']],
    ['e^(1/z)', ['essential@0.000,0.000']],
    ['z^2 sin(1/z)', ['essential@0.000,0.000']],
    ['log(z)', ['branch@0.000,0.000']],
    ['sqrt(z^2-1)', ['branch@-1.000,0.000', 'branch@1.000,0.000']],
    ['atan(z)', ['branch@0.000,-1.000', 'branch@0.000,1.000']],
    ['asin(z)', ['branch@-1.000,0.000', 'branch@1.000,0.000']],
    ['z^(1/3)/(z-2)', ['branch@0.000,0.000', 'pole1@2.000,0.000']],
    ['tan(z)', ['pole1@-1.571,0.000', 'pole1@1.571,0.000']],
    ['e^z/z^3', ['pole3@0.000,0.000']],
    ['z^2+3', []],
    ['conj(z)', []],
  ])('%s', (s, want) => expect(kinds(s)).toEqual(want));
});

describe('singularities that crowd or hide', () => {
  const box = { left: -3, right: 3, bottom: -3, top: 3 };
  const kinds = (s: string) => singularities(formula(s), box).sort((p, q) => abs(p.z) - abs(q.z)).map((p) => p.kind);

  it('sees a pole right beside an essential singularity', () => {
    expect(kinds('exp(1/z)/(z-0.01)')).toEqual(['essential', 'pole']);
  });

  it.each(['1/sin(1/z)', 'tan(1/z)', 'gamma(1/z)'])('%s: 0 is a limit of poles, so not isolated', (s) => expect(kinds(s)[0]).toBe('crowded'));

  it('is not misled by a pole just outside the box', () => {
    const [p] = singularities(formula('1/((z-2.3-2.3i)(z-3.1-0.9i))'), box);
    expect([p.kind, p.order]).toEqual(['pole', 1]);
    expect(abs(sub(mul(p.residue, cx(-0.8, 1.4)), cx(1)))).toBeLessThan(1e-9);
  });
});

describe('contour integration', () => {
  it('integrates known functions along known paths', () => {
    close(integratePath(formula('z^2').at, [cx(0), cx(1, 1)]).value, scale(mul(cx(1, 1), mul(cx(1, 1), cx(1, 1))), 1 / 3), 1e-12);
    // conj(z) round a closed loop gives 2i × area
    close(integratePath(formula('conj(z)').at, [cx(0), cx(2), cx(2, 1), cx(0, 1)], { closed: true }).value, cx(0, 4), 1e-12);
    const r = integrateReal((t) => cx(Math.exp(-t * t)), -10, 10);
    close(r.value, cx(Math.sqrt(Math.PI)), 1e-12);
    expect(r.error).toBeLessThan(1e-9);
  });

  it('says so when the path meets a singularity', () => {
    expect(integratePath(formula('1/z').at, [cx(-1), cx(1)]).ok).toBe(false);
    expect(integratePath(formula('1/z^2').at, [cx(-1, -1), cx(1, 1)]).ok).toBe(false);
    expect(integratePath(formula('1/(z-0.3)').at, [cx(0), cx(1)]).ok).toBe(false);
  });

  it('does not vouch for a sum of huge pieces that cancel', () => {
    const near = [cx(-1, -0.02), cx(1, -0.02), cx(1, 1), cx(-1, 1)];
    const r = integratePath(formula('exp(1/z)').at, near, { closed: true });
    expect(r.ok && abs(sub(r.value, cx(0, TAU))) > 1e-3).toBe(false);
  });

  it('the residue theorem: both sides, computed apart, for random loops', () => {
    let seed = 7;
    const rand = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
    const f = formula('(z^2+2)e^(z/3)/((z-1)^2 (z+1.5i)(z+2-i))');
    const s = singularities(f, box);
    expect(s).toHaveLength(3);
    let tested = 0;
    for (let k = 0; k < 40; k++) {
      const loop = Array.from({ length: 7 }, () => cx(6 * rand() - 3, 6 * rand() - 3));
      if (s.some((p) => distanceToPath(p.z, loop) < 0.05)) continue;
      const direct = integratePath(f.at, loop, { closed: true });
      expect(direct.ok).toBe(true);
      const sum = s.reduce((t, p) => add(t, scale(p.residue, windingNumber(loop, p.z)!)), ZERO);
      close(direct.value, timesTwoPiI(sum), 1e-8);
      tested++;
    }
    expect(tested).toBeGreaterThan(20);
  });

  it('residues do not depend on the circle', () => {
    const f = formula('e^(1/z)').at;
    for (const r of [0.1, 0.5, 2, 5]) close(residueAt(f, ZERO, r), cx(1), 1e-10);
    close(residueAt(formula('1/(z^2+1)').at, cx(0, 1), 0.7), cx(0, -0.5), 1e-10);
  });

  it('winding numbers and resampling', () => {
    const two = Array.from({ length: 60 }, (_, k) => cx(Math.cos((2 * TAU * k) / 60), Math.sin((2 * TAU * k) / 60)));
    expect(windingNumber(two, ZERO)).toBe(2);
    expect(windingNumber(two.slice().reverse(), ZERO)).toBe(-2);
    expect(windingNumber(two, cx(3))).toBe(0);
    expect(windingNumber([cx(-1), cx(1), cx(0, 1)], ZERO)).toBeNull();
    const even = resample(circle(ZERO, 1, 100), 25, true);
    const gaps = even.map((p, k) => abs(sub(p, even[(k + 1) % 25])));
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(1e-3);
  });
});
