import { describe, expect, it, vi } from 'vitest';
import { Complex, cabs, cmul, complex, csub } from '@/lib/rh/complex';
import { integrate } from '@/lib/rh/numerics';
import { eta, zeta, zetaReal } from '@/lib/rh/zeta';
import {
  ACCELERATED_ETA_LEFT_EDGE,
  CUTOFFS,
  MAX_BERNOULLI_TERMS,
  ROAD_TOLERANCE,
  acceleratedEtaTerms,
  bernoulliNumbers,
  convergenceAbscissa,
  correctedPartialSums,
  cutoffMoment,
  cutoffMomentByQuadrature,
  etaAccelerated,
  etaFactor,
  etaPartialSum,
  eulerMaclaurinCorrection,
  eulerMaclaurinTerms,
  formatFraction,
  fractionValue,
  gaussLegendre,
  log10EtaTermsNeeded,
  maxCutoffScale,
  powerSum,
  roadAlternating,
  roadEulerMaclaurin,
  roadMirror,
  smoothedSum,
  zetaAtNegativeInteger,
} from '@/lib/rh/continuation';

vi.setConfig({ testTimeout: 30_000 });

const dist = (a: Complex, b: Complex) => cabs(csub(a, b));

describe('partial sums and Euler–Maclaurin corrections', () => {
  const POINTS = [complex(0.5, 14), complex(-0.5, 3), complex(0.2, 30)];

  it('raw partial sums left of Re s = 1 do not converge, and three corrections bring them to ζ(s) within 1e-8', () => {
    // Level 3 = the integral term, the half term and the B₂ term, at N = 2000.
    for (const s of POINTS) {
      const table = correctedPartialSums(s, 2000, 3);
      const exact = zeta(s);
      const at = (level: number, n: number) => complex(table.re[level][n], table.im[level][n]);
      expect(dist(at(0, 2000), exact)).toBeGreaterThan(3);
      // The raw sums are not settling either: they are still moving at the end.
      expect(dist(at(0, 2000), at(0, 1990))).toBeGreaterThan(0.2);
      expect(dist(at(3, 2000), exact)).toBeLessThan(1e-8);
    }
  });

  it('five corrections reach 1e-8 by N = 60', () => {
    for (const s of POINTS) {
      const table = correctedPartialSums(s, 60, 5);
      expect(dist(complex(table.re[5][60], table.im[5][60]), zeta(s))).toBeLessThan(1e-8);
    }
  });

  it('each correction makes the error smaller by the predicted power of N', () => {
    const s = complex(0.5, 14);
    const exact = zeta(s);
    const table = correctedPartialSums(s, 1000, 5);
    const error = (level: number, n: number) => dist(complex(table.re[level][n], table.im[level][n]), exact);
    // Level 1 leaves ½N^(−s): size ½ N^(−½).
    expect(error(1, 1000)).toBeCloseTo(0.5 / Math.sqrt(1000), 4);
    // Level 2 leaves the B₂ term: |s|/12 · N^(−3/2).
    expect(error(2, 1000) / ((cabs(s) / 12) * 1000 ** -1.5)).toBeCloseTo(1, 2);
    for (let level = 1; level < 5; level++) expect(error(level + 1, 200)).toBeLessThan(error(level, 200) / 10);
    // The error after level L is the size of correction L + 1.
    expect(error(3, 200) / cabs(eulerMaclaurinCorrection(s, 200, 4))).toBeCloseTo(1, 1);
  });

  it('the raw sums converge to the right of 1 and the levels agree with a direct sum', () => {
    const s = complex(2, 5);
    const table = correctedPartialSums(s, 3000, 2);
    expect(dist(complex(table.re[0][3000], table.im[0][3000]), zeta(s))).toBeLessThan(1e-3);
    let direct = complex(0);
    for (let n = 1; n <= 10; n++) direct = { re: direct.re + n ** -2 * Math.cos(5 * Math.log(n)), im: direct.im - n ** -2 * Math.sin(5 * Math.log(n)) };
    expect(dist(complex(table.re[0][10], table.im[0][10]), direct)).toBeLessThan(1e-14);
    const withOne = complex(table.re[0][10] + eulerMaclaurinCorrection(s, 10, 1).re, table.im[0][10] + eulerMaclaurinCorrection(s, 10, 1).im);
    expect(dist(complex(table.re[1][10], table.im[1][10]), withOne)).toBeLessThan(1e-14);
  });

  it('pushes the edge of convergence left: 1, 0, −1, −3, −5, …', () => {
    expect([0, 1, 2, 3, 4, 5].map(convergenceAbscissa)).toEqual([1, 0, -1, -3, -5, -7]);
    // Just right of the edge the corrected sums shrink towards ζ; just left of it they grow away.
    for (let level = 1; level <= 4; level++) {
      const edge = convergenceAbscissa(level);
      for (const [offset, shrinks] of [
        [0.5, true],
        [-0.5, false],
      ] as const) {
        const s = complex(edge + offset, 6);
        const table = correctedPartialSums(s, 80, level);
        const exact = zeta(s);
        const e = (n: number) => dist(complex(table.re[level][n], table.im[level][n]), exact);
        if (shrinks) expect(e(80)).toBeLessThan(e(20) * 0.6);
        else expect(e(80)).toBeGreaterThan(e(20) * 1.6);
      }
    }
    expect(MAX_BERNOULLI_TERMS).toBeGreaterThanOrEqual(3);
  });
});

