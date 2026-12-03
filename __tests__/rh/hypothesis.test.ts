import { describe, expect, it, vi } from 'vitest';
import { integrate } from '@/lib/rh/numerics';
import { zetaZeros } from '@/lib/rh/zeta';
import { chebyshevPsi, li, primeCounts, primeFlags, psiFromZeros, zeroWave } from '@/lib/rh/primes';
import {
  GAP_SCALES,
  SCHOENFELD_PI_FROM,
  SCHOENFELD_PSI_FROM,
  WITNESS_SCAN_MAX,
  advanceBoundScan,
  advanceGapScan,
  advanceWitnessScan,
  bachBound,
  boundScanColumnStart,
  chorusAmplitude,
  counterfactualPsi,
  digitsGuaranteed,
  growthExponent,
  isStrongProbablePrime,
  largestRealPart,
  leastWitness,
  lnErrorScales,
  makeBoundScan,
  makeGapScan,
  makeWitnessScan,
  modPow,
  provedScalesCrossover,
  quartetWave,
  recordGaps,
  rogueShift,
  rogueShiftOfJ,
  rogueShiftOfPi,
  schoenfeldPiBound,
  schoenfeldPsiBound,
  takeoverLog10,
  waveAmplitude,
} from '@/lib/rh/hypothesis';

vi.setConfig({ testTimeout: 30_000 });

const zeros = zetaZeros(500);

