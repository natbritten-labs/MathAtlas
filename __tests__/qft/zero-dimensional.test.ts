import { describe, expect, it, vi } from 'vitest';
import { integrate } from '@/lib/qft/numerics';
import { cabs, complex, cscale, cexp, cdiv, cmul, csub } from '@/lib/qft/complex';
import {
  allPairings,
  bestTruncation,
  leastSquaresSlope,
  borelPade,
  borelSum,
  borelTransform,
  doubleFactorial,
  doubleWellAction,
  doubleWellSaddles,
  exactObservable,
  feynmanDiagrams,
  integrateAlongPath,
  makeDiagramCensus,
  optimalTruncation,
  pade,
  padeEval,
  padeValue,
  pairingCoefficient,
  partialSums,
  partitionStrongCoupling,
  quarticIntegral,
  ratAdd,
  ratEquals,
  ratToNumber,
  ratToString,
  rational,
  realPoles,
  sameSignCoefficients,
  seriesCoefficients,
  seriesNumbers,
  smallestTermOrder,
  steepestDescentPath,
  sumOfWeights,
  wellContribution,
  wellSeriesCoefficients,
  type Observable,
} from '@/lib/qft/zero-dimensional';

vi.setConfig({ testTimeout: 30_000 });

const abs = (r: { num: bigint; den: bigint }) => rational(r.num < BigInt(0) ? -r.num : r.num, r.den);

describe('rationals', () => {
  it('reduce, add and print', () => {
    expect(ratToString(rational(70, -768))).toBe('−35/384');
    expect(ratToString(ratAdd(ratAdd(rational(1, 48), rational(1, 16)), rational(1, 128)))).toBe('35/384');
    expect(ratToString(rational(6, 3))).toBe('2');
    expect(ratToNumber(rational(1, 3))).toBeCloseTo(1 / 3, 15);
  });

  it('convert very long fractions to doubles without overflow', () => {
    const big = doubleFactorial(399);
    expect(ratToNumber(rational(big * BigInt(3), big * BigInt(7)))).toBeCloseTo(3 / 7, 15);
    expect(ratToNumber({ num: big, den: big * BigInt(4) + BigInt(1) })).toBeCloseTo(0.25, 14);
  });
});

describe('Wick pairings', () => {
  it('there are (2n − 1)!! ways to pair 2n points', () => {
    const expected = [1, 1, 3, 15, 105, 945];
    for (let n = 0; n <= 5; n++) {
      const pairings = allPairings(2 * n);
      expect(pairings.length).toBe(expected[n]);
      expect(Number(doubleFactorial(2 * n - 1))).toBe(expected[n]);
      // Each is a perfect matching, and no two are the same.
      const keys = new Set(pairings.map((p) => p.map(([a, b]) => `${a}-${b}`).join(' ')));
      expect(keys.size).toBe(expected[n]);
      for (const p of pairings) expect(new Set(p.flat()).size).toBe(2 * n);
    }
    expect(allPairings(3)).toEqual([]);
  });

  it('the Gaussian moment ⟨x^2n⟩ is that count', () => {
    for (let n = 0; n <= 6; n++) {
      const count = Number(doubleFactorial(2 * n - 1));
      expect(quarticIntegral(0, 2 * n) / count).toBeCloseTo(1, 12);
    }
  });
});