describe('the alternating series', () => {
  const POINTS = [complex(0.5, 14.134725), complex(0.25, 30), complex(2, 0), complex(0.75, 40), complex(0.1, 5), complex(3, 22)];

  it('accelerated, matches ζ to 1e-10 using 24 + ⌈|t|⌉ terms', () => {
    for (const s of POINTS) {
      const road = roadAlternating(s, true);
      expect(road.status).toBe('ok');
      expect(road.terms).toBe(24 + Math.ceil(Math.abs(s.im)));
      expect(road.terms).toBe(acceleratedEtaTerms(s));
      expect(road.terms).toBeLessThanOrEqual(64);
      expect(dist(road.value!, zeta(s))).toBeLessThan(1e-10);
      expect(dist(etaAccelerated(s), eta(s))).toBeLessThan(1e-10);
    }
  });

  it('raw, is far slower: 10,000 terms leave an error near ½ N^(−σ)', () => {
    for (const s of [complex(0.5, 14), complex(0.25, 30), complex(2, 0)]) {
      const error = dist(etaPartialSum(s, 10_000), eta(s));
      expect(error / (0.5 * 10_000 ** -s.re)).toBeCloseTo(1, 1);
      const road = roadAlternating(s, false);
      expect(road.status).toBe('ok');
      expect(road.terms).toBe(10_000);
      expect(dist(road.value!, zeta(s))).toBeLessThan(1.2 * road.errorEstimate);
    }
    // Ten digits on the critical line would need more than 10¹⁹ terms.
    expect(log10EtaTermsNeeded(0.5, 10)).toBeCloseTo(19.4, 1);
    expect(log10EtaTermsNeeded(2, 10)).toBeCloseTo(4.85, 2);
    expect(log10EtaTermsNeeded(0, 10)).toBe(Infinity);
  });

  it('is blocked at the zeros of 1 − 2^(1−s), which are zeros of η and not of ζ', () => {
    const s = complex(1, (2 * Math.PI) / Math.LN2);
    expect(cabs(etaFactor(s))).toBeLessThan(1e-12);
    expect(cabs(etaAccelerated(s))).toBeLessThan(1e-10);
    expect(cabs(zeta(s))).toBeGreaterThan(0.5);
    expect(roadAlternating(s, true).status).toBe('blocked');
    expect(roadAlternating(s, false).status).toBe('blocked');
  });

  it('diverges left of 0 raw; the weights carry it a little further', () => {
    expect(roadAlternating(complex(-0.5, 3), false).status).toBe('diverges');
    expect(roadAlternating(complex(ACCELERATED_ETA_LEFT_EDGE - 0.1, 3), true).status).toBe('diverges');
    for (let sigma = ACCELERATED_ETA_LEFT_EDGE + 0.05; sigma < 6; sigma += 0.37) {
      for (let t = 0.3; t <= 60; t += 3.1) {
        const s = complex(sigma, t);
        const road = roadAlternating(s, true);
        if (road.status !== 'ok') continue;
        const exact = zeta(s);
        expect(dist(road.value!, exact) / Math.max(1, cabs(exact))).toBeLessThan(ROAD_TOLERANCE);
      }
    }
    expect(roadAlternating(complex(-1.5, 12), true).status).toBe('ok');
  });
});