describe('a zero moved off the line', () => {
  it('changes nothing when the zero stays at real part one half', () => {
    for (const x of [10, 1234.5, 1e6, 1e12]) {
      for (const index of [0, 7, 19]) {
        expect(counterfactualPsi(x, zeros, index, 0.5)).toBe(psiFromZeros(x, zeros));
        expect(rogueShift(x, zeros[index], 0.5)).toBe(0);
        expect(rogueShiftOfPi(x, zeros[index], 0.5)).toBe(0);
      }
    }
    expect(largestRealPart(0.5)).toBe(0.5);
    expect(takeoverLog10(zeros, 500, 0, 0.5)).toBe(Infinity);
  });

  it('replaces one wave by the two waves of a quartet', () => {
    const g = zeros[0];
    for (const beta of [0.6, 0.75, 0.9, 0.2]) {
      for (const x of [20, 3000, 1e7]) {
        expect(quartetWave(x, g, beta)).toBe(zeroWave(x, g, beta) + zeroWave(x, g, 1 - beta));
        // The quartet is the same whichever of its two real parts is named.
        expect(quartetWave(x, g, beta)).toBeCloseTo(quartetWave(x, g, 1 - beta), 6);
        const honest = psiFromZeros(x, zeros, 100);
        const moved = counterfactualPsi(x, zeros, 0, beta, 100);
        expect(moved - honest).toBeCloseTo(quartetWave(x, g, beta) - zeroWave(x, g), 6);
      }
    }
  });

  it('never exceeds the envelope 2x^β/|ρ|, and reaches it', () => {
    const g = zeros[2];
    const beta = 0.7;
    let closest = 0;
    for (let u = 3; u < 20; u += 0.001) {
      const x = Math.exp(u);
      const ratio = Math.abs(zeroWave(x, g, beta)) / waveAmplitude(x, g, beta);
      expect(ratio).toBeLessThanOrEqual(1 + 1e-12);
      closest = Math.max(closest, ratio);
    }
    expect(closest).toBeGreaterThan(0.9999);
  });

  it('grows like x to the power max(β, 1 − β)', () => {
    for (const beta of [0.7, 0.8, 0.95, 0.25]) {
      for (const index of [0, 4]) {
        const logs: number[] = [];
        const values: number[] = [];
        for (let u = Math.log(1e6); u <= Math.log(1e12); u += 0.002) {
          logs.push(u);
          values.push(quartetWave(Math.exp(u), zeros[index], beta));
        }
        expect(Math.abs(growthExponent(logs, values) - largestRealPart(beta))).toBeLessThan(0.02);
      }
    }
    // A zero on the line gives a wave that grows like √x.
    const logs: number[] = [];
    const values: number[] = [];
    for (let u = Math.log(1e6); u <= Math.log(1e12); u += 0.002) {
      logs.push(u);
      values.push(zeroWave(Math.exp(u), zeros[0]));
    }
    expect(Math.abs(growthExponent(logs, values) - 0.5)).toBeLessThan(0.005);
  });

  it('finds where the rogue wave outgrows all the others together', () => {
    for (const beta of [0.55, 0.75, 0.9]) {
      const log10 = takeoverLog10(zeros, 500, 0, beta);
      const rogue = (x: number) => waveAmplitude(x, zeros[0], beta);
      const others = (x: number) => chorusAmplitude(x, zeros, 500, 0);
      expect(rogue(10 ** (log10 + 0.01))).toBeGreaterThan(others(10 ** (log10 + 0.01)));
      expect(rogue(10 ** (log10 - 0.01))).toBeLessThan(others(10 ** (log10 - 0.01)));
    }
    // With the first zero at real part ¾ the takeover is complete before 10⁸.
    expect(takeoverLog10(zeros, 500, 0, 0.75)).toBeGreaterThan(4);
    expect(takeoverLog10(zeros, 500, 0, 0.75)).toBeLessThan(8);
    // The same on either side of the line, and later for a higher zero.
    expect(takeoverLog10(zeros, 500, 0, 0.25)).toBeCloseTo(takeoverLog10(zeros, 500, 0, 0.75), 9);
    expect(takeoverLog10(zeros, 500, 10, 0.75)).toBeGreaterThan(takeoverLog10(zeros, 500, 0, 0.75));
  });

  it('carries the change from ψ to the count of primes two ways that agree', () => {
    // J is the integral of dψ/ln t, so between a and b the shift in J is
    // [D/ln t] + ∫ D(t) dt/(t ln² t), with D the shift in ψ. Substituting t = e^u:
    const g = zeros[0];
    for (const beta of [0.65, 0.75, 0.9]) {
      const a = 50;
      const b = 5000;
      const D = (t: number) => rogueShift(t, g, beta);
      const byParts =
        D(b) / Math.log(b) - D(a) / Math.log(a) + integrate((u) => D(Math.exp(u)) / (u * u), Math.log(a), Math.log(b), 20000);
      const byEi = rogueShiftOfJ(b, g, beta) - rogueShiftOfJ(a, g, beta);
      expect(Math.abs(byEi - byParts)).toBeLessThan(1e-6 * Math.max(1, Math.abs(byEi)));
    }
  });

  it('miscounts the primes below a million by hundreds when the first zero sits at ¾', () => {
    const shift = rogueShiftOfPi(1e6, zeros[0], 0.75);
    // Leading size 2x^β/(|ρ| ln x) ≈ 324.
    const scale = waveAmplitude(1e6, zeros[0], 0.75) / Math.log(1e6);
    expect(Math.abs(shift)).toBeLessThan(1.2 * scale);
    let peak = 0;
    for (let u = Math.log(5e5); u <= Math.log(1e6); u += 0.01) peak = Math.max(peak, Math.abs(rogueShiftOfPi(Math.exp(u), zeros[0], 0.75)));
    expect(peak).toBeGreaterThan(0.8 * scale);
    expect(peak).toBeGreaterThan(200);
    // The true error π(x) − li(x) is far smaller there.
    const counts = primeCounts(1_000_000);
    expect(Math.abs(counts[1_000_000] - li(1e6))).toBeLessThan(131);
  });
});