describe('Feynman diagrams from pairings', () => {
  it('vacuum diagrams: Σ 1/S is (4V − 1)!!/((4!)^V V!) exactly', () => {
    const counts = [1, 1, 3, 7, 20];
    const group = [1, 24, 1152, 82944, 7962624];
    for (let V = 0; V <= 4; V++) {
      const diagrams = feynmanDiagrams(V, 0);
      expect(diagrams.length).toBe(counts[V]);
      expect(ratEquals(sumOfWeights(diagrams), pairingCoefficient(V, 0))).toBe(true);
      let pairings = 0;
      for (const d of diagrams) {
        expect(Number.isInteger(d.symmetryFactor)).toBe(true);
        expect(d.pairings * d.symmetryFactor).toBe(group[V] * d.labellings);
        expect(d.edges.length).toBe(2 * V);
        pairings += d.pairings;
      }
      expect(pairings).toBe(Number(doubleFactorial(4 * V - 1)));
    }
    expect(ratToString(pairingCoefficient(1, 0))).toBe('1/8');
    expect(ratToString(pairingCoefficient(2, 0))).toBe('35/384');
  });

  it('finds the textbook symmetry factors', () => {
    expect(feynmanDiagrams(1, 0).map((d) => d.symmetryFactor)).toEqual([8]);
    const two = feynmanDiagrams(2, 0);
    expect(two.map((d) => d.symmetryFactor).sort((a, b) => a - b)).toEqual([16, 48, 128]);
    // The disconnected one is two figure-eights: 8 × 8 × 2.
    expect(two.find((d) => !d.connected)?.symmetryFactor).toBe(128);
    // Propagator corrections: the tadpole (2), then two tadpoles (4, twice) and the sunset (6).
    expect(feynmanDiagrams(1, 2).filter((d) => d.connected).map((d) => d.symmetryFactor)).toEqual([2]);
    expect(
      feynmanDiagrams(2, 2)
        .filter((d) => d.connected)
        .map((d) => d.symmetryFactor)
        .sort((a, b) => a - b),
    ).toEqual([4, 4, 6]);
    // The bare four-point vertex has S = 1; the one-loop "fish" has S = 2 in each of three channels.
    expect(feynmanDiagrams(1, 4).find((d) => d.connected)).toMatchObject({ symmetryFactor: 1, labellings: 1 });
    expect(
      feynmanDiagrams(2, 4)
        .filter((d) => d.connected)
        .map((d) => `${d.symmetryFactor}×${d.labellings}`)
        .sort(),
    ).toEqual(['2×3', '2×4']);
  });

  it('connected diagrams alone give log Z, the propagator and the connected four-point function', () => {
    const cases: [number, Observable][] = [
      [0, 'logZ'],
      [2, 'x2'],
      [4, 'x4c'],
    ];
    for (const [E, observable] of cases) {
      const series = seriesCoefficients(observable, 3);
      for (let V = 1; V <= 3; V++) {
        const diagrams = feynmanDiagrams(V, E);
        expect(ratEquals(sumOfWeights(diagrams), pairingCoefficient(V, E))).toBe(true);
        const connected = sumOfWeights(diagrams.filter((d) => d.connected));
        expect(ratToString(connected)).toBe(ratToString(abs(series[V])));
        // Every diagram at order V carries (−λ)^V.
        expect(series[V].num < BigInt(0)).toBe(V % 2 === 1);
      }
    }
    expect(seriesCoefficients('x2', 2).map(ratToString)).toEqual(['1', '−1/2', '2/3']);
    expect(seriesCoefficients('logZ', 2).map(ratToString)).toEqual(['0', '−1/8', '1/12']);
  });

  it('loops and bubbles are classified', () => {
    for (const d of feynmanDiagrams(3, 0)) {
      expect(d.bubbleFree).toBe(false);
      // A connected vacuum diagram with V vertices has V + 1 loops.
      if (d.connected) expect(d.loops).toBe(4);
    }
    for (const d of feynmanDiagrams(2, 2)) expect(d.bubbleFree).toBe(d.connected);
  });

  it('the census can be run in slices', () => {
    const census = makeDiagramCensus(3, 2);
    let steps = 0;
    let last = 0;
    while (census.step()) {
      expect(census.progress()).toBeGreaterThanOrEqual(last);
      last = census.progress();
      steps++;
    }
    expect(steps).toBeGreaterThan(10);
    expect(census.progress()).toBe(1);
    expect(census.pairingsSeen()).toBe(135135);
    expect(census.total).toBe(135135);
    expect(census.result().length).toBe(feynmanDiagrams(3, 2).length);
    expect(() => makeDiagramCensus(4, 4)).toThrow();
  });
});

