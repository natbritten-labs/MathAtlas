import { describe, expect, it, vi } from 'vitest';
import { makeRng } from '@/lib/rh/numerics';
import { divisorSums, mertens, mobius } from '@/lib/rh/primes';
import { zetaZeros } from '@/lib/rh/zeta';
import {
  EXP_GAMMA,
  LI_LAMBDA_1,
  RAMANUJAN_GAP,
  RATIO_FROM,
  ROBIN_THRESHOLD,
  colossallyAbundant,
  divisorsOf,
  extendMobiusWalk,
  extendRandomWalk,
  factorise,
  fareyCounts,
  fareySequence,
  harmonic,
  integerDeterminant,
  lagariasBound,
  liCoefficient,
  makeDivisorScan,
  makeFareyScan,
  makeWalk,
  redhefferDeterminant,
  redhefferMatrix,
  robinBound,
  sigmaOf,
  sigmaSegment,
  spacingDiscrepancy,
  stepDivisorScan,
  stepFareyScan,
  superabundantUpTo,
  totients,
  walkAt,
  walkRange,
} from '@/lib/rh/equivalents';

vi.setConfig({ testTimeout: 30_000 });

const MILLION = 1_000_000;
const M = mertens(MILLION);

describe('the Möbius walk', () => {
  const walk = makeWalk(MILLION);
  // Extended in uneven slices, as the demo does.
  for (let x = 0; x < MILLION; x += 77_777) extendMobiusWalk(walk, x + 77_777);

  it('has the Möbius function as its steps and Mertens’ function as its value', () => {
    const mu = mobius(MILLION);
    let stepsWrong = 0;
    for (let n = 1; n <= MILLION; n++) if (walk.steps[n] !== mu[n]) stepsWrong++;
    expect(stepsWrong).toBe(0);
    expect(walk.filled).toBe(MILLION);
    expect(walk.value).toBe(M[MILLION]);
    expect(M[MILLION]).toBe(212);
    for (const x of [0, 1, 2, 3, 1023, 1024, 1025, 2047, 2048, 65_535, 300_551, 999_999, MILLION]) expect(walkAt(walk, x)).toBe(M[x]);
    expect(walkAt(walk, 30.9)).toBe(M[30]);
  });

  it('reports the smallest and largest value over any window', () => {
    const rng = makeRng(11);
    for (let trial = 0; trial < 60; trial++) {
      const a = rng.int(MILLION);
      const b = Math.min(MILLION, a + rng.int(trial < 30 ? 5000 : 400_000));
      let min = Infinity;
      let max = -Infinity;
      for (let n = a; n <= b; n++) {
        if (M[n] < min) min = M[n];
        if (M[n] > max) max = M[n];
      }
      expect(walkRange(walk, a, b)).toEqual([min, max]);
    }
    expect(walkRange(walk, 0, 12)).toEqual([-2, 1]);
    expect(walkRange(walk, 0, 13)).toEqual([-3, 1]);
  });

  it('keeps M(x)/√x between −0.57 and 0.45 for 200 ≤ x ≤ 10⁶', () => {
    // Measured: the largest value is 0.4378 at x = 300,551 and the smallest −0.5657 at x = 200 itself,
    // where M = −8 (M has stood at −8 since x = 199). The same two records stand up to 10⁷.
    let max = -Infinity;
    let min = Infinity;
    for (let x = RATIO_FROM; x <= MILLION; x++) {
      const ratio = M[x] / Math.sqrt(x);
      if (ratio > max) max = ratio;
      if (ratio < min) min = ratio;
    }
    expect(max).toBeLessThan(0.45);
    expect(min).toBeGreaterThan(-0.57);
    expect(min).toBeCloseTo(-8 / Math.sqrt(200), 12);
    expect(walk.extremes.max).toBeCloseTo(max, 12);
    expect(walk.extremes.min).toBeCloseTo(min, 12);
    expect(walk.extremes.maxAt).toBe(300_551);
    expect(walk.extremes.minAt).toBe(200);
    // Mertens' conjecture |M(x)| < √x does hold this far (it fails somewhere beyond 10¹⁶).
    let beyondRootX = 0;
    for (let x = 2; x <= MILLION; x++) if (!(Math.abs(M[x]) < Math.sqrt(x))) beyondRootX++;
    expect(beyondRootX).toBe(0);
  });

  it('has a random twin that steps at the same places and wanders about √x', () => {
    const limit = 100_000;
    let squares = 0;
    const samples = 40;
    for (let seed = 1; seed <= samples; seed++) {
      const twin = extendRandomWalk(makeWalk(limit), walk.steps, makeRng(seed), limit);
      if (seed === 1) {
        let mismatched = 0;
        let stepCount = 0;
        for (let n = 1; n <= limit; n++) {
          if ((twin.steps[n] === 0) !== (walk.steps[n] === 0)) mismatched++;
          if (twin.steps[n] !== 0) stepCount++;
        }
        expect(mismatched).toBe(0);
        // The density of squarefree numbers is 6/π².
        expect(stepCount / limit).toBeCloseTo(6 / Math.PI ** 2, 3);
        // The same seed gives the same walk.
        const again = extendRandomWalk(makeWalk(limit), walk.steps, makeRng(1), limit);
        expect(again.value).toBe(twin.value);
      }
      squares += twin.value ** 2 / limit;
      expect(Math.abs(twin.extremes.max)).toBeLessThan(4);
      expect(Math.abs(twin.extremes.min)).toBeLessThan(4);
    }
    // The variance of W(x) is the number of steps, 6x/π²: a root mean square of 0.78 √x.
    const rms = Math.sqrt(squares / samples);
    expect(rms).toBeGreaterThan(0.55);
    expect(rms).toBeLessThan(1.05);
  });
});

