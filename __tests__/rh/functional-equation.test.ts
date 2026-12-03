import { describe, expect, it } from 'vitest';
import { Complex, cabs, cexp, cmul, complex, conj, csub } from '@/lib/rh/complex';
import { integrate } from '@/lib/rh/numerics';
import { logGamma, xi, zeta, zetaZeros, hardyZ } from '@/lib/rh/zeta';
import {
  ALL_XI_FACTORS,
  chiSize,
  chiSizeApprox,
  completedZetaFromTheta,
  jacobiTheta,
  omega,
  poissonFunction,
  poissonSpaceSum,
  poissonTransformPartial,
  poissonTransformSum,
  poissonTransformTerm,
  riemannIntegral,
  riemannIntegrand,
  riemannXi,
  symmetricPartners,
  thetaTerm,
  thetaTermCount,
  xiEnvelope,
  xiFactorScale,
  xiFromTheta,
  xiProduct,
  xiRescaled,
  zetaWithoutMirror,
} from '@/lib/rh/functional-equation';

const relative = (a: Complex, b: Complex) => cabs(csub(a, b)) / cabs(b);

describe('Jacobi’s theta function', () => {
  it('satisfies θ(1/x) = √x θ(x) to 1e-13 at ten values of x', () => {
    for (const x of [0.002, 0.05, 0.1, 0.3, 0.7, 1, 1.9, 4, 9.5, 20]) {
      const ratio = jacobiTheta(1 / x) / (Math.sqrt(x) * jacobiTheta(x));
      expect(Math.abs(ratio - 1)).toBeLessThan(1e-13);
    }
  });

  it('has the known value θ(1) = π^(1/4) / Γ(3/4)', () => {
    const gammaThreeQuarters = Math.exp(logGamma(complex(0.75)).re);
    expect(jacobiTheta(1)).toBeCloseTo(Math.PI ** 0.25 / gammaThreeQuarters, 13);
    expect(jacobiTheta(1)).toBeCloseTo(1.086434811213308, 14);
  });

  it('is 1 + 2ω, and for large x is its n = 0 term alone', () => {
    for (const x of [0.05, 0.5, 1, 3]) expect(jacobiTheta(x)).toBeCloseTo(1 + 2 * omega(x), 13);
    expect(jacobiTheta(20)).toBe(1);
    expect(omega(20)).toBeCloseTo(Math.exp(-20 * Math.PI), 40);
    expect(omega(20)).toBeGreaterThan(0);
  });

  it('counts the terms that matter: one for large x, hundreds for small x', () => {
    expect(thetaTermCount(20)).toBe(1);
    expect(thetaTermCount(1)).toBe(7);
    expect(thetaTermCount(0.05)).toBe(31);
    expect(thetaTermCount(0.002)).toBeGreaterThan(150);
    // The count is right: the last term kept is above the threshold and the next one below it.
    for (const x of [0.002, 0.05, 0.4, 1, 3]) {
      const reach = (thetaTermCount(x) - 1) / 2;
      expect(thetaTerm(reach, x)).toBeGreaterThan(1e-16);
      expect(thetaTerm(reach + 1, x)).toBeLessThan(1e-16);
    }
  });
});

