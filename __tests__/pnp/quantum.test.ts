import { describe, expect, it } from 'vitest';
import { assignmentFromIndex, countSolutions, isSatisfied, mulberry32 } from '@/lib/complexity/cnf';
import {
  BEST_3SAT_BASE,
  MULTIPLES_TRIED,
  SHOR_MODULI,
  applyOracle,
  baseVerdicts,
  classicalExpectedLooks,
  classicalFoundProbability,
  combSpectrum,
  combState,
  complexNorm,
  convergents,
  coprimeBases,
  extractFactors,
  fourierTransform,
  gcd,
  groverAngle,
  groverState,
  groverSuccess,
  log10Best3Sat,
  log10ExhaustiveSearch,
  log10GroverSearch,
  log10NumberFieldSieve,
  log10Shor,
  log10TrialDivision,
  markedProbability,
  meanAmplitude,
  modPow,
  multiplicativeOrder,
  norm,
  optimalIterations,
  peakLocations,
  readPeriod,
  recoveryProbability,
  reflectAboutMean,
  registerSize,
  sampleIndex,
  searchInstance,
  singleMark,
  uniformState,
} from '@/lib/pnp/quantum';

function randomMarks(size: number, count: number, rng: () => number): Uint8Array {
  const marked = new Uint8Array(size);
  let placed = 0;
  while (placed < count) {
    const i = Math.floor(rng() * size);
    if (!marked[i]) {
      marked[i] = 1;
      placed++;
    }
  }
  return marked;
}

describe('the Grover simulator', () => {
  it('keeps total probability 1 after every reflection', () => {
    const rng = mulberry32(3);
    for (let qubits = 3; qubits <= 12; qubits++) {
      const size = 2 ** qubits;
      const marked = randomMarks(size, 1 + Math.floor(rng() * 3), rng);
      let state = uniformState(qubits);
      expect(norm(state)).toBeCloseTo(1, 12);
      for (let step = 0; step < 24; step++) {
        state = step % 2 === 0 ? applyOracle(state, marked) : reflectAboutMean(state);
        expect(Math.abs(norm(state) - 1)).toBeLessThan(1e-12);
      }
    }
  });

  it('the oracle only flips marked signs and the diffusion reflects about the mean', () => {
    const state = Float64Array.from([0.5, 0.5, -0.5, 0.5]);
    expect([...applyOracle(state, Uint8Array.from([0, 1, 1, 0]))]).toEqual([0.5, -0.5, 0.5, 0.5]);
    expect(meanAmplitude(state)).toBeCloseTo(0.25, 15);
    expect([...reflectAboutMean(state)]).toEqual([0, 0, 1, 0]);
  });

  it('matches sin²((2k + 1)θ) with one marked item, for N = 8 … 1024', () => {
    for (let qubits = 3; qubits <= 10; qubits++) {
      const size = 2 ** qubits;
      const marked = singleMark(size, (size * 5) >> 3);
      const limit = 3 * optimalIterations(size, 1) + 2;
      for (let k = 0; k <= limit; k++) {
        const simulated = markedProbability(groverState(qubits, marked, 2 * k), marked);
        expect(Math.abs(simulated - groverSuccess(size, 1, k))).toBeLessThan(1e-12);
      }
    }
  });

  it('matches the closed form with M marked items, where sin θ = √(M/N)', () => {
    const rng = mulberry32(11);
    for (let qubits = 3; qubits <= 10; qubits++) {
      const size = 2 ** qubits;
      for (const count of [2, 3, 4]) {
        const marked = randomMarks(size, count, rng);
        expect(Math.sin(groverAngle(size, count)) ** 2).toBeCloseTo(count / size, 14);
        for (let k = 0; k <= optimalIterations(size, count) + 3; k++) {
          const simulated = markedProbability(groverState(qubits, marked, 2 * k), marked);
          expect(Math.abs(simulated - groverSuccess(size, count, k))).toBeLessThan(1e-12);
        }
      }
    }
  });

  it('an odd number of reflections leaves the probabilities of a whole iteration unchanged', () => {
    const marked = singleMark(64, 9);
    expect(markedProbability(groverState(6, marked, 5), marked)).toBeCloseTo(groverSuccess(64, 1, 2), 12);
  });

  it('the optimal count succeeds with probability at least 1 − M/N, and overshooting lowers it', () => {
    for (let qubits = 3; qubits <= 12; qubits++) {
      const size = 2 ** qubits;
      for (const count of [1, 2, 3, 4]) {
        const best = optimalIterations(size, count);
        const approx = (Math.PI / 4) * Math.sqrt(size / count);
        expect(best).toBeLessThanOrEqual(approx);
        expect(best).toBeGreaterThan(approx - 1.5);
        expect(groverSuccess(size, count, best)).toBeGreaterThanOrEqual(1 - count / size - 1e-12);
        if (count === 1) {
          expect(groverSuccess(size, 1, 2 * best)).toBeLessThan(groverSuccess(size, 1, best) - 0.3);
          expect(groverSuccess(size, 1, 2 * best)).toBeLessThan(0.5);
        }
      }
    }
  });

  it('the classical searcher finds one item in k of N boxes with probability k/N', () => {
    for (const looks of [0, 1, 17, 64]) expect(classicalFoundProbability(64, 1, looks)).toBeCloseTo(looks / 64, 12);
    expect(classicalFoundProbability(10, 2, 3)).toBeCloseTo(1 - (8 * 7 * 6) / (10 * 9 * 8), 12);
    expect(classicalFoundProbability(10, 2, 9)).toBe(1);
    // The mean of the first-success position, summed from the tail probabilities.
    for (const [size, count] of [[64, 1], [64, 3], [256, 4]]) {
      let mean = 0;
      for (let looks = 0; looks < size; looks++) mean += 1 - classicalFoundProbability(size, count, looks);
      expect(mean).toBeCloseTo(classicalExpectedLooks(size, count), 9);
    }
    expect(classicalExpectedLooks(1024, 1)).toBeGreaterThan(20 * optimalIterations(1024, 1));
  });

  it('samples outcomes with the stated probabilities', () => {
    const probabilities = Float64Array.from([0.1, 0.6, 0.3]);
    expect(sampleIndex(probabilities, 0.05)).toBe(0);
    expect(sampleIndex(probabilities, 0.1)).toBe(1);
    expect(sampleIndex(probabilities, 0.69)).toBe(1);
    expect(sampleIndex(probabilities, 0.9999999)).toBe(2);
  });

  it('search instances are 3-CNFs whose marked items are exactly their solutions', () => {
    for (let n = 3; n <= 10; n++) {
      for (const cap of [1, 4]) {
        const { formula, marked, solutions } = searchInstance(n, cap, 100 + n);
        expect(formula.n).toBe(n);
        expect(formula.clauses.every((c) => c.length === 3 && new Set(c.map(Math.abs)).size === 3)).toBe(true);
        expect(solutions.length).toBeGreaterThanOrEqual(1);
        expect(solutions.length).toBeLessThanOrEqual(cap);
        expect(countSolutions(formula)).toBe(solutions.length);
        for (let i = 0; i < 2 ** n; i++) expect(marked[i] === 1).toBe(isSatisfied(formula, assignmentFromIndex(n, i)));
      }
    }
    expect(searchInstance(8, 1, 5)).toEqual(searchInstance(8, 1, 5));
  });
});