describe('the Redheffer matrix', () => {
  it('has a 1 in the first column and wherever the row number divides the column number', () => {
    expect(redhefferMatrix(6)).toEqual([
      [1, 1, 1, 1, 1, 1],
      [1, 1, 0, 1, 0, 1],
      [1, 0, 1, 0, 0, 1],
      [1, 0, 0, 1, 0, 0],
      [1, 0, 0, 0, 1, 0],
      [1, 0, 0, 0, 0, 1],
    ]);
  });

  it('has determinant M(n) for every n ≤ 60, by exact elimination', () => {
    for (let n = 1; n <= 60; n++) expect(redhefferDeterminant(n)).toBe(M[n]);
    for (const n of [97, 150, 221, 300]) expect(redhefferDeterminant(n)).toBe(M[n]);
  });

  it('gives the same determinant in big integers', () => {
    for (const n of [1, 2, 13, 31, 60]) expect(integerDeterminant(redhefferMatrix(n), true)).toBe(BigInt(M[n]));
  });

  it('falls back to big integers when doubles would not be exact', () => {
    // A Vandermonde matrix on 1 … 12: its determinant is 1!·2!·…·11!, far beyond 2⁵³.
    const size = 12;
    const vandermonde = Array.from({ length: size }, (_, i) => Array.from({ length: size }, (_, j) => (i + 1) ** j));
    let expected = BigInt(1);
    let factorial = BigInt(1);
    for (let k = 1; k < size; k++) {
      factorial *= BigInt(k);
      expected *= factorial;
    }
    expect(integerDeterminant(vandermonde)).toBe(expected);
    expect(integerDeterminant([[2, 0], [0, 0]])).toBe(BigInt(0));
    expect(integerDeterminant([[0, 1], [1, 0]])).toBe(BigInt(-1));
  });
});