describe('Schoenfeld’s bounds', () => {
  const scan = makeBoundScan(1_000_000);
  while (advanceBoundScan(scan, 5));

  it('scans in slices to the same result as in one go', () => {
    const whole = makeBoundScan(200_000);
    expect(advanceBoundScan(whole)).toBe(false);
    const sliced = makeBoundScan(200_000);
    let slices = 0;
    while (advanceBoundScan(sliced, 0)) slices++;
    expect(slices).toBeGreaterThan(1);
    expect(sliced.pi.worst).toEqual(whole.pi.worst);
    expect(sliced.psi.worst).toEqual(whole.psi.worst);
    expect(Array.from(sliced.pi.error)).toEqual(Array.from(whole.pi.error));
    expect(sliced.primeCount).toBe(17984);
  });

  it('counts the primes and sums ψ correctly on the way', () => {
    expect(scan.done).toBe(true);
    expect(scan.primeCount).toBe(78498);
    expect(scan.psiValue).toBeCloseTo(chebyshevPsi(1_000_000)[1_000_000], 6);
  });

  it('hold at every integer, and just below every integer, from 2657 (π) and 74 (ψ) to a million', () => {
    expect(scan.pi.failuresInRange).toBe(0);
    expect(scan.psi.failuresInRange).toBe(0);
    expect(scan.pi.worst.ratio).toBeLessThan(1);
    expect(scan.psi.worst.ratio).toBeLessThan(1);
  });

  it('agree with a direct check from tables', () => {
    const counts = primeCounts(100_000);
    const psi = chebyshevPsi(100_000);
    let worstPi = 0;
    let worstPsi = 0;
    for (let n = 74; n <= 100_000; n++) {
      const psiBound = schoenfeldPsiBound(n);
      worstPsi = Math.max(worstPsi, Math.abs(psi[n] - n) / psiBound, Math.abs(psi[n - 1] - n) / psiBound);
      if (n < SCHOENFELD_PI_FROM) continue;
      const l = li(n);
      const bound = schoenfeldPiBound(n);
      worstPi = Math.max(worstPi, Math.abs(counts[n] - l) / bound);
      if (n > SCHOENFELD_PI_FROM) worstPi = Math.max(worstPi, Math.abs(counts[n - 1] - l) / bound);
    }
    expect(worstPi).toBeLessThan(1);
    expect(worstPsi).toBeLessThan(1);
    expect(scan.pi.worst.ratio).toBeCloseTo(worstPi, 9);
    expect(scan.psi.worst.ratio).toBeCloseTo(worstPsi, 9);
  });

  it('fail just below 2657, as the range of the theorem implies', () => {
    // 2657 is prime; just below it π(x) = 383 while li(x) is already 16.6 above that, and the bound is 16.2.
    const failure = scan.pi.lastFailure;
    expect(failure).not.toBeNull();
    expect(failure!.at).toBe(2657);
    expect(failure!.below).toBe(true);
    expect(failure!.ratio).toBeGreaterThan(1);
    expect(failure!.ratio).toBeCloseTo((li(2657) - 383) / schoenfeldPiBound(2657), 12);
    expect(failure!.ratio).toBeLessThan(1.03);
    expect(primeFlags(2657)[2657]).toBe(1);
    expect(Math.abs(383 - li(2657))).toBeGreaterThan(schoenfeldPiBound(2657));
    // The ψ bound is stated from 73.2, and in fact last fails earlier: just below 59.
    expect(scan.psi.lastFailure!.at).toBe(59);
    expect(scan.psi.lastFailure!.below).toBe(true);
    const psi = chebyshevPsi(100);
    expect(Math.abs(psi[58] - 59)).toBeGreaterThan(schoenfeldPsiBound(59));
    for (let n = 60; n <= 100; n++) {
      expect(Math.abs(psi[n - 1] - n)).toBeLessThan(schoenfeldPsiBound(n));
      expect(Math.abs(psi[n] - n)).toBeLessThan(schoenfeldPsiBound(n));
    }
    expect(SCHOENFELD_PSI_FROM).toBeGreaterThan(59);
  });

  it('keeps the largest error of each column of a logarithmic axis', () => {
    expect(boundScanColumnStart(scan, 0)).toBe(2);
    expect(boundScanColumnStart(scan, scan.columns)).toBeCloseTo(1_000_000, 6);
    const counts = primeCounts(1_000_000);
    const column = 200;
    const from = Math.ceil(boundScanColumnStart(scan, column));
    const to = Math.ceil(boundScanColumnStart(scan, column + 1)) - 1;
    let largest = 0;
    for (let n = from; n <= to; n++) largest = Math.max(largest, Math.abs(counts[n] - li(n)), Math.abs(counts[n - 1] - li(n)));
    expect(scan.pi.error[column]).toBeCloseTo(largest, 6);
  });
});

