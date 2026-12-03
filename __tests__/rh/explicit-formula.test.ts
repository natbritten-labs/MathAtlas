import { describe, expect, it, vi } from 'vitest';
import { cabs, cdiv, cexp, complex, csub, type Complex } from '@/lib/rh/complex';
import { integrate } from '@/lib/rh/numerics';
import { zetaZeros, zetaZerosUpTo } from '@/lib/rh/zeta';
import { chebyshevPsi, expIntegral, li, primeCounts, psiFromZeros, psiMidpoint, riemannR } from '@/lib/rh/primes';
import {
  errorAwayFromJumps,
  expIntegralComplex,
  highestPeak,
  makePiGrid,
  makePrimeSpectrum,
  makeWaveGrid,
  midpointValue,
  mobiusTerms,
  poleRipple,
  primePowerTerms,
  psiSmoothTerms,
  riemannJ,
  riemannJSmooth,
  riemannJTable,
  riemannPi,
  riemannPiSmooth,
  spectrumDirect,
  spectrumValues,
  stepPiGrid,
  stepPrimeSpectrum,
  stepWaveGrid,
  termsUpTo,
  trivialZeroIntegral,
  uniformGrid,
  zeroTermAmplitude,
  zeroTermOfJ,
} from '@/lib/rh/explicit-formula';

vi.setConfig({ testTimeout: 30_000 });

/** Ei(z) = Ei(1) + ∫₁^z e^t/t dt along the straight line from 1 to z, by Simpson's rule. */
function eiByQuadrature(z: Complex, n = 40000): Complex {
  const step = csub(z, complex(1));
  const f = (u: number) => {
    const t = complex(1 + step.re * u, step.im * u);
    return cdiv(cexp(t), t);
  };
  const re = integrate((u) => f(u).re, 0, 1, n);
  const im = integrate((u) => f(u).im, 0, 1, n);
  return { re: expIntegral(1) + re * step.re - im * step.im, im: re * step.im + im * step.re };
}

describe('the exponential integral of a complex number', () => {
  it('agrees with the real Ei on the positive real axis, by all three methods', () => {
    // Power series below 40, asymptotic series from 40 on.
    for (const x of [0.5, 1, 3, 10, 30, 39.9, 41, 60]) {
      const z = expIntegralComplex(complex(x));
      expect(z.im).toBe(0);
      expect(Math.abs(z.re / expIntegral(x) - 1)).toBeLessThan(1e-14);
    }
    // On the negative real axis it is the real −E₁(−x): Ei(−1) = −0.219383934395520…
    expect(expIntegralComplex(complex(-1)).re).toBeCloseTo(-0.21938393439552, 13);
    expect(expIntegralComplex(complex(-1)).im).toBe(0);
  });

  it('has the right branch: Ei(i) = Ci(1) + i(Si(1) + π/2)', () => {
    const z = expIntegralComplex(complex(0, 1));
    expect(z.re).toBeCloseTo(0.3374039229009681, 13);
    expect(z.im).toBeCloseTo(0.946083070367183 + Math.PI / 2, 13);
    // Conjugate symmetry, and the limits ±iπ far up and down the imaginary axis.
    const below = expIntegralComplex(complex(0, -1));
    expect(below.re).toBeCloseTo(z.re, 14);
    expect(below.im).toBeCloseTo(-z.im, 14);
    expect(expIntegralComplex(complex(-30, 5)).im).toBeCloseTo(Math.PI, 12);
    expect(expIntegralComplex(complex(-30, -5)).im).toBeCloseTo(-Math.PI, 12);
  });

  it('matches quadrature of e^t/t at complex points in every region', () => {
    const points: [number, number][] = [
      [0.35, 9.8], // the first zero at x = 2: continued fraction
      [2.3, 65], // the first zero at x = 100: asymptotic series
      [3, 2], // power series
      [-3, 4], // continued fraction, left half-plane
      [10, 9], // continued fraction near the edge of the power-series region
      [20, 9.3], // power series near that edge
      [1, -4.5], // lower half-plane
    ];
    for (const [re, im] of points) {
      const z = expIntegralComplex(complex(re, im));
      const q = eiByQuadrature(complex(re, im));
      expect(cabs(csub(z, q)) / cabs(q)).toBeLessThan(1e-9);
    }
  });

  it('satisfies Ei′(z) = e^z/z', () => {
    const h = 1e-4;
    for (const [re, im] of [[0.5, 14.1], [2, 3], [-2, 6], [6, 1], [1.7, 48], [30, 30]] as [number, number][]) {
      // Central differences along both axes: the function is analytic, so they agree.
      const dx = cdiv(csub(expIntegralComplex(complex(re + h, im)), expIntegralComplex(complex(re - h, im))), complex(2 * h));
      const dy = cdiv(csub(expIntegralComplex(complex(re, im + h)), expIntegralComplex(complex(re, im - h))), complex(0, 2 * h));
      const exact = cdiv(cexp(complex(re, im)), complex(re, im));
      expect(cabs(csub(dx, exact)) / cabs(exact)).toBeLessThan(1e-6);
      expect(cabs(csub(dy, exact)) / cabs(exact)).toBeLessThan(1e-6);
    }
  });

  it('is continuous where one method hands over to another', () => {
    // Across |z| = 40 (asymptotic series) and across |z| − Re z = 4 (power series).
    for (const angle of [0.2, 0.8, 1.5, 2.5]) {
      const inside = expIntegralComplex(complex(39.9999 * Math.cos(angle), 39.9999 * Math.sin(angle)));
      const outside = expIntegralComplex(complex(40.0001 * Math.cos(angle), 40.0001 * Math.sin(angle)));
      const slope = Math.exp(40 * Math.cos(angle)) / 40;
      expect(cabs(csub(outside, inside))).toBeLessThan(3e-4 * slope + 1e-12);
    }
    const a = expIntegralComplex(complex(10, 8.48));
    const b = expIntegralComplex(complex(10, 8.49));
    expect(cabs(csub(a, b))).toBeLessThan(0.011 * (Math.exp(10) / 13));
  });
});