describe('the Fourier transform of a periodic state', () => {
  it('is unitary: the norm is kept, and a basis state becomes a uniform one', () => {
    const rng = mulberry32(8);
    const size = 256;
    const re = Float64Array.from({ length: size }, () => rng() - 0.5);
    const im = Float64Array.from({ length: size }, () => rng() - 0.5);
    const before = complexNorm({ re, im });
    expect(Math.abs(complexNorm(fourierTransform({ re, im })) - before)).toBeLessThan(1e-10);
    const basis = { re: new Float64Array(16), im: new Float64Array(16) };
    basis.re[3] = 1;
    const out = fourierTransform(basis);
    for (let y = 0; y < 16; y++) {
      expect(out.re[y]).toBeCloseTo(Math.cos((2 * Math.PI * 3 * y) / 16) / 4, 12);
      expect(out.im[y]).toBeCloseTo(Math.sin((2 * Math.PI * 3 * y) / 16) / 4, 12);
    }
  });

  it('agrees with the definition summed directly', () => {
    const size = 64;
    const comb = combState(size, 6, 2);
    expect(complexNorm(comb)).toBeCloseTo(1, 12);
    const out = fourierTransform(comb);
    for (let y = 0; y < size; y++) {
      let re = 0;
      let im = 0;
      for (let x = 0; x < size; x++) {
        re += comb.re[x] * Math.cos((2 * Math.PI * x * y) / size);
        im += comb.re[x] * Math.sin((2 * Math.PI * x * y) / size);
      }
      expect(out.re[y]).toBeCloseTo(re / 8, 10);
      expect(out.im[y]).toBeCloseTo(im / 8, 10);
    }
  });

  it('puts a comb whose period divides Q exactly on the multiples of Q/r', () => {
    for (const [size, period] of [[256, 4], [256, 2], [1024, 8], [4096, 16]]) {
      for (const offset of [0, 1, period - 1]) {
        const spectrum = combSpectrum(size, period, offset);
        for (let y = 0; y < size; y++) {
          expect(spectrum[y]).toBeCloseTo(y % (size / period) === 0 ? 1 / period : 0, 10);
        }
      }
    }
  });

  it('concentrates more than 40% of the probability on the outcomes nearest multiples of Q/r', () => {
    for (const modulus of SHOR_MODULI) {
      const size = registerSize(modulus);
      const periods = new Set(baseVerdicts(modulus).map((v) => v.period));
      for (const period of periods) {
        for (const offset of [0, period - 1]) {
          const spectrum = combSpectrum(size, period, offset);
          let total = 0;
          for (let y = 0; y < size; y++) total += spectrum[y];
          expect(total).toBeCloseTo(1, 9);
          const peaks = peakLocations(size, period);
          expect(new Set(peaks).size).toBe(period);
          let onPeaks = 0;
          for (const y of peaks) {
            expect(Math.abs(y - ((peaks.indexOf(y) * size) / period))).toBeLessThanOrEqual(0.5);
            onPeaks += spectrum[y];
          }
          expect(onPeaks).toBeGreaterThan(0.4);
        }
      }
    }
  });
});