describe('Farey sequences', () => {
  const counts = fareyCounts(500);

  it('have 1 + φ(1) + … + φ(n) terms, in order, in lowest terms', () => {
    const phi = totients(200);
    expect(Array.from(phi.slice(1, 13))).toEqual([1, 1, 2, 2, 4, 2, 6, 4, 6, 4, 10, 4]);
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
    let expected = 1;
    for (let n = 1; n <= 200; n++) {
      expected += phi[n];
      const sequence = fareySequence(n);
      expect(sequence.length).toBe(expected);
      expect(counts[n]).toBe(expected - 1);
      expect(sequence[0]).toEqual([0, 1]);
      expect(sequence[sequence.length - 1]).toEqual([1, 1]);
      if (n > 40 && n % 20 !== 0) continue;
      for (const [a, b] of sequence) {
        expect(b).toBeLessThanOrEqual(n);
        expect(gcd(a, b)).toBe(1);
      }
    }
    expect(fareySequence(5).map(([a, b]) => `${a}/${b}`).join(' ')).toBe('0/1 1/5 1/4 1/3 2/5 1/2 3/5 2/3 3/4 4/5 1/1');
  });

  it('have neighbours a/b < c/d with bc − ad = 1', () => {
    for (const n of [1, 2, 7, 12, 60, 200]) {
      const sequence = fareySequence(n);
      for (let k = 1; k < sequence.length; k++) {
        const [a, b] = sequence[k - 1];
        const [c, d] = sequence[k];
        expect(b * c - a * d).toBe(1);
        // And the two denominators are too large to admit the mediant yet.
        expect(b + d).toBeGreaterThan(n);
      }
    }
  });

  it('hide the Möbius walk: Σ cos 2πf over the sequence is M(n) + 1', () => {
    for (let n = 1; n <= 300; n++) {
      const scan = makeFareyScan(n, counts[n]);
      stepFareyScan(scan);
      expect(scan.count).toBe(counts[n]);
      expect(Math.abs(scan.cosSum - (M[n] + 1))).toBeLessThan(1e-9);
      expect(Math.abs(scan.sinSum)).toBeLessThan(1e-9);
    }
  });

  it('are nearly evenly spaced: D(n)/√n stays below 0.28 for n ≤ 500', () => {
    // Measured: the largest value for 2 ≤ n ≤ 500 is 0.2727.
    let largest = 0;
    for (let n = 2; n <= 500; n++) {
      const scan = makeFareyScan(n, counts[n], false);
      stepFareyScan(scan);
      const scaled = scan.absSum / Math.sqrt(n);
      if (scaled > largest) largest = scaled;
      if (n > 2) expect(scaled).toBeGreaterThan(0.05);
    }
    expect(largest).toBeLessThan(0.28);
    expect(largest).toBeGreaterThan(0.25);
    // F₅ by hand: the fractions in (0, 1] against k/10.
    const five = makeFareyScan(5, 10);
    stepFareyScan(five);
    const byHand = [1 / 5, 1 / 4, 1 / 3, 2 / 5, 1 / 2, 3 / 5, 2 / 3, 3 / 4, 4 / 5, 1].reduce((sum, f, k) => sum + Math.abs(f - (k + 1) / 10), 0);
    expect(five.absSum).toBeCloseTo(byHand, 14);
  });

  it('are far more evenly spaced than the same number of random points', () => {
    for (const n of [5, 30, 60]) {
      const scan = makeFareyScan(n, counts[n], false);
      stepFareyScan(scan);
      const fractions = fareySequence(n).slice(1).map(([a, b]) => a / b);
      expect(spacingDiscrepancy(fractions)).toBeCloseTo(scan.absSum, 12);
      // Random points: the sum is a Brownian-bridge area, about 0.31 √N on average.
      let mean = 0;
      for (let seed = 1; seed <= 40; seed++) {
        const rng = makeRng(seed);
        const points = Array.from({ length: counts[n] }, () => rng.uniform()).sort((x, y) => x - y);
        mean += spacingDiscrepancy(points) / Math.sqrt(counts[n]) / 40;
      }
      expect(mean).toBeGreaterThan(0.22);
      expect(mean).toBeLessThan(0.42);
      if (n >= 30) expect(mean * Math.sqrt(counts[n])).toBeGreaterThan(3 * scan.absSum);
    }
  });

  it('give the same sums whether scanned in one pass or in slices', () => {
    const whole = makeFareyScan(400, counts[400]);
    stepFareyScan(whole);
    const sliced = makeFareyScan(400, counts[400]);
    let slices = 0;
    while (!stepFareyScan(sliced, 999)) slices++;
    expect(slices).toBe(Math.floor(counts[400] / 999));
    expect(sliced).toEqual(whole);
  });

  it('satisfy Franel’s identity for the sum of squared displacements', () => {
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
    for (const n of [1, 2, 3, 7, 12, 30, 60, 120]) {
      const scan = makeFareyScan(n, counts[n], false);
      stepFareyScan(scan);
      let sum = 0;
      for (let a = 1; a <= n; a++) {
        for (let b = 1; b <= n; b++) sum += (M[Math.floor(n / a)] * M[Math.floor(n / b)] * gcd(a, b) ** 2) / (a * b);
      }
      expect(scan.squareSum).toBeCloseTo((sum - 1) / (12 * counts[n]), 12);
    }
  });
});