describe('the perturbation series', () => {
  it('has the closed-form coefficients for Z', () => {
    const numbers = seriesNumbers('Z', 30);
    let term = 1;
    for (let k = 0; k <= 30; k++) {
      expect(numbers[k] / term).toBeCloseTo(1, 12);
      term *= (-(4 * k + 1) * (4 * k + 3)) / (24 * (k + 1));
    }
    expect(ratToString(seriesCoefficients('Z', 2)[2])).toBe('35/384');
  });

  it('agrees with the exact integral at weak coupling', () => {
    const lambda = 0.05;
    for (const observable of ['Z', 'logZ', 'x2', 'x4c'] as Observable[]) {
      const coefficients = seriesNumbers(observable, 13);
      const sums = partialSums(coefficients, lambda);
      // An alternating asymptotic series: the error is no bigger than the first term left out.
      const next = Math.abs(coefficients[13]) * lambda ** 13;
      expect(next).toBeLessThan(1e-6);
      expect(Math.abs(sums[12] - exactObservable(observable, lambda))).toBeLessThan(next + 1e-13);
    }
  });

  it('has its smallest term within one order of 3/(2λ)', () => {
    const coefficients = seriesNumbers('Z');
    for (const lambda of [0.08, 0.1, 0.15, 0.2, 0.3, 0.5, 1]) {
      expect(Math.abs(smallestTermOrder(coefficients, lambda) - 3 / (2 * lambda))).toBeLessThanOrEqual(1);
    }
  });

  it('cannot do better than about e^(−3/(2λ)), and gets worse beyond the optimal order', () => {
    const coefficients = seriesNumbers('Z');
    for (const lambda of [0.1, 0.2, 0.4]) {
      const exact = quarticIntegral(lambda);
      const errors = partialSums(coefficients, lambda).map((s) => Math.abs(s - exact));
      const best = Math.min(...errors);
      const optimal = optimalTruncation(coefficients, lambda);
      expect(Math.abs(optimal.value - exact)).toBeLessThan(optimal.smallestTerm);
      expect(Math.abs(optimal.value - exact)).toBeLessThan(4 * best);
      // The floor is e^(−3/(2λ)) up to a factor of order one.
      const ratio = best / Math.exp(-3 / (2 * lambda));
      expect(ratio).toBeGreaterThan(0.03);
      expect(ratio).toBeLessThan(3);
      expect(errors[40]).toBeGreaterThan(1e6 * best);
    }
  });
});

describe('the best a truncated series can do', () => {
  it('falls as e^(−3/(2λ)) for every observable: slope −3/2 against 1/λ', () => {
    const inverse = Array.from({ length: 20 }, (_, i) => 4 + 0.5 * i);
    for (const observable of ['Z', 'logZ', 'x2'] as Observable[]) {
      const logs = inverse.map((u) => Math.log(bestTruncation(observable, 1 / u).error));
      const slope = leastSquaresSlope(inverse, logs);
      expect(slope).toBeGreaterThan(-1.75);
      expect(slope).toBeLessThan(-1.35);
    }
    expect(bestTruncation('Z', 0.3).order).toBeGreaterThanOrEqual(4);
    expect(bestTruncation('Z', 0.3).order).toBeLessThanOrEqual(6);
    expect(leastSquaresSlope([0, 1, 2], [1, 3, 5])).toBeCloseTo(2, 14);
  });
});

describe('the exact integral', () => {
  it('agrees with the convergent strong-coupling expansion to 1e−12', () => {
    for (const lambda of [1, 2, 5, 10, 30]) {
      expect(Math.abs(quarticIntegral(lambda) - partitionStrongCoupling(lambda))).toBeLessThan(1e-12);
    }
  });

  it('matches the closed form √(3/(2πλ)) e^(3/(4λ)) K_1/4(3/(4λ))', () => {
    // K_ν(z) = ∫₀^∞ e^(−z cosh t) cosh(νt) dt.
    const besselK = (nu: number, z: number) => integrate((t) => Math.exp(-z * Math.cosh(t)) * Math.cosh(nu * t), 0, 12, 6000);
    for (const lambda of [0.2, 1, 4]) {
      const z = 3 / (4 * lambda);
      const closed = Math.sqrt(3 / (2 * Math.PI * lambda)) * Math.exp(z) * besselK(0.25, z);
      expect(Math.abs(closed - quarticIntegral(lambda))).toBeLessThan(1e-10);
    }
  });

  it('does not depend on the step', () => {
    for (const lambda of [0, 0.01, 0.3, 4]) {
      expect(Math.abs(quarticIntegral(lambda) - quarticIntegral(lambda, 0, 1, 1500))).toBeLessThan(1e-13);
      const a = quarticIntegral(lambda + 0.2, 0, -1);
      expect(Math.abs(a - quarticIntegral(lambda + 0.2, 0, -1, 1500)) / a).toBeLessThan(1e-13);
    }
    expect(quarticIntegral(0)).toBeCloseTo(1, 14);
    expect(quarticIntegral(-0.1)).toBe(Infinity);
  });
});