describe('von Mangoldt’s formula as a running sum', () => {
  const zeros = zetaZeros(1000);
  const psi = chebyshevPsi(1000);

  it('adds zeros one at a time and agrees with the direct sum', () => {
    const xs = [2.5, 7, 19.5, 64, 150.25, 999.5];
    const grid = makeWaveGrid(xs);
    for (const K of [1, 10, 137, 1000]) {
      expect(stepWaveGrid(grid, zeros, K)).toBe(K);
      xs.forEach((x, i) => {
        const smooth = psiSmoothTerms(x);
        const value = smooth.main + smooth.constant + smooth.trivial + grid.sum[i];
        expect(Math.abs(value - psiFromZeros(x, zeros, K))).toBeLessThan(1e-12);
      });
    }
    // Taking zeros away again retraces the sum, and with none left it is exactly zero.
    stepWaveGrid(grid, zeros, 10);
    xs.forEach((x, i) => expect(Math.abs(grid.sum[i] - (psiFromZeros(x, zeros, 10) - psiFromZeros(x, [], 0)))).toBeLessThan(1e-11));
    stepWaveGrid(grid, zeros, 0);
    expect(Array.from(grid.sum).every((v) => v === 0)).toBe(true);
  });

  it('moves by at most the number of zeros it is allowed', () => {
    const grid = makeWaveGrid([10.5]);
    expect(stepWaveGrid(grid, zeros, 100, 7)).toBe(7);
    expect(stepWaveGrid(grid, zeros, 3, 2)).toBe(5);
    expect(stepWaveGrid(grid, zeros, 5000)).toBe(1000);
  });

  it('is within 0.5 of ψ at twenty points between the jumps below 200, with a thousand zeros', () => {
    // Measured: within 0.15 at fourteen of the twenty; the worst is 0.46 at 179.5, half a unit
    // from the primes 179 and 181, where the overshoot beside each jump has not yet died away.
    const xs = Array.from({ length: 20 }, (_, i) => 9.5 + 10 * i);
    const grid = makeWaveGrid(xs);
    stepWaveGrid(grid, zeros, 1000);
    xs.forEach((x, i) => {
      const smooth = psiSmoothTerms(x);
      const value = smooth.main + smooth.constant + smooth.trivial + grid.sum[i];
      expect(Math.abs(value - psiMidpoint(psi, x))).toBeLessThan(0.5);
    });
  });

  it('measures the error half-way between whole numbers, and it falls as zeros are added', () => {
    const xs = uniformGrid(2, 50, 4);
    expect(xs.length).toBe(193);
    expect(xs[2]).toBe(2.5);
    const grid = makeWaveGrid(xs);
    const errorWith = (K: number) => {
      stepWaveGrid(grid, zeros, K);
      return errorAwayFromJumps(
        xs,
        (i) => xs[i] - Math.log(2 * Math.PI) - 0.5 * Math.log(1 - 1 / (xs[i] * xs[i])) + grid.sum[i],
        (x) => midpointValue(psi, x),
      );
    };
    const none = errorWith(0);
    const thirty = errorWith(30);
    const thousand = errorWith(1000);
    expect(none.at - Math.floor(none.at)).toBe(0.5);
    expect(none.max).toBeGreaterThan(2);
    expect(thirty.max).toBeLessThan(none.max);
    // Measured: 0.87 with 30 zeros and 0.086 with 1000 on the window 2 … 50.
    expect(thirty.max).toBeLessThan(1);
    expect(thousand.max).toBeLessThan(0.1);
  });

  it('passes through the midpoint of each jump', () => {
    const grid = makeWaveGrid([7, 49, 97]);
    stepWaveGrid(grid, zeros, 1000);
    [7, 49, 97].forEach((x, i) => {
      const smooth = psiSmoothTerms(x);
      expect(midpointValue(psi, x)).toBe((psi[x] + psi[x - 1]) / 2);
      expect(Math.abs(smooth.main + smooth.constant + smooth.trivial + grid.sum[i] - midpointValue(psi, x))).toBeLessThan(0.3);
    });
  });
});

