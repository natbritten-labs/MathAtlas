import { describe, expect, it } from 'vitest';
import {
  GIBBS_FRACTION,
  PARSEVAL,
  dirichletKernel,
  fejerKernel,
  kernelL1,
  lebesgueConstant,
  overshootFraction,
  parsevalPartials,
  sineIntegral,
  squareFejer,
  squarePartial,
  squarePeak,
  zetaPartial,
  type ParsevalId,
} from '@/lib/fourier/gibbs';

describe('the sine integral and the Gibbs constant', () => {
  it('Si(π) = 1.851937052…, and the overshoot fraction is 0.0894898722…', () => {
    expect(sineIntegral(Math.PI)).toBeCloseTo(1.8519370519824663, 13);
    expect(sineIntegral(0)).toBe(0);
    expect(sineIntegral(-1)).toBeCloseTo(-0.946083070367183, 13);
    // The quadrature branch agrees with the known value Si(10) = 1.658347594218874.
    expect(sineIntegral(10)).toBeCloseTo(1.658347594218874, 8);
    expect(GIBBS_FRACTION).toBeCloseTo(0.0894898722, 9);
  });
});

describe('the Gibbs phenomenon for the square wave', () => {
  it('the first peak sits at π/(N + 1) for odd N', () => {
    for (const n of [5, 21, 101]) expect(squarePeak(n).x).toBeCloseTo(Math.PI / (n + 1), 6);
  });

  it('the overshoot does not shrink: it tends to Si(π)/π − ½ of the jump', () => {
    const o = [9, 49, 199, 999].map((n) => overshootFraction(n));
    for (const v of o) expect(v).toBeGreaterThan(0.089);
    expect(o[3]).toBeCloseTo(GIBBS_FRACTION, 5);
    // It approaches from above, decreasing.
    for (let i = 1; i < o.length; i++) expect(o[i]).toBeLessThan(o[i - 1]);
  });

  it('Fejér means never overshoot, and still converge away from the jump', () => {
    for (const n of [5, 50, 300]) {
      expect(squarePeak(n, true).value).toBeLessThanOrEqual(1 + 1e-12);
      expect(overshootFraction(n, true)).toBeLessThanOrEqual(0);
    }
    expect(squareFejer(1, 2000)).toBeCloseTo(1, 2);
    expect(squarePartial(1, 2001)).toBeCloseTo(1, 3);
  });
});

describe('Dirichlet and Fejér kernels', () => {
  it('match their defining sums', () => {
    const n = 7;
    for (const x of [0.3, 1.1, -2.4]) {
      let d = 1;
      for (let k = 1; k <= n; k++) d += 2 * Math.cos(k * x);
      expect(dirichletKernel(x, n)).toBeCloseTo(d, 11);
      let f = 0;
      for (let m = 0; m <= n; m++) f += dirichletKernel(x, m);
      expect(fejerKernel(x, n)).toBeCloseTo(f / (n + 1), 11);
    }
    expect(dirichletKernel(0, 7)).toBe(15);
    expect(fejerKernel(0, 7)).toBe(8);
  });

  it('both integrate to 1, but only the Fejér kernel is positive', () => {
    let dSum = 0;
    let fSum = 0;
    const steps = 20000;
    let fMin = Infinity;
    let dMin = Infinity;
    for (let i = 0; i < steps; i++) {
      const x = -Math.PI + ((i + 0.5) * 2 * Math.PI) / steps;
      dSum += dirichletKernel(x, 10);
      const f = fejerKernel(x, 10);
      fSum += f;
      fMin = Math.min(fMin, f);
      dMin = Math.min(dMin, dirichletKernel(x, 10));
    }
    expect(dSum / steps).toBeCloseTo(1, 6);
    expect(fSum / steps).toBeCloseTo(1, 6);
    expect(fMin).toBeGreaterThanOrEqual(0);
    expect(dMin).toBeLessThan(-2);
    expect(kernelL1((x) => fejerKernel(x, 25))).toBeCloseTo(1, 4);
  });

  it('Lebesgue constants: L₀ = 1, L₁ = 1/3 + 2√3/π, and growth like (4/π²) ln N', () => {
    expect(lebesgueConstant(0)).toBeCloseTo(1, 6);
    expect(lebesgueConstant(1)).toBeCloseTo(1 / 3 + (2 * Math.sqrt(3)) / Math.PI, 5);
    const l100 = lebesgueConstant(100);
    const l1000 = lebesgueConstant(1000);
    expect((l1000 - l100) / Math.log(10)).toBeCloseTo(4 / Math.PI ** 2, 2);
  });

  it('the closed form for the Lebesgue constants agrees with integrating |D_N| finely', () => {
    for (const n of [0, 1, 2, 5, 13, 40]) {
      const integral = kernelL1((x) => dirichletKernel(x, n), 400000);
      expect(Math.abs(lebesgueConstant(n) - integral)).toBeLessThan(1e-6);
    }
  });
});

describe("Parseval's identity and the zeta values", () => {
  it('every case converges to its energy', () => {
    for (const id of Object.keys(PARSEVAL) as ParsevalId[]) {
      const c = PARSEVAL[id];
      const p = parsevalPartials(c, 100000);
      expect(p[p.length - 1]).toBeCloseTo(c.energy, 3);
      expect(c.estimate(p[p.length - 1])).toBeCloseTo(c.target, 3);
    }
  });

  it('the square wave gives π²/6 and the triangle π⁴/90', () => {
    expect(PARSEVAL.square.target).toBeCloseTo(zetaPartial(2, 1e6), 5);
    expect(PARSEVAL.triangle.target).toBeCloseTo(zetaPartial(4, 2000), 9);
    // The sawtooth's estimate after N terms is exactly the zeta partial sum.
    const p = parsevalPartials(PARSEVAL.sawtooth, 50);
    expect(PARSEVAL.sawtooth.estimate(p[50])).toBeCloseTo(zetaPartial(2, 50), 12);
  });

  it('the energy integrals agree with numerical integration of f²', () => {
    const steps = 200000;
    const int = (f: (x: number) => number) => {
      let s = 0;
      for (let i = 0; i < steps; i++) s += f(-Math.PI + ((i + 0.5) * 2 * Math.PI) / steps) ** 2;
      return (s * (2 * Math.PI)) / steps / Math.PI;
    };
    expect(int(() => 1)).toBeCloseTo(PARSEVAL.square.energy, 8);
    expect(int((x) => x)).toBeCloseTo(PARSEVAL.sawtooth.energy, 6);
    expect(int((x) => Math.abs(x))).toBeCloseTo(PARSEVAL.triangle.energy, 6);
  });

});