describe('Padé approximants', () => {
  it('recover a rational function exactly', () => {
    // (1 + 2z)/(1 + z + z²/4) = 1 + z − 5z²/4 + z³ − 11z⁴/16 + …
    const c = [rational(1), rational(1), rational(-5, 4), rational(1), rational(-11, 16)];
    const approximant = pade(c);
    [1, 2, 0].forEach((v, i) => expect(approximant.p[i]).toBeCloseTo(v, 14));
    [1, 1, 0.25].forEach((v, i) => expect(approximant.q[i]).toBeCloseTo(v, 14));
  });

  it('reproduce every coefficient they were given', () => {
    const coefficients = seriesCoefficients('Z', 30);
    for (const n of [4, 9, 20, 30]) {
      const { p, q } = pade(coefficients.slice(0, n + 1));
      expect(p.length + q.length).toBe(n + 2);
      // Multiply back: P = Q × series, order by order.
      for (let i = 0; i <= n; i++) {
        let s = 0;
        let size = 0;
        for (let j = 0; j <= Math.min(i, q.length - 1); j++) {
          const term = q[j] * ratToNumber(coefficients[i - j]);
          s += term;
          size += Math.abs(term);
        }
        expect(Math.abs(s - (p[i] ?? 0))).toBeLessThan(1e-10 * size);
      }
      // A Stieltjes series: every coefficient of P and Q is positive.
      expect([...p, ...q].every((v) => v > 0)).toBe(true);
    }
  });

  it('converge on Z where the series itself is useless', () => {
    const coefficients = seriesCoefficients('Z', 30);
    const exact = quarticIntegral(2);
    expect(Math.abs(partialSums(coefficients.map(ratToNumber), 2)[30] - exact)).toBeGreaterThan(1e10);
    expect(Math.abs(padeValue(pade(coefficients), 2) - exact)).toBeLessThan(1e-5);
  });
});

describe('Borel–Padé resummation', () => {
  const coefficients = seriesCoefficients('Z', 30);

  it('twenty coefficients give Z(5) to about a part in a million; the series is off by far more than 1', () => {
    const twenty = coefficients.slice(0, 20);
    const exact = quarticIntegral(5);
    const resummed = borelSum(borelPade(twenty), 5);
    expect(Math.abs(resummed.re - exact)).toBeLessThan(2e-6);
    expect(resummed.im).toBe(0);
    expect(Math.abs(partialSums(twenty.map(ratToNumber), 5)[19] - exact)).toBeGreaterThan(1e9);
    // One more coefficient and the error is below 1e−6.
    expect(Math.abs(borelSum(borelPade(coefficients.slice(0, 21)), 5).re - exact)).toBeLessThan(1e-6);
  });

  it('beats Padé on the raw series, and improves with more coefficients', () => {
    for (const lambda of [1, 5, 10]) {
      const exact = quarticIntegral(lambda);
      let previous = Infinity;
      for (const n of [6, 12, 20, 30]) {
        const c = coefficients.slice(0, n + 1);
        const error = Math.abs(borelSum(borelPade(c), lambda).re - exact);
        expect(error).toBeLessThan(Math.abs(padeValue(pade(c), lambda) - exact));
        expect(error).toBeLessThan(previous);
        previous = error;
      }
    }
  });

  it('the Borel transform has its singularities on the negative axis from −3/2', () => {
    const transform = borelTransform(coefficients);
    // Ratio of successive coefficients tends to −2/3: radius of convergence 3/2.
    expect(ratToNumber(transform[30]) / ratToNumber(transform[29])).toBeCloseTo(-2 / 3, 1);
    const approximant = borelPade(coefficients);
    const poles = realPoles(approximant);
    expect(poles.length).toBe(15);
    expect(Math.max(...poles)).toBeLessThan(-1.5);
    expect(Math.max(...poles)).toBeGreaterThan(-1.52);
    // The approximant matches the closed form 2F1(1/4, 3/4; 1; −2t/3) inside the disc.
    let exact = 0;
    let term = 1;
    for (let k = 0; k < 200; k++) {
      exact += term;
      term *= (((k + 0.25) * (k + 0.75)) / ((k + 1) * (k + 1))) * (-2 / 3) * 0.9;
    }
    expect(padeValue(approximant, 0.9)).toBeCloseTo(exact, 12);
    expect(padeEval(approximant, complex(0.9, 0)).re).toBeCloseTo(exact, 12);
  });
});