describe('the mirror road and the Euler–Maclaurin road', () => {
  it('the functional equation from the far side matches ζ to 1e-9', () => {
    for (const s of [complex(-0.5, 3), complex(0.2, 30), complex(0.5, 14), complex(-3, 7), complex(-6.5, 20), complex(0.9, 2)]) {
      const road = roadMirror(s);
      expect(road.status).toBe('ok');
      expect(road.terms).toBe(eulerMaclaurinTerms(complex(1 - s.re, -s.im)));
      const exact = zeta(s);
      expect(dist(road.value!, exact) / Math.max(1, cabs(exact))).toBeLessThan(1e-9);
    }
  });

  it('wherever a road claims a value, the value is right to the stated tolerance', () => {
    let okCount = 0;
    let refused = 0;
    for (let sigma = -12; sigma <= 6; sigma += 0.45) {
      for (let t = -6; t <= 40; t += 2.3) {
        const s = complex(sigma, t);
        const exact = zeta(s);
        const scale = Math.max(1, cabs(exact));
        for (const road of [roadEulerMaclaurin(s), roadMirror(s)]) {
          if (road.status === 'ok') {
            okCount++;
            expect(dist(road.value!, exact) / scale).toBeLessThan(10 * ROAD_TOLERANCE);
          } else {
            refused++;
            expect(road.value).toBeNull();
          }
        }
      }
    }
    expect(okCount).toBeGreaterThan(800);
    expect(refused).toBeGreaterThan(50);
  });

  it('along the real axis, integers included, no road claims a wrong value', () => {
    for (let i = -1200; i <= 600; i++) {
      const s = complex(i / 100, 0);
      if (i === 100) continue;
      const exact = zeta(s);
      const scale = Math.max(1, cabs(exact));
      for (const road of [roadEulerMaclaurin(s), roadMirror(s), roadAlternating(s, true), roadAlternating(s, false)]) {
        if (road.status !== 'ok') continue;
        const allowed = Math.max(10 * ROAD_TOLERANCE * scale, 1.5 * road.errorEstimate);
        expect(dist(road.value!, exact)).toBeLessThan(allowed);
      }
    }
  });

  it('three roads agree in the critical strip', () => {
    const s = complex(0.5, 21.022);
    const a = roadEulerMaclaurin(s).value!;
    const b = roadAlternating(s, true).value!;
    const c = roadMirror(s).value!;
    expect(dist(a, b)).toBeLessThan(1e-10);
    expect(dist(a, c)).toBeLessThan(1e-10);
    expect(dist(b, c)).toBeLessThan(1e-10);
    // That height is the second zero: all three are close to 0.
    expect(cabs(a)).toBeLessThan(1e-3);
  });

  it('refuses honestly: the pole, the mirror of the pole, and cancellation far to the left', () => {
    expect(roadEulerMaclaurin(complex(1, 0)).status).toBe('pole');
    expect(roadMirror(complex(0, 0)).status).toBe('pole');
    expect(roadMirror(complex(3, 0)).status).not.toBe('ok');
    // At s = 2, 4, … a zero of the sine meets a pole of Γ inside χ.
    expect(roadMirror(complex(2, 0)).status).toBe('pole');
    expect(roadMirror(complex(4, 0)).status).toBe('pole');
    expect(roadMirror(complex(2.01, 0)).status).toBe('ok');
    expect(roadEulerMaclaurin(complex(-11, 5)).status).toBe('cancellation');
    // ζ(0) = −½ by the direct road.
    expect(roadEulerMaclaurin(complex(0, 0)).value!.re).toBeCloseTo(-0.5, 11);
  });
});