describe('three scales of error term', () => {
  it('reproduces the bounds where a double can hold them', () => {
    const x = 1e30;
    const L = Math.log(x);
    const scales = lnErrorScales(L);
    expect(Math.exp(scales.riemann)).toBeCloseTo(schoenfeldPiBound(x), -4);
    expect(scales.riemann).toBeCloseTo(Math.log(schoenfeldPiBound(x)), 10);
    expect(scales.count).toBeCloseTo(Math.log(x / L), 10);
    expect(scales.classical).toBeCloseTo(Math.log(9.2211 * x * Math.sqrt(L) * Math.exp(-0.8476 * Math.sqrt(L))), 10);
    expect(scales.vinogradovKorobov).toBeCloseTo(
      Math.log(0.028 * x * L ** 0.801 * Math.exp(-0.1853 * L ** 0.6 * Math.log(L) ** -0.2)),
      10,
    );
  });

  it('orders them: the bound from the hypothesis far below both earlier ones', () => {
    for (const L of [100, 2000]) {
      const s = lnErrorScales(L);
      expect(s.riemann).toBeLessThan(s.classical);
      expect(s.riemann).toBeLessThan(s.vinogradovKorobov);
      // The hypothesis fixes about half the digits of π(x).
      const digits = (L - Math.log(L)) / Math.LN10;
      expect(digitsGuaranteed(L, s.riemann) / digits).toBeGreaterThan(0.45);
      expect(digitsGuaranteed(L, s.riemann) / digits).toBeLessThan(0.55);
      expect(digitsGuaranteed(L, s.count)).toBe(0);
    }
    // With today's explicit constants the classical form is the stronger of
    // the two proved bounds across this whole range, not the weaker.
    expect(lnErrorScales(2000).classical).toBeLessThan(lnErrorScales(2000).vinogradovKorobov);
    // At x = e¹⁰⁰ neither proved bound is yet smaller than π(x) itself.
    expect(digitsGuaranteed(100, lnErrorScales(100).classical)).toBe(0);
    expect(digitsGuaranteed(100, lnErrorScales(100).vinogradovKorobov)).toBe(0);
    // At x = 10¹⁰⁰⁰, where π(x) has 997 digits: 494 of them against fewer than twelve.
    const L = 1000 * Math.LN10;
    const s = lnErrorScales(L);
    expect(Math.floor(digitsGuaranteed(L, s.riemann))).toBe(494);
    expect(digitsGuaranteed(L, s.classical)).toBeGreaterThan(11);
    expect(digitsGuaranteed(L, s.classical)).toBeLessThan(12);
    expect(digitsGuaranteed(L, s.vinogradovKorobov)).toBeLessThan(2);
  });

  it('puts the crossover of the two proved forms near ln x = 1.8 × 10⁹', () => {
    // Fiori, Kadiri and Swidinsky state that their bound is the best up to exp(1.8 × 10⁹).
    const L = provedScalesCrossover();
    expect(L).toBeGreaterThan(1.6e9);
    expect(L).toBeLessThan(2.0e9);
    expect(lnErrorScales(10 * L).vinogradovKorobov).toBeLessThan(lnErrorScales(10 * L).classical);
    expect(lnErrorScales(L / 10).vinogradovKorobov).toBeGreaterThan(lnErrorScales(L / 10).classical);
    // Even there, neither comes within sight of a power saving: the error is not known to be O(x^0.999).
    const far = 1e12;
    expect(lnErrorScales(far).vinogradovKorobov).toBeGreaterThan(0.999 * far);
  });
});

describe('gaps between primes', () => {
  // The maximal gaps, from the literature (OEIS A005250 and A002386).
  const KNOWN: [number, number][] = [
    [1, 2], [2, 3], [4, 7], [6, 23], [8, 89], [14, 113], [18, 523], [20, 887], [22, 1129], [34, 1327],
    [36, 9551], [44, 15683], [52, 19609], [72, 31397], [86, 155921], [96, 360653], [112, 370261], [114, 492113],
  ];

  it('finds the record gaps up to a million', () => {
    const records = recordGaps(1_000_000);
    expect(records.map((r) => [r.gap, r.after])).toEqual(KNOWN);
    expect(records).toContainEqual({ gap: 114, after: 492113 });
  });

  it('finds the next ones in slices, up to five million', () => {
    const scan = makeGapScan(5_000_000);
    let slices = 0;
    while (advanceGapScan(scan, 2)) slices++;
    expect(slices).toBeGreaterThan(0);
    expect(scan.primeCount).toBe(348513);
    expect(scan.records.slice(KNOWN.length).map((r) => [r.gap, r.after])).toEqual([
      [118, 1349533],
      [132, 1357201],
      [148, 2010733],
      [154, 4652353],
    ]);
  });

  it('keeps every record gap between Cramér’s conjectured size and the bound from the hypothesis', () => {
    for (const { gap, after } of recordGaps(1_000_000)) {
      if (after > 3) expect(gap).toBeLessThanOrEqual(GAP_SCALES.riemann(after));
      // Only the gaps after 2, 3 and 7 are longer than ln² p.
      expect(gap > GAP_SCALES.conjectured(after)).toBe(after <= 7);
      if (after > 3) expect(gap).toBeLessThan(GAP_SCALES.bakerHarmanPintz(after) * 4);
    }
    // The three scales are ordered from ten thousand onwards.
    for (const x of [1e4, 1e6, 1e9]) {
      expect(GAP_SCALES.conjectured(x)).toBeLessThan(GAP_SCALES.bakerHarmanPintz(x));
      expect(GAP_SCALES.bakerHarmanPintz(x)).toBeLessThan(GAP_SCALES.riemann(x));
    }
  });
});