describe('the double well', () => {
  it('its series about a minimum is the series of Z with every sign positive', () => {
    const direct = wellSeriesCoefficients(10);
    const flipped = sameSignCoefficients(10);
    direct.forEach((c, k) => expect(ratEquals(c, flipped[k])).toBe(true));
  });

  it('lateral Borel sums differ by an imaginary amount: the contribution of the saddle at x = 0', () => {
    for (const lambda of [0.5, 1, 2]) {
      const above = wellContribution(lambda, 24, 1);
      const below = wellContribution(lambda, 24, -1);
      // The saddle at the origin: its contour is the imaginary axis, giving i Z(λ).
      const saddle = quarticIntegral(lambda);
      expect(above.re).toBeCloseTo(below.re, 12);
      expect(above.im).toBeCloseTo(-below.im, 12);
      expect(Math.abs((above.im - below.im) / saddle - 1)).toBeLessThan(0.05);
      expect(Math.abs((above.im - below.im) / saddle - 1)).toBeLessThan(1e-3);
      // The real parts are unambiguous: two wells make the whole integral.
      const exact = quarticIntegral(lambda, 0, -1);
      expect(Math.abs((2 * above.re) / exact - 1)).toBeLessThan(1e-3);
      // Relative to the well's own size the ambiguity is of order e^(−3/(2λ)).
      const relative = above.im / above.re / Math.exp(-3 / (2 * lambda));
      expect(relative).toBeGreaterThan(0.3);
      expect(relative).toBeLessThan(1.5);
    }
  });

  it('has three saddles, with action −3/(2λ) at the outer two', () => {
    const lambda = complex(1.2, 0.3);
    const [left, middle, right] = doubleWellSaddles(lambda);
    const expected = cscale(cdiv(complex(3, 0), cscale(lambda, 2)), -1);
    expect(cabs(csub(doubleWellAction(left, lambda), expected))).toBeLessThan(1e-12);
    expect(cabs(csub(doubleWellAction(right, lambda), expected))).toBeLessThan(1e-12);
    expect(cabs(doubleWellAction(middle, lambda))).toBe(0);
  });

  it('steepest-descent contours keep Im S fixed while Re S climbs', () => {
    const lambda = complex(Math.cos(0.2), Math.sin(0.2));
    for (const saddle of doubleWellSaddles(lambda)) {
      for (const side of [1, -1] as const) {
        const path = steepestDescentPath(saddle, lambda, side);
        const start = doubleWellAction(saddle, lambda);
        let previous = start.re;
        for (const x of path) {
          const s = doubleWellAction(x, lambda);
          expect(Math.abs(s.im - start.im)).toBeLessThan(1e-5);
          expect(s.re).toBeGreaterThanOrEqual(previous - 1e-12);
          previous = s.re;
        }
        expect(cabs(path[path.length - 1])).toBeGreaterThan(8);
      }
    }
  });

  it('for real λ the contour from a minimum runs into the saddle at the origin (a Stokes line)', () => {
    const lambda = complex(1, 0);
    const [, , right] = doubleWellSaddles(lambda);
    const inward = steepestDescentPath(right, lambda, -1);
    const end = inward[inward.length - 1];
    expect(end.im).toBe(0);
    expect(Math.abs(end.re)).toBeLessThan(0.05);
    const outward = steepestDescentPath(right, lambda, 1);
    expect(outward[outward.length - 1].re).toBeGreaterThan(8);
  });

  it('tilting λ sends it past the origin, and the integral along it is the lateral Borel sum', () => {
    for (const phi of [0.1, -0.1]) {
      const lambda = complex(Math.cos(phi), Math.sin(phi));
      const [, , right] = doubleWellSaddles(lambda);
      const inward = steepestDescentPath(right, lambda, -1);
      const outward = steepestDescentPath(right, lambda, 1);
      // arg λ > 0: the contour arrives from −i∞.
      expect(Math.sign(inward[inward.length - 1].im)).toBe(-Math.sign(phi));
      const contour = [...inward].reverse().concat(outward);
      const integral = integrateAlongPath(contour, lambda);
      const series = borelSum(borelPade(sameSignCoefficients(23)), lambda, (Math.sign(phi) * Math.PI) / 4);
      const prefactor = cscale(cexp(cdiv(complex(1.5, 0), lambda)), Math.SQRT1_2);
      expect(cabs(csub(integral, cmul(prefactor, series)))).toBeLessThan(2e-3);
    }
  });
});