describe('Poisson summation', () => {
  it('holds to 1e-10 for Gaussians of several widths and shifts', () => {
    for (const width of [0.15, 0.4, 1, 2.5, 6]) {
      for (const shift of [0, 0.25, 0.5, 0.77]) {
        const fn = poissonFunction('gaussian', width, shift);
        expect(Math.abs(poissonSpaceSum(fn).sum - poissonTransformSum(fn).sum)).toBeLessThan(1e-10);
      }
    }
  });

  it('for an unshifted Gaussian is the theta identity', () => {
    for (const x of [0.2, 1, 3.3]) {
      const fn = poissonFunction('gaussian', 1 / Math.sqrt(x), 0);
      expect(poissonSpaceSum(fn).sum).toBeCloseTo(jacobiTheta(x), 12);
      expect(poissonTransformSum(fn).sum).toBeCloseTo(jacobiTheta(1 / x) / Math.sqrt(x), 12);
    }
  });

  it('holds to 1e-10 for the two-sided exponential, whose transform is 2w/(1 + 4π²w²ξ²)', () => {
    for (const width of [0.15, 0.7, 1, 2.5, 6]) {
      for (const shift of [0, 0.3, 0.5, 0.77]) {
        const fn = poissonFunction('exponential', width, shift);
        const space = poissonSpaceSum(fn).sum;
        expect(Math.abs(space - poissonTransformSum(fn).sum)).toBeLessThan(1e-10);
        // The space side is two geometric series.
        const q = Math.exp(-1 / width);
        const exact = (Math.exp(-shift / width) + Math.exp(-(1 - shift) / width)) / (1 - q);
        expect(space).toBeCloseTo(exact, 11);
      }
    }
  });

  it('holds for the triangle, and the closed form of its transform side matches a brute-force sum', () => {
    for (const width of [0.3, 0.7, 1, 2.5, 6]) {
      for (const shift of [0, 0.3, 0.77]) {
        const fn = poissonFunction('triangle', width, shift);
        const space = poissonSpaceSum(fn).sum;
        expect(Math.abs(space - poissonTransformSum(fn).sum)).toBeLessThan(1e-10);
        expect(Math.abs(space - poissonTransformPartial(fn, 20000))).toBeLessThan(2e-5);
      }
    }
  });

  it('uses the right transforms: each agrees with a numerical Fourier integral', () => {
    const cases: [Parameters<typeof poissonFunction>[0], number, number, number][] = [
      ['gaussian', 0.8, 0.3, 12],
      ['exponential', 0.6, 0.2, 30],
      ['triangle', 1.7, 0.4, 2.2],
    ];
    for (const [family, width, shift, reach] of cases) {
      const fn = poissonFunction(family, width, shift);
      for (const k of [0, 1, 2, 3]) {
        // Re f̂(k) = ∫ f(x) cos(2πkx) dx, integrated in two halves so that the kink at the centre is an endpoint.
        const g = (x: number) => fn.f(x) * Math.cos(2 * Math.PI * k * x);
        const numeric = integrate(g, shift - reach, shift, 20000) + integrate(g, shift, shift + reach, 20000);
        expect(numeric).toBeCloseTo(poissonTransformTerm(fn, k), 8);
      }
    }
  });

  it('shows the slow side honestly: partial sums of a 1/k² transform approach the limit like 1/K', () => {
    const fn = poissonFunction('exponential', 1, 0);
    const limit = poissonTransformSum(fn).sum;
    const shortBy = (K: number) => limit - poissonTransformPartial(fn, K);
    expect(shortBy(100)).toBeGreaterThan(0);
    expect(shortBy(100) / shortBy(1000)).toBeCloseTo(10, 0);
    expect(shortBy(100)).toBeCloseTo(1 / (Math.PI ** 2 * 100), 4);
  });
});