describe('witnesses in the Miller–Rabin test', () => {
  it('raises to powers modulo n exactly', () => {
    expect(modPow(2, 10, 1000)).toBe(24);
    expect(modPow(3, 0, 7)).toBe(1);
    // Fermat: a^(p−1) ≡ 1 for a prime p just below the limit of exact arithmetic.
    const p = 89_999_999;
    expect(primeFlags(9500).slice(2).every((flag, i) => !flag || p % (i + 2) !== 0)).toBe(true);
    for (const a of [2, 3, 5, 12345678]) expect(modPow(a, p - 1, p)).toBe(1);
    expect(p).toBeLessThan(WITNESS_SCAN_MAX);
  });

  it('lets every prime pass to every base', () => {
    const flags = primeFlags(2000);
    for (let n = 3; n <= 2000; n += 2) {
      if (!flags[n]) continue;
      for (let a = 2; a < Math.min(n, 40); a++) expect(isStrongProbablePrime(n, a)).toBe(true);
    }
  });

  it('finds least witness 2 for 9 and 15, and 3 for 2047', () => {
    expect(leastWitness(9)).toBe(2);
    expect(leastWitness(15)).toBe(2);
    expect(2047).toBe(23 * 89);
    expect(isStrongProbablePrime(2047, 2)).toBe(true);
    expect(leastWitness(2047)).toBe(3);
    // The smallest composite that passes for both 2 and 3.
    expect(1373653).toBe(829 * 1657);
    expect(leastWitness(1373653)).toBe(5);
  });

  it('keeps the least witness under Bach’s bound for every odd composite below 10⁵', () => {
    const scan = makeWitnessScan(100_000);
    let slices = 0;
    while (advanceWitnessScan(scan, 1)) slices++;
    expect(slices).toBeGreaterThan(0);
    expect(scan.tightest.ratio).toBeGreaterThan(1);
    // The tightest case is the very first: 2 against 2 ln² 9.
    expect(scan.tightest.n).toBe(9);
    expect(scan.tightest.ratio).toBeCloseTo(bachBound(9) / 2, 12);
    expect(scan.records).toEqual([
      { n: 9, witness: 2 },
      { n: 2047, witness: 3 },
    ]);
    // Odd composites below 10⁵: 49,999 odd numbers from 3, less 9,591 odd primes.
    expect(scan.composites).toBe(49_999 - 9_591);
    // The strong pseudoprimes to base 2 (OEIS A001262).
    expect(scan.fooledByTwo.slice(0, 8)).toEqual([2047, 3277, 4033, 4681, 8321, 15841, 29341, 42799]);
    expect(scan.tally[3]).toBe(16);
    expect(scan.tally[2]).toBe(scan.composites - 16);
    // Checked directly as well.
    const flags = primeFlags(100_000);
    for (let n = 9; n < 100_000; n += 2) if (!flags[n]) expect(leastWitness(n)).toBeLessThan(bachBound(n));
  });

  it('first needs a witness above 3 at 1,373,653', () => {
    const scan = makeWitnessScan(1_400_000);
    advanceWitnessScan(scan);
    expect(scan.records).toEqual([
      { n: 9, witness: 2 },
      { n: 2047, witness: 3 },
      { n: 1373653, witness: 5 },
    ]);
  });
});