describe('divisor sums', () => {
  const table = divisorSums(100_000);

  it('agree three ways: a sieve over divisors, a segmented sieve over primes, and factorising', () => {
    const primes = makeDivisorScan(100_000).primes;
    const segment = sigmaSegment(1, 100_000, primes);
    let wrong = 0;
    for (let n = 1; n <= 100_000; n++) if (segment[n - 1] !== table[n]) wrong++;
    expect(wrong).toBe(0);
    const offset = sigmaSegment(90_001, 100_000, primes);
    for (let n = 90_001; n <= 100_000; n++) expect(offset[n - 90_001]).toBe(table[n]);
    for (let n = 1; n <= 3000; n++) expect(sigmaOf(n)).toBe(table[n]);
    expect(sigmaOf(720_720)).toBe(3_249_792);
    expect(factorise(5040)).toEqual([[2, 4], [3, 2], [5, 1], [7, 1]]);
    expect(factorise(9_999_991)).toEqual([[9_999_991, 1]]);
    expect(divisorsOf(12)).toEqual([1, 2, 3, 4, 6, 12]);
    for (const n of [1, 97, 360, 5040, 65_536]) {
      const divisors = divisorsOf(n);
      expect(divisors.reduce((s, d) => s + d, 0)).toBe(table[n]);
      expect(divisors.every((d) => n % d === 0)).toBe(true);
    }
    expect(divisorsOf(5040).length).toBe(60);
  });

  it('computes harmonic numbers to rounding error', () => {
    for (const n of [1, 2, 10, 63, 64, 65, 1000, 100_000]) {
      let direct = 0;
      for (let k = n; k >= 1; k--) direct += 1 / k;
      expect(Math.abs(harmonic(n) - direct)).toBeLessThan(1e-13);
    }
    expect(harmonic(1)).toBe(1);
    expect(harmonic(4)).toBeCloseTo(25 / 12, 15);
  });
});