describe('Riemann’s integral for the completed zeta function', () => {
  const points: Complex[] = [
    complex(2, 0),
    complex(0.5, 3),
    complex(0.3, 5),
    complex(-3, 2),
    complex(-5, 10),
    complex(4, 15),
  ];

  it('gives ξ(s), computed by an unrelated route, to 1e-9 at six complex points', () => {
    for (const s of points) expect(relative(xiFromTheta(s), xi(s))).toBeLessThan(1e-9);
  });

  it('equals π^(−s/2) Γ(s/2) ζ(s), including left of Re s = 0', () => {
    for (const s of points) {
      const lg = logGamma({ re: s.re / 2, im: s.im / 2 });
      const lnPi = Math.log(Math.PI);
      const direct = cmul(cexp({ re: lg.re - (s.re / 2) * lnPi, im: lg.im - (s.im / 2) * lnPi }), zeta(s));
      expect(relative(completedZetaFromTheta(s), direct)).toBeLessThan(1e-9);
    }
  });

  it('keeps an absolute error near 1e-15 up to height 30, where the answer itself is of size 1e-8', () => {
    // The integrand is of size 0.01 and the integral cancels down to e^(−πt/4): digits are lost, visibly.
    for (const s of [complex(0.5, 30), complex(0.2, 30), complex(0.8, 22)]) {
      const exact = xi(s);
      expect(cabs(csub(xiFromTheta(s), exact))).toBeLessThan(1e-13);
      expect(relative(xiFromTheta(s), exact)).toBeLessThan(1e-6);
    }
  });

  it('is unchanged under s → 1 − s to 1e-12', () => {
    for (const s of [...points, complex(0.5, 30), complex(7, 21)]) {
      const mirror = complex(1 - s.re, -s.im);
      const a = xiFromTheta(s);
      const b = xiFromTheta(mirror);
      expect(cabs(csub(a, b))).toBeLessThan(1e-12 * Math.max(1, cabs(a)));
      const p = riemannIntegral(s).value;
      const q = riemannIntegral(mirror).value;
      expect(cabs(csub(p, q))).toBeLessThan(1e-12 * Math.max(1, cabs(p)));
    }
  });

  it('has an integrand that decays like e^(−πx) and a quadrature that does not depend on the panel count', () => {
    const s = complex(0.5, 10);
    expect(cabs(riemannIntegrand(s, 12))).toBeLessThan(1e-15);
    expect(riemannIntegral(s).cutoff).toBeGreaterThanOrEqual(14);
    // An independent check of the quadrature: Simpson's rule in u = ln x on a fine grid.
    const cutoff = Math.log(riemannIntegral(s).cutoff);
    const re = integrate((u) => riemannIntegrand(s, Math.exp(u)).re * Math.exp(u), 0, cutoff, 20000);
    const im = integrate((u) => riemannIntegrand(s, Math.exp(u)).im * Math.exp(u), 0, cutoff, 20000);
    const value = riemannIntegral(s).value;
    expect(Math.hypot(value.re - re, value.im - im)).toBeLessThan(1e-13);
  });
});