describe('the classical parts of Shor’s algorithm', () => {
  it('modular powers, gcds and register sizes', () => {
    expect(modPow(7, 4, 15)).toBe(1);
    expect(modPow(2, 10, 1000)).toBe(24);
    expect(modPow(5, 0, 7)).toBe(1);
    expect(gcd(84, 36)).toBe(12);
    expect(gcd(17, 0)).toBe(17);
    expect(registerSize(15)).toBe(256);
    expect(registerSize(91)).toBe(16384);
    for (const modulus of SHOR_MODULI) {
      const size = registerSize(modulus);
      expect(size).toBeGreaterThanOrEqual(modulus * modulus);
      expect(size / 2).toBeLessThan(modulus * modulus);
    }
  });

  it('for N = 15 and a = 7 the period is 4 and the factors are 3 and 5', () => {
    expect(multiplicativeOrder(7, 15)).toBe(4);
    expect(extractFactors(15, 7, 4)).toEqual({ kind: 'factors', half: 4, factors: [3, 5] });
    expect(extractFactors(15, 7, 8)).toEqual({ kind: 'not-the-order' });
    expect(extractFactors(15, 14, 2)).toEqual({ kind: 'minus-one', half: 14 });
    expect(extractFactors(21, 4, 3)).toEqual({ kind: 'odd-period' });
  });

  it('the order agrees with brute force for every offered N and every base', () => {
    for (const modulus of SHOR_MODULI) {
      const bases = coprimeBases(modulus);
      expect(bases).toEqual(Array.from({ length: modulus - 2 }, (_, i) => i + 2).filter((a) => gcd(a, modulus) === 1));
      for (const base of bases) {
        let value = 1;
        let brute = 0;
        do {
          value = (value * base) % modulus;
          brute++;
        } while (value !== 1);
        expect(multiplicativeOrder(base, modulus)).toBe(brute);
        expect(modPow(base, brute, modulus)).toBe(1);
      }
    }
  });

  it('factor extraction succeeds exactly when r is even and a^(r/2) is not −1', () => {
    for (const modulus of SHOR_MODULI) {
      const verdicts = baseVerdicts(modulus);
      let works = 0;
      for (const { base, period, outcome } of verdicts) {
        const even = period % 2 === 0;
        const minusOne = even && modPow(base, period / 2, modulus) === modulus - 1;
        if (outcome.kind === 'factors') {
          works++;
          expect(even && !minusOne).toBe(true);
          const [p, q] = outcome.factors;
          expect(p).toBeGreaterThan(1);
          expect(q).toBeLessThan(modulus);
          expect(p * q).toBe(modulus);
        } else {
          expect(outcome.kind).toBe(even ? 'minus-one' : 'odd-period');
          expect(even && !minusOne).toBe(false);
        }
      }
      // Theory: at least half of the bases work when N has two distinct odd prime factors.
      expect(works / verdicts.length).toBeGreaterThanOrEqual(0.5);
    }
  });

  it('continued fractions: convergents of 427/512 pass through 5/6', () => {
    const list = convergents(427, 512);
    expect(list.map((c) => c.quotient)).toEqual([0, 1, 5, 42, 2]);
    expect(list.map((c) => `${c.numerator}/${c.denominator}`)).toEqual(['0/1', '1/1', '5/6', '211/253', '427/512']);
    const reading = readPeriod(427, 512, 21, 2);
    expect(reading.candidate).toBe(6);
    expect(reading.period).toBe(6);
    expect(readPeriod(0, 512, 21, 2).period).toBeNull();
    // 171/512 ≈ 2/6 = 1/3: the fraction loses a factor, and the multiple 2 × 3 restores it.
    const shared = readPeriod(171, 512, 21, 2);
    expect(shared.candidate).toBe(3);
    expect(shared.multiple).toBe(2);
    expect(shared.period).toBe(6);
  });

  it('whatever period the post-processing returns really sends a to 1', () => {
    for (const modulus of [21, 35]) {
      const size = registerSize(modulus);
      for (const base of coprimeBases(modulus)) {
        for (let y = 0; y < size; y += 7) {
          const { period, candidate, multiple } = readPeriod(y, size, modulus, base);
          if (period === null) continue;
          expect(period).toBe(candidate! * multiple!);
          expect(multiple!).toBeLessThanOrEqual(MULTIPLES_TRIED);
          expect(modPow(base, period, modulus)).toBe(1);
        }
      }
    }
  });

  it('one measurement recovers r with probability at least 0.4, for every offered N and base', () => {
    const rng = mulberry32(21);
    for (const modulus of SHOR_MODULI) {
      const size = registerSize(modulus);
      const spectra = new Map<number, Float64Array>();
      for (const { base, period } of baseVerdicts(modulus)) {
        if (!spectra.has(period)) spectra.set(period, combSpectrum(size, period, 0));
        const exact = recoveryProbability(modulus, base, spectra.get(period));
        expect(exact).toBeGreaterThanOrEqual(0.4);
        expect(exact).toBeLessThanOrEqual(1 + 1e-9);
      }
    }
    // The reported probability is what sampling measures.
    for (const [modulus, base] of [[21, 2], [35, 3], [77, 2]]) {
      const size = registerSize(modulus);
      const period = multiplicativeOrder(base, modulus);
      const spectrum = combSpectrum(size, period, 0);
      const exact = recoveryProbability(modulus, base, spectrum);
      let hits = 0;
      const trials = 4000;
      for (let t = 0; t < trials; t++) {
        if (readPeriod(sampleIndex(spectrum, rng()), size, modulus, base).period === period) hits++;
      }
      expect(Math.abs(hits / trials - exact)).toBeLessThan(0.04);
    }
  });
});