describe('the spectrum of the primes', () => {
  const terms = primePowerTerms(100000);
  const zeros = zetaZerosUpTo(200);
  const DT = 0.05;

  it('lists the prime powers', () => {
    expect(Array.from(terms.n.slice(0, 9))).toEqual([2, 3, 4, 5, 7, 8, 9, 11, 13]);
    expect(terms.amplitudes[2]).toBeCloseTo(Math.LN2 / 2, 14);
    // 9,592 primes and 108 higher prime powers below 10⁵.
    expect(terms.n.length).toBe(9700);
    expect(termsUpTo(terms, 100)).toBe(35);
    expect(termsUpTo(terms, 1.5)).toBe(0);
  });

  it('builds the sum by rotation and agrees with the direct cosine sum', () => {
    const spectrum = makePrimeSpectrum(200, DT);
    expect(stepPrimeSpectrum(spectrum, terms, termsUpTo(terms, 1000), 50)).toBe(50);
    stepPrimeSpectrum(spectrum, terms, termsUpTo(terms, 100000));
    stepPrimeSpectrum(spectrum, terms, termsUpTo(terms, 1000));
    for (const options of [
      { taper: false, removePole: false },
      { taper: false, removePole: true },
      { taper: true, removePole: false },
      { taper: true, removePole: true },
    ]) {
      const values = spectrumValues(spectrum, 1000, options);
      for (const j of [0, 283, 1000, 3007, 4000]) {
        expect(Math.abs(values[j] - spectrumDirect(j * DT, terms, 1000, options))).toBeLessThan(1e-9);
      }
    }
    stepPrimeSpectrum(spectrum, terms, 0);
    expect(spectrum.cosSum.every((v) => v === 0)).toBe(true);
  });

  it('computes the ripple from the pole as the integral it stands for', () => {
    for (const taper of [false, true]) {
      for (const t of [0, 3.3, 14.1]) {
        const L = Math.log(500);
        // ∫₁^X w(y) y^(−½) cos(t ln y) dy with y = e^v.
        const direct = integrate((v) => (taper ? 1 - v / L : 1) * Math.exp(v / 2) * Math.cos(t * v), 0, L, 4000);
        expect(poleRipple(t, 500, taper)).toBeCloseTo(direct, 8);
      }
    }
  });

  it('has a peak within 0.15 of each of the first ten zeros, using only primes below 10⁵', () => {
    const spectrum = makePrimeSpectrum(200, DT);
    stepPrimeSpectrum(spectrum, terms, terms.n.length);
    const worst = (options: { taper: boolean; removePole: boolean }, count: number) => {
      const values = spectrumValues(spectrum, 100000, options);
      let offset = 0;
      for (const g of zeros.slice(0, count)) {
        const peak = highestPeak(values, DT, g - 0.4, g + 0.4);
        offset = Math.max(offset, peak ? Math.abs(peak.t - g) : Infinity);
      }
      return offset;
    };
    // With the pole's ripple taken out the peaks sit on the zeros (measured: within 0.011 sharp, 0.003 tapered).
    expect(worst({ taper: false, removePole: true }, 10)).toBeLessThan(0.03);
    expect(worst({ taper: true, removePole: true }, 10)).toBeLessThan(0.01);
    // Tapering alone nearly removes the ripple too.
    expect(worst({ taper: true, removePole: false }, 10)).toBeLessThan(0.02);
    // The raw sum with a sharp cutoff is the unclear case: the ripple from the pole, of
    // size 2√X/t, is larger than the peaks (ln X) and drags the maxima about (0.17 here).
    const raw = worst({ taper: false, removePole: false }, 10);
    expect(raw).toBeGreaterThan(0.05);
    expect(raw).toBeLessThan(0.4);
    // All 79 zeros below height 200 are found to within 0.15 once the ripple is gone.
    expect(zeros.length).toBe(79);
    expect(worst({ taper: false, removePole: true }, 79)).toBeLessThan(0.15);
    expect(worst({ taper: true, removePole: true }, 79)).toBeLessThan(0.15);
  });

  it('gives peaks of height about ln X, or ½ ln X when tapered', () => {
    const spectrum = makePrimeSpectrum(60, DT);
    stepPrimeSpectrum(spectrum, terms, terms.n.length);
    const L = Math.log(100000);
    const sharp = spectrumValues(spectrum, 100000, { taper: false, removePole: true });
    const tapered = spectrumValues(spectrum, 100000, { taper: true, removePole: true });
    for (const g of zeros.slice(0, 10)) {
      const a = highestPeak(sharp, DT, g - 0.4, g + 0.4);
      const b = highestPeak(tapered, DT, g - 0.4, g + 0.4);
      expect(Math.abs(a!.height / L - 1)).toBeLessThan(0.15);
      expect(Math.abs(b!.height / (L / 2) - 1)).toBeLessThan(0.2);
    }
  });

  it('cannot separate zeros closer than about 2π/ln X', () => {
    // The zeros at 111.03 and 111.87 are 0.84 apart; primes below 1,000 resolve about 0.9.
    const spectrum = makePrimeSpectrum(200, DT);
    stepPrimeSpectrum(spectrum, terms, termsUpTo(terms, 1000));
    const values = spectrumValues(spectrum, 1000, { taper: true, removePole: true });
    const missed = zeros.filter((g) => {
      const peak = highestPeak(values, DT, g - 0.4, g + 0.4);
      return !peak || Math.abs(peak.t - g) > 0.15;
    });
    expect(missed.length).toBeGreaterThan(0);
    expect(missed.length).toBeLessThan(6);
  });

  it('finds the top of a sampled peak by fitting a parabola', () => {
    const values = Array.from({ length: 200 }, (_, j) => 3 - (j * 0.1 - 7.23) ** 2);
    const peak = highestPeak(values, 0.1, 5, 9)!;
    expect(peak.t).toBeCloseTo(7.23, 10);
    expect(peak.height).toBeCloseTo(3, 10);
    expect(highestPeak(values, 0.1, 10, 12)).toBeNull();
  });
});