describe('ξ as a product of four factors', () => {
  it('with every factor on is ξ(s), right of the mirror line', () => {
    for (const s of [complex(2, 0), complex(0.5, 14), complex(0.8, 25), complex(5, 9), complex(6.5, 33)]) {
      expect(relative(xiProduct(s, ALL_XI_FACTORS), xi(s))).toBeLessThan(1e-10);
    }
  });

  it('computes ζ left of zero without the functional equation, to seven figures or better', () => {
    let worst = 0;
    for (let re = -5.5; re < 0; re += 0.5) {
      for (let im = 0.3; im <= 34; im += 1.7) {
        const s = complex(re, im);
        worst = Math.max(worst, relative(zetaWithoutMirror(s), zeta(s)));
      }
    }
    expect(worst).toBeLessThan(1e-7);
  });

  it('is symmetric across the fold σ = ½ although nothing in the computation assumes it', () => {
    let worst = 0;
    for (let re = 0.6; re <= 6.5; re += 0.59) {
      for (let im = 0.3; im <= 34; im += 2.1) {
        // Mirror in the line σ = ½ is s → 1 − s̄, and ξ(1 − s̄) is the conjugate of ξ(s).
        const right = xiProduct(complex(re, im), ALL_XI_FACTORS);
        const left = xiProduct(complex(1 - re, im), ALL_XI_FACTORS);
        worst = Math.max(worst, cabs(csub(right, conj(left))) / cabs(right));
      }
    }
    expect(worst).toBeLessThan(1e-6);
  });

  it('is not symmetric once a factor is removed', () => {
    const s = complex(3, 12);
    const m = complex(-2, 12);
    const mismatch = (factors: typeof ALL_XI_FACTORS) => {
      const right = xiProduct(s, factors);
      const left = xiProduct(m, factors);
      return cabs(csub(right, conj(left))) / (cabs(right) + cabs(left));
    };
    for (const off of ['zeta', 'gamma', 'piPower'] as const) {
      expect(mismatch({ ...ALL_XI_FACTORS, [off]: false })).toBeGreaterThan(0.05);
    }
    // The polynomial ½ s(s − 1) is symmetric by itself: it only removes the two poles.
    expect(mismatch({ ...ALL_XI_FACTORS, polynomial: false })).toBeLessThan(1e-9);
    expect(mismatch({ zeta: false, gamma: false, piPower: false, polynomial: true })).toBeLessThan(1e-14);
  });

  it('cancels the trivial zeros against the poles of Γ(s/2), and the pole of ζ against s − 1', () => {
    // ζ alone is nearly zero beside s = −2 and −4; ξ there is of ordinary size.
    for (const x of [-2, -4]) {
      const s = complex(x + 1e-6, 0);
      expect(cabs(xiProduct(s, { zeta: true, gamma: false, piPower: false, polynomial: false }))).toBeLessThan(1e-6);
      expect(cabs(xiProduct(s, { zeta: false, gamma: true, piPower: false, polynomial: false }))).toBeGreaterThan(1e4);
      expect(relative(xiProduct(s, ALL_XI_FACTORS), xi(s))).toBeLessThan(1e-4);
    }
    const nearPole = complex(1 + 1e-7, 0);
    expect(cabs(zetaWithoutMirror(nearPole))).toBeGreaterThan(1e6);
    expect(xiProduct(nearPole, ALL_XI_FACTORS).re).toBeCloseTo(0.5, 6);
  });

  it('has a picture scale that is positive and equal to the envelope on the line when ζ is the only thing left out', () => {
    for (const t of [0, 5, 20, 34]) {
      expect(xiFactorScale(t, ALL_XI_FACTORS)).toBeCloseTo(xiEnvelope(0.5, t), 15);
      expect(xiFactorScale(-t, ALL_XI_FACTORS)).toBe(xiFactorScale(t, ALL_XI_FACTORS));
    }
    expect(xiFactorScale(12, { zeta: true, gamma: false, piPower: false, polynomial: false })).toBe(1);
  });
});

describe('Riemann’s Ξ(t) = ξ(½ + it)', () => {
  it('is real: the imaginary part of ξ on the line is below 1e-12 of its size', () => {
    for (const t of [0.5, 3, 10, 17.3, 28, 41, 59]) {
      const value = xi(complex(0.5, t));
      expect(Math.abs(value.im)).toBeLessThan(1e-12 * Math.abs(value.re));
    }
  });

  it('is even, and Ξ(0) = ξ(½) = 0.4971207781…', () => {
    for (const t of [1, 7.7, 20, 33]) expect(riemannXi(-t)).toBeCloseTo(riemannXi(t), 14);
    expect(riemannXi(0)).toBeCloseTo(0.4971207781883141, 12);
  });

  it('changes sign exactly at the first ten zeros, and nowhere else below them', () => {
    const zeros = zetaZeros(10);
    expect(zeros[0]).toBeCloseTo(14.134725141734693, 8);
    let previous = 0;
    let sign = Math.sign(riemannXi(0));
    expect(sign).toBe(1);
    for (const gamma of zeros) {
      // No sign change strictly between consecutive zeros…
      for (let i = 1; i < 40; i++) {
        const t = previous + ((gamma - 1e-6 - previous) * i) / 40;
        expect(Math.sign(riemannXi(t))).toBe(sign);
      }
      // …and one at each zero.
      expect(Math.sign(riemannXi(gamma + 1e-6))).toBe(-sign);
      sign = -sign;
      previous = gamma + 1e-6;
    }
  });

  it('rescaled by its envelope is minus Hardy’s Z on the line, and has the size of ζ off it', () => {
    for (const t of [2, 9, 15, 26.5, 48]) {
      const value = xiRescaled(0.5, t);
      expect(value.re).toBeCloseTo(-hardyZ(t), 9);
      expect(Math.abs(value.im)).toBeLessThan(1e-11);
    }
    for (const [sigma, t] of [
      [0.7, 20],
      [0.9, 33],
      [0.6, 5],
    ]) {
      expect(cabs(xiRescaled(sigma, t))).toBeCloseTo(cabs(zeta(complex(sigma, t))), 10);
    }
    // Off the line both parts are present: the curve leaves the real axis.
    expect(Math.abs(xiRescaled(0.7, 20).im)).toBeGreaterThan(0.1);
  });
});