describe('Bernoulli numbers and ζ at negative integers', () => {
  it('B₀ … B₁₂ are exact', () => {
    expect(bernoulliNumbers(12).map(formatFraction)).toEqual([
      '1',
      '1/2',
      '1/6',
      '0',
      '−1/30',
      '0',
      '1/42',
      '0',
      '−1/30',
      '0',
      '5/66',
      '0',
      '−691/2730',
    ]);
    expect(formatFraction(bernoulliNumbers(20)[20])).toBe('−174611/330');
  });

  it('ζ(−k) = −B₍ₖ₊₁₎/(k + 1) agrees with the continued function for k = 0 … 9', () => {
    expect([0, 1, 2, 3, 4, 5].map((k) => formatFraction(zetaAtNegativeInteger(k)))).toEqual(['−1/2', '−1/12', '0', '1/120', '0', '−1/252']);
    for (let k = 0; k <= 9; k++) {
      const exact = fractionValue(zetaAtNegativeInteger(k));
      const computed = zetaReal(-k);
      if (exact === 0) expect(Math.abs(computed)).toBeLessThan(1e-12);
      else expect(Math.abs(computed / exact - 1)).toBeLessThan(1e-9);
    }
  });

  it('the Euler–Maclaurin corrections at s = −k reproduce Faulhaber’s formula exactly', () => {
    // At s = −1 the corrections stop after B₂: 1 + … + N = N²/2 + N/2, and what is left over is ζ(−1).
    const table = correctedPartialSums(complex(-1, 0), 50, 3);
    for (const n of [1, 7, 50]) expect(table.re[3][n]).toBeCloseTo(-1 / 12, 10);
    const cubes = correctedPartialSums(complex(-3, 0), 30, 4);
    for (const n of [1, 5, 30]) expect(cubes.re[4][n]).toBeCloseTo(1 / 120, 8);
  });
});