describe('Riemann’s formula for π(x)', () => {
  const zeros = zetaZeros(500);
  const J = riemannJTable(1000);
  const counts = primeCounts(1000);

  it('counts prime powers with weight 1/k, and Möbius inversion recovers π', () => {
    // 2, 3, 5, 7 count 1 each; 4 and 9 count ½; 8 counts ⅓.
    expect(J[10]).toBeCloseTo(4 + 1 + 1 / 3, 12);
    expect(J[1]).toBe(0);
    for (const x of [2.5, 10.5, 64.5, 100.5, 729.5, 999.5]) {
      let sum = 0;
      for (const { n, coefficient } of mobiusTerms(x)) sum += coefficient * J[Math.floor(Math.pow(x, 1 / n))];
      expect(sum).toBeCloseTo(counts[Math.floor(x)], 10);
    }
    expect(mobiusTerms(100).map((term) => term.n)).toEqual([1, 2, 3, 5, 6]);
    expect(mobiusTerms(64).map((term) => term.n)).toEqual([1, 2, 3, 5, 6]);
    expect(mobiusTerms(1.9)).toEqual([]);
  });

  it('computes the trivial-zero integral two ways', () => {
    for (const y of [2, 3.7, 20]) {
      const u = Math.log(y);
      // ∫_y^∞ dt/(t(t² − 1) ln t) with t = e^v.
      const direct = integrate((v) => 1 / (v * (Math.exp(2 * v) - 1)), u, u + 30, 20000);
      expect(trivialZeroIntegral(y)).toBeCloseTo(direct, 10);
    }
    expect(trivialZeroIntegral(2)).toBeCloseTo(0.1400101011, 9);
    // With every zero included J₀(2) is ½, the midpoint of its first jump; the smooth terms alone give 0.492.
    expect(riemannJSmooth(2)).toBeCloseTo(li(2) - Math.LN2 + 0.1400101011, 9);
  });

  it('gives each pair of zeros a term of size about 2√y/(|ρ| ln y)', () => {
    const g = zeros[0];
    let peak = 0;
    for (let y = 400; y < 600; y += 0.05) peak = Math.max(peak, Math.abs(zeroTermOfJ(y, g)) * Math.log(y) / Math.sqrt(y));
    const predicted = (zeroTermAmplitude(500, g) * Math.log(500)) / Math.sqrt(500);
    expect(predicted).toBeCloseTo(2 / Math.hypot(0.5, g), 12);
    expect(peak).toBeGreaterThan(predicted * 0.97);
    expect(peak).toBeLessThan(predicted * 1.03);
  });

  it('rebuilds J to within 0.1 between the jumps below 100, with 500 zeros', () => {
    // Measured: the worst case is 0.055.
    for (let x = 2.5; x < 100; x += 1) expect(Math.abs(riemannJ(x, zeros) - midpointValue(J, x))).toBeLessThan(0.1);
    // At a jump it converges to the midpoint.
    expect(Math.abs(riemannJ(23, zeros) - midpointValue(J, 23))).toBeLessThan(0.05);
  });

  it('rounds to the right number of primes', () => {
    for (const x of [20.5, 50.5, 100.5]) expect(Math.round(riemannPi(x, zeros))).toBe(counts[Math.floor(x)]);
    // Measured with 500 zeros: within 0.064 of π(x) at every half-integer below 100, and 0.052 at 500.5.
    for (let x = 2.5; x < 100; x += 1) expect(Math.abs(riemannPi(x, zeros) - counts[Math.floor(x)])).toBeLessThan(0.1);
    expect(Math.abs(riemannPi(500.5, zeros) - 95)).toBeLessThan(0.15);
    expect(Math.abs(riemannPi(23, zeros) - 8.5)).toBeLessThan(0.05);
    // Further out 500 zeros are not enough to round correctly everywhere: the worst case below 1,000 is about 0.5.
    let worst = 0;
    for (let x = 100.5; x < 1000; x += 1) worst = Math.max(worst, Math.abs(riemannPi(x, zeros) - counts[Math.floor(x)]));
    expect(worst).toBeGreaterThan(0.3);
    expect(worst).toBeLessThan(0.7);
  });

  it('is Riemann’s R(x) plus small terms when no zeros are used', () => {
    for (const x of [2.5, 20, 100, 640.5, 1000]) {
      const smooth = riemannPiSmooth(x);
      expect(smooth.li).toBe(li(x));
      expect(smooth.li + smooth.correction).toBeCloseTo(riemannR(x), 10);
      expect(riemannPi(x, zeros, 0)).toBeCloseTo(smooth.total, 12);
      expect(smooth.li + smooth.correction + smooth.small).toBeCloseTo(smooth.total, 10);
    }
    // R(x) is the sum over every n of μ(n)/n · li(x^(1/n)); the formula stops at n = log₂ x,
    // because J vanishes below 2. Between them, that and the two small terms of J move the
    // curve by less than 0.1 beyond x = 20 (and by about 1/ln x near x = 2), with a small
    // step at each power of 2.
    for (let x = 20; x <= 1000; x += 0.25) expect(Math.abs(riemannPiSmooth(x).small)).toBeLessThan(0.1);
    expect(Math.abs(riemannPiSmooth(4).small - riemannPiSmooth(3.999).small)).toBeGreaterThan(0.2);
  });

  it('updates a grid one zero at a time and agrees with the direct formula', () => {
    const xs = [1.5, 2, 20.5, 64, 100.5, 1000];
    const grid = makePiGrid(xs);
    expect(stepPiGrid(grid, zeros, 40, 15)).toBe(15);
    for (const K of [40, 500, 120]) {
      stepPiGrid(grid, zeros, K);
      xs.forEach((x, i) => {
        const direct = x < 2 ? 0 : riemannPi(x, zeros, K) - riemannPiSmooth(x).total;
        expect(Math.abs(grid.sum[i] - direct)).toBeLessThan(1e-9);
      });
    }
    stepPiGrid(grid, zeros, 0);
    expect(Array.from(grid.sum).every((v) => v === 0)).toBe(true);
  });
});