describe('Robin’s and Lagarias’s inequalities', () => {
  const scan = makeDivisorScan(MILLION);
  for (let x = 0; x < MILLION; x += 123_456) stepDivisorScan(scan, x + 123_456);

  it('Robin’s inequality has exactly 27 exceptions, the last of them 5040, and none from there to 10⁶', () => {
    // Convention: n = 1 is left out (ln ln 1 does not exist); n = 2 counts, because the bound is negative there.
    expect(scan.done).toBe(MILLION);
    expect(scan.robinExceptions).toEqual([
      2, 3, 4, 5, 6, 8, 9, 10, 12, 16, 18, 20, 24, 30, 36, 48, 60, 72, 84, 120, 180, 240, 360, 720, 840, 2520, 5040,
    ]);
    expect(Math.max(...scan.robinExceptions)).toBe(ROBIN_THRESHOLD);
    expect(robinBound(2)).toBeLessThan(0);
    expect(EXP_GAMMA).toBeCloseTo(1.7810724179901979, 14);
    // The same list straight from the definition, without the scan's shortcuts.
    const table = divisorSums(20_000);
    const direct: number[] = [];
    for (let n = 2; n <= 20_000; n++) if (table[n] >= robinBound(n)) direct.push(n);
    expect(direct).toEqual(scan.robinExceptions);
  });

  it('beyond 5040 the closest approach below 10⁶ is at 10,080, 1.4% short of the bound', () => {
    expect(scan.closest?.n).toBe(10_080);
    expect(scan.closest?.sigma).toBe(39_312);
    expect(scan.closest?.ratio).toBeCloseTo(0.98582, 5);
    const table = divisorSums(200_000);
    let best = 0;
    for (let n = ROBIN_THRESHOLD + 1; n <= 200_000; n++) best = Math.max(best, table[n] / robinBound(n));
    expect(best).toBeCloseTo(scan.closest?.ratio ?? 0, 12);
  });

  it('Lagarias’s inequality holds for 1 ≤ n ≤ 10⁶, with equality only at 1', () => {
    expect(scan.lagariasExceptions).toEqual([]);
    expect(lagariasBound(harmonic(1))).toBe(1);
    const table = divisorSums(100_000);
    let violations = 0;
    for (let n = 2; n <= 100_000; n++) if (!(table[n] < lagariasBound(harmonic(n)))) violations++;
    expect(violations).toBe(0);
    // The tightest case after n = 1 is n = 12: σ(12) = 28 against a bound of 28.32.
    expect(scan.lagariasMarginAt).toBe(12);
    expect(scan.lagariasMargin).toBeCloseTo(0.011364, 5);
    expect(scan.harmonic).toBeCloseTo(harmonic(MILLION), 10);
  });

  it('gives the same result in one slice as in many', () => {
    const once = stepDivisorScan(makeDivisorScan(50_000), 50_000);
    const many = makeDivisorScan(50_000);
    for (let x = 0; x < 50_000; x += 777) stepDivisorScan(many, x + 777);
    expect(many.robinExceptions).toEqual(once.robinExceptions);
    expect(many.records).toEqual(once.records);
    expect(many.closest).toEqual(once.closest);
    expect(many.lagariasMarginAt).toBe(once.lagariasMarginAt);
  });

  it('its record-holders for σ(n)/n are the superabundant numbers, generated independently', () => {
    const generated = superabundantUpTo(MILLION);
    expect(generated.slice(0, 12)).toEqual([1, 2, 4, 6, 12, 24, 36, 48, 60, 120, 180, 240]);
    expect(scan.records.map((r) => r.n)).toEqual(generated.slice(1));
    for (const record of scan.records) expect(record.ratio).toBeCloseTo(sigmaOf(record.n) / robinBound(record.n), 12);
  });
});