describe('scaling models', () => {
  it('are increasing in the problem size', () => {
    const models = [log10ExhaustiveSearch, log10GroverSearch, log10TrialDivision, log10NumberFieldSieve, log10Shor, log10Best3Sat];
    for (const model of models) {
      for (let size = 16; size < 4096; size += 16) expect(model(size + 16)).toBeGreaterThan(model(size));
    }
  });

  it('order the methods as stated', () => {
    expect(BEST_3SAT_BASE).toBe(1.307);
    expect(log10Best3Sat(300)).toBeGreaterThan(34);
    expect(log10GroverSearch(300)).toBeGreaterThan(log10Best3Sat(300));
    expect(log10GroverSearch(128)).toBeCloseTo(64 * Math.log10(2) + Math.log10(Math.PI / 4), 12);
    expect(log10ExhaustiveSearch(128)).toBeCloseTo(Math.log10(2 ** 128), 9);
    for (const bits of [512, 1024, 2048, 4096]) {
      expect(log10Shor(bits)).toBeLessThan(log10NumberFieldSieve(bits));
      expect(log10NumberFieldSieve(bits)).toBeLessThan(log10TrialDivision(bits));
    }
    expect(log10Shor(2048)).toBeCloseTo(Math.log10(2048 ** 3), 12);
    // The sieve is sub-exponential: its exponent grows more slowly than the number of bits.
    expect(log10NumberFieldSieve(4096) / log10NumberFieldSieve(1024)).toBeLessThan(2);
    expect(log10NumberFieldSieve(2048)).toBeGreaterThan(30);
    expect(log10NumberFieldSieve(2048)).toBeLessThan(40);
  });
});