describe('smoothed sums', () => {
  const SMOOTH = [CUTOFFS.exponential, CUTOFFS.gaussian, CUTOFFS.bump];

  it('quadrature is accurate and the closed-form moments match it', () => {
    expect(gaussLegendre(Math.sin, 0, Math.PI, 20)).toBeCloseTo(2, 12);
    for (const cutoff of Object.values(CUTOFFS)) {
      for (let k = 0; k <= 5; k++) {
        const closed = cutoffMoment(cutoff, k);
        // The sharp cutoff's jump sits on a panel boundary, so quadrature is exact for it too.
        expect(Math.abs(cutoffMomentByQuadrature(cutoff, k) / closed - 1)).toBeLessThan(1e-10);
      }
    }
    // The bump has no closed form: check Gauss–Legendre against Simpson's rule.
    for (let k = 0; k <= 5; k++) {
      const simpson = integrate((x) => x ** k * CUTOFFS.bump.w(x), 0, 1, 20_000);
      expect(Math.abs(cutoffMoment(CUTOFFS.bump, k) - simpson)).toBeLessThan(1e-9);
    }
    expect(cutoffMoment(CUTOFFS.gaussian, 0)).toBeCloseTo(Math.sqrt(Math.PI) / 2, 14);
    expect(cutoffMoment(CUTOFFS.gaussian, 4)).toBeCloseTo((3 * Math.sqrt(Math.PI)) / 8, 14);
    expect(cutoffMoment(CUTOFFS.gaussian, 5)).toBe(1);
  });

  it('every smooth cutoff leaves −1/12 for 1 + 2 + 3 + …, within 1e-4 at N = 2000', () => {
    for (const cutoff of SMOOTH) {
      const s = smoothedSum(1, cutoff, 2000);
      expect(Math.abs(s.constant + 1 / 12)).toBeLessThan(1e-4);
      expect(s.main).toBeGreaterThan(1e5);
      expect(s.sum - s.main).toBeCloseTo(s.constant, 6);
    }
    // The divergent parts differ from cutoff to cutoff; the constant does not.
    expect(cutoffMoment(CUTOFFS.exponential, 1)).toBe(1);
    expect(cutoffMoment(CUTOFFS.gaussian, 1)).toBe(0.5);
    expect(cutoffMoment(CUTOFFS.bump, 1)).toBeLessThan(0.2);
  });

  it('and −½, 0, 1/120, 0, −1/252 for the exponents 0, 2, 3, 4, 5', () => {
    for (let k = 0; k <= 5; k++) {
      const exact = fractionValue(zetaAtNegativeInteger(k));
      const N = maxCutoffScale(k);
      for (const cutoff of SMOOTH) {
        expect(Math.abs(smoothedSum(k, cutoff, N).constant - exact)).toBeLessThan(1e-4);
      }
    }
    expect(maxCutoffScale(0)).toBe(2000);
    expect(maxCutoffScale(3)).toBe(200);
  });

  it('the constant is the same at non-integer N for a smooth cutoff', () => {
    for (const N of [150.5, 333.3, 1000.75]) {
      expect(Math.abs(smoothedSum(1, CUTOFFS.gaussian, N).constant + 1 / 12)).toBeLessThan(1e-6);
      expect(Math.abs(smoothedSum(1, CUTOFFS.bump, N).constant + 1 / 12)).toBeLessThan(1e-5);
    }
  });

  it('cutoffs that are not smooth fail', () => {
    // The sharp cutoff: 1 + … + N − N²/2 = N/2, which grows.
    expect(smoothedSum(1, CUTOFFS.sharp, 2000).constant).toBeCloseTo(1000, 8);
    expect(smoothedSum(1, CUTOFFS.sharp, 2000).sum).toBe(powerSum(1, 2000));
    expect(powerSum(1, 2000)).toBe((2000 * 2001) / 2);
    // The ramp settles, on the wrong number: Σ n(1 − n/N) = N²/6 − 1/6 exactly.
    for (const N of [10, 200, 2000]) expect(smoothedSum(1, CUTOFFS.ramp, N).constant).toBeCloseTo(-1 / 6, 8);
    // (1 − x)² is smooth enough for k = 1 at whole N, and not for k = 3.
    expect(smoothedSum(1, CUTOFFS.quadratic, 500).constant).toBeCloseTo(-1 / 12, 8);
    const cubic = smoothedSum(3, CUTOFFS.quadratic, 200).constant;
    expect(Math.abs(cubic - 1 / 120)).toBeGreaterThan(0.01);
    // At a non-integer N the ramp does not even settle: it depends on the fractional part.
    const a = smoothedSum(1, CUTOFFS.ramp, 1000.5).constant;
    expect(Math.abs(a + 1 / 6)).toBeGreaterThan(0.01);
  });

  it('1 + 2 + … + N is never anywhere near −1/12', () => {
    for (const N of [1, 10, 1000]) expect(powerSum(1, N)).toBe((N * (N + 1)) / 2);
    expect(powerSum(3, 10)).toBe(3025);
    expect(cabs(cmul(complex(1), complex(powerSum(0, 7))))).toBe(7);
  });
});