describe('the partners of a point', () => {
  it('are four off the line, two on it or on the real axis, and one at ½', () => {
    expect(symmetricPartners(complex(0.7, 20))).toHaveLength(4);
    expect(symmetricPartners(complex(0.5, 20))).toHaveLength(2);
    expect(symmetricPartners(complex(0.2, 0))).toHaveLength(2);
    expect(symmetricPartners(complex(0.5, 0))).toHaveLength(1);
    const four = symmetricPartners(complex(0.7, 20));
    expect(four).toContainEqual({ re: 0.30000000000000004, im: -20 });
    expect(four).toContainEqual({ re: 0.7, im: -20 });
    expect(four).toContainEqual({ re: 0.30000000000000004, im: 20 });
  });

  it('carry equal or conjugate values of ξ, to 1e-10', () => {
    for (const s of [complex(0.7, 20), complex(0.12, 9.5), complex(0.9, 31), complex(0.5, 14.5)]) {
      const here = xi(s);
      for (const p of symmetricPartners(s)) {
        const there = xi(p);
        // Same imaginary part: the mirror point, value conjugated. Opposite: s̄ (conjugated) or 1 − s (equal).
        const conjugated = p.im === s.im ? p.re !== s.re : p.re === s.re;
        const expected = conjugated ? conj(here) : here;
        expect(cabs(csub(there, expected))).toBeLessThan(1e-10 * cabs(here));
      }
    }
  });

  it('agree even when ξ is computed with no symmetry built in', () => {
    const s = complex(0.8, 17);
    const here = xiFromTheta(s);
    expect(relative(xiProduct(complex(0.2, 17), ALL_XI_FACTORS), conj(here))).toBeLessThan(1e-9);
    expect(relative(xiProduct(complex(0.8, 17), ALL_XI_FACTORS), here)).toBeLessThan(1e-9);
  });
});

describe('the size of χ(s)', () => {
  it('is exactly 1 on the critical line', () => {
    for (const t of [0.3, 2, 14.1347, 50, 333, 2000]) expect(chiSize(0.5, t)).toBeCloseTo(1, 11);
  });

  it('matches (t/2π)^(½ − σ) within 1% for t ≥ 50', () => {
    for (const t of [50, 120, 1000]) {
      for (const sigma of [-3, -1, 0, 0.3, 0.8, 1.5, 4]) {
        expect(chiSize(sigma, t) / chiSizeApprox(sigma, t)).toBeGreaterThan(0.99);
        expect(chiSize(sigma, t) / chiSizeApprox(sigma, t)).toBeLessThan(1.01);
      }
    }
  });

  it('is the ratio |ζ(s)| / |ζ(1 − s)|, and its reflection is its reciprocal', () => {
    for (const [sigma, t] of [
      [-2, 12],
      [0.2, 30],
      [1.7, 45],
    ]) {
      const ratio = cabs(zeta(complex(sigma, t))) / cabs(zeta(complex(1 - sigma, -t)));
      expect(chiSize(sigma, t) / ratio).toBeCloseTo(1, 9);
      expect(chiSize(sigma, t) * chiSize(1 - sigma, t)).toBeCloseTo(1, 10);
    }
  });
});