describe('colossally abundant numbers', () => {
  const list = colossallyAbundant(400);

  it('begin 2, 6, 12, 60, 120, 360, 2520, 5040, 55440, 720720, …', () => {
    expect(list.slice(0, 15).map((c) => c.value)).toEqual([
      2, 6, 12, 60, 120, 360, 2520, 5040, 55_440, 720_720, 1_441_440, 4_324_320, 21_621_600, 367_567_200, 6_983_776_800,
    ]);
    expect(list.slice(0, 10).map((c) => c.step)).toEqual([2, 3, 2, 5, 2, 3, 7, 2, 11, 13]);
  });

  it('carry the right σ(n)/n and ratio, checked against the factorised number', () => {
    for (const c of list) {
      if (!(c.value < 1e15)) break;
      expect(c.abundancy).toBeCloseTo(sigmaOf(c.value) / c.value, 12);
      expect(c.logN).toBeCloseTo(Math.log(c.value), 11);
      if (c.value > 2) expect(c.ratio).toBeCloseTo(sigmaOf(c.value) / robinBound(c.value), 11);
      expect(factorise(c.value)).toEqual(c.primes.map((p, i) => [p, c.exponents[i]]));
    }
  });

  it('are superabundant, with exponents that never increase and thresholds that decrease', () => {
    const superabundant = new Set(superabundantUpTo(1e15));
    let checked = 0;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (c.value < 1e15) {
        expect(superabundant.has(c.value)).toBe(true);
        checked++;
      }
      for (let k = 1; k < c.exponents.length; k++) expect(c.exponents[k]).toBeLessThanOrEqual(c.exponents[k - 1]);
      if (i > 0) expect(c.epsilon).toBeLessThan(list[i - 1].epsilon);
    }
    // Nineteen of them lie below 10¹⁵, the last being 288,807,105,787,200.
    expect(checked).toBe(19);
  });

  it('all satisfy Robin’s inequality beyond 5040, and close in on the bound at Ramanujan’s rate', () => {
    for (const c of list) {
      if (c.value <= ROBIN_THRESHOLD) expect(c.value === 2 || c.ratio > 1).toBe(true);
      else expect(c.ratio).toBeLessThan(1);
    }
    // After 5040 the ratio dips to 0.9645 (at 21,621,600) before it starts to climb.
    const lowest = list.slice(8).reduce((a, b) => (b.ratio < a.ratio ? b : a));
    expect(lowest.value).toBe(21_621_600);
    expect(lowest.ratio).toBeCloseTo(0.96453, 4);
    expect(list[399].ratio).toBeGreaterThan(0.9975);
    // (1 − ratio) √(ln n) ln ln n should approach 2(√2 − 1) = 0.828, with oscillations.
    expect(RAMANUJAN_GAP).toBeCloseTo(0.8284, 4);
    for (const c of list.slice(60)) {
      const scaled = (1 - c.ratio) * Math.sqrt(c.logN) * Math.log(c.logN);
      expect(Math.abs(scaled - RAMANUJAN_GAP)).toBeLessThan(0.12);
    }
  });
});

describe('Li’s criterion', () => {
  const zeros = zetaZeros(2000);

  it('recovers λ₁ = 1 + γ/2 − ½ ln 4π from 2000 zeros and the tail estimate', () => {
    expect(LI_LAMBDA_1).toBeCloseTo(0.0230957089661, 12);
    const first = liCoefficient(1, zeros);
    // The zeros alone fall 1.9% short; the estimate of the tail closes the gap.
    expect(Math.abs(first.partial - LI_LAMBDA_1) / LI_LAMBDA_1).toBeLessThan(0.02);
    expect(Math.abs(first.partial - LI_LAMBDA_1) / LI_LAMBDA_1).toBeGreaterThan(0.018);
    expect(Math.abs(first.value - LI_LAMBDA_1)).toBeLessThan(first.uncertainty);
    expect(Math.abs(first.value - LI_LAMBDA_1) / LI_LAMBDA_1).toBeLessThan(1e-6);
    expect(first.cutoff).toBeGreaterThan(zeros[1999] - 2);
    expect(first.cutoff).toBeLessThan(zeros[1999] + 2);
    // With fewer zeros the estimate is cruder but still inside its stated uncertainty.
    for (const count of [100, 500, 1000]) {
      const rough = liCoefficient(1, zeros, count);
      expect(Math.abs(rough.value - LI_LAMBDA_1)).toBeLessThan(rough.uncertainty);
    }
    expect(liCoefficient(3, [], 0).value).toBeNaN();
  });

  it('gives positive, increasing coefficients for n ≤ 30', () => {
    let previous = 0;
    for (let n = 1; n <= 30; n++) {
      const c = liCoefficient(n, zeros);
      expect(c.partial).toBeGreaterThan(0);
      expect(c.value).toBeGreaterThan(previous);
      expect(c.tail / c.value).toBeLessThan(0.025);
      previous = c.value;
    }
    // λ₂, from the literature: 0.0923457352…
    expect(liCoefficient(2, zeros).value).toBeCloseTo(0.0923457352, 8);
  });
});
