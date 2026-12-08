import { describe, expect, it } from 'vitest';
import { fitRows } from '@/lib/twin-primes/counting';
import { MAX_WINDOW_LENGTH, MAX_WINDOW_TOP, clampWindow, twinsInWindow } from '@/lib/twin-primes/window';
import { scanTwins } from '@/lib/twin-primes/twin-scan';
import { TWIN_PRIME_CONSTANT } from '@/lib/twin-primes/hardy-littlewood';
import { createMonteCarlo, localFactorRow, monteCarloRatio, mulberry32, productOfFactors, stepMonteCarlo, survivingResidues } from '@/lib/twin-primes/constant';
import { BRUN_ESTIMATES, BRUN_REFERENCE, MEISSEL_MERTENS, PENTIUM, brunTail, firstDifference, reciprocalDigits, createReciprocalScan, extrapolatedBrun, reciprocalProgress, runReciprocalScanFor } from '@/lib/twin-primes/brun';
import { MERTENS_OVERSHOOT, UPPER_BOUND_HISTORY, exactAd, legendreSummary, mainTerm, rho, sieveCount, twinPairsAbove, twinSieveCells } from '@/lib/twin-primes/twin-sieve';
import { isProbablePrime, primesUpTo } from '@/lib/abc/factor';

describe('Counting Twins', () => {
  it('fits the published counts: ratio tends to 1 and the error stays far below √x', () => {
    const rows = fitRows();
    expect(rows).toHaveLength(19);
    const r18 = rows[17];
    expect(Math.abs(r18.ratio - 1)).toBeLessThan(1e-7);
    expect(r18.difference).toBeLessThan(0);
    expect(Math.abs(r18.difference)).toBeGreaterThan(1e7);
    for (const r of rows.filter((r) => r.exponent >= 8)) expect(r.differenceOverRoot).toBeLessThan(0.1);
    for (const r of rows) expect(r.simple).toBeLessThan(r.prediction);
  });

  it('counts twins in a window by direct sieving, agreeing with the full scan', () => {
    const w = twinsInWindow(1_000_000, 2_000_000);
    const scan = scanTwins([999_999, 2_000_000]);
    const [a, b] = scan.snapshots;
    expect(w.twins).toBe(b.twins - a.twins);
    expect(w.primes).toBe(b.primes - a.primes);
    expect(w.twins / w.predictedTwins).toBeGreaterThan(0.97);
    expect(w.twins / w.predictedTwins).toBeLessThan(1.03);
  });

  it('finds the expected density near 10^12 and clamps the extremes', () => {
    const w = twinsInWindow(1e12, 1e12 + 1e6);
    expect(Math.abs(w.twins / w.predictedTwins - 1)).toBeLessThan(0.05);
    // (1e12 + 1e6) window has about 2C₂·1e6/(log 1e12)² ≈ 1729 pairs.
    expect(w.predictedTwins).toBeGreaterThan(1700);
    expect(w.predictedTwins).toBeLessThan(1760);
    expect(clampWindow(-5, 3)).toEqual([2, 12]);
    expect(clampWindow(1e20, 1e9)).toEqual([MAX_WINDOW_TOP - MAX_WINDOW_LENGTH, MAX_WINDOW_TOP]);
    expect(clampWindow(Number.NaN, Number.NaN)).toEqual([2, 12]);
    const small = twinsInWindow(2, 12);
    expect(small.twins).toBe(3); // (3,5) (5,7) (11,13)
    expect(small.primes).toBe(5);
  });
});

describe('The Twin Prime Constant', () => {
  it('has the local factors 2 at p = 2 and 1 − 1/(p − 1)² at odd p', () => {
    expect(localFactorRow(2).factor).toBeCloseTo(2, 15);
    for (const p of [3, 5, 7, 11, 101]) {
      expect(localFactorRow(p).survivors).toBe(p - 2);
      expect(localFactorRow(p).factor).toBeCloseTo(1 - 1 / (p - 1) ** 2, 14);
    }
    expect(survivingResidues(5)).toEqual([false, true, true, false, true]);
    for (const p of [2, 3, 7, 13]) expect(survivingResidues(p).filter(Boolean).length).toBe(localFactorRow(p).survivors);
  });

  it('multiplies out to 2C₂ over the primes', () => {
    const v = productOfFactors(primesUpTo(1_000_000));
    expect(Math.abs(v - 2 * TWIN_PRIME_CONSTANT)).toBeLessThan(2e-6);
  });

  it('Monte Carlo sees about 2C₂ times the naive rate, reproducibly', () => {
    const mc = createMonteCarlo(6, 7);
    stepMonteCarlo(mc, 200_000);
    expect(monteCarloRatio(mc)).toBeGreaterThan(1.15);
    expect(monteCarloRatio(mc)).toBeLessThan(1.5);
    const again = createMonteCarlo(6, 7);
    stepMonteCarlo(again, 200_000);
    expect(again.twinHits).toBe(mc.twinHits);
    const big = createMonteCarlo(15, 3);
    stepMonteCarlo(big, 3000);
    expect(Number.isFinite(monteCarloRatio(big))).toBe(true);
    expect(createMonteCarlo(99).X).toBe(1e15);
    expect(createMonteCarlo(Number.NaN).X).toBe(1000);
    expect(monteCarloRatio(createMonteCarlo(5))).toBe(0);
    const r = mulberry32(1);
    for (let i = 0; i < 1000; i++) {
      const v = r();
      expect(v >= 0 && v < 1).toBe(true);
    }
  });
});

describe('Brun’s constant', () => {
  it('sums 1/p and the twin reciprocals, matching the twin scan', () => {
    const xs = [100, 1e4, 1e6, 1e7];
    const s = createReciprocalScan(xs);
    while (runReciprocalScanFor(s, 5));
    expect(reciprocalProgress(s)).toBe(1);
    const scan = scanTwins(xs);
    s.points.forEach((p, i) => expect(p.twinSum).toBeCloseTo(scan.snapshots[i].brun, 12));
    // Σ 1/p up to 10^7 ≈ log log 10^7 + M within 1e-4.
    const p7 = s.points[3];
    expect(Math.abs(p7.primeSum - (Math.log(Math.log(1e7)) + MEISSEL_MERTENS))).toBeLessThan(1e-4);
  });

  it('extrapolates towards the published estimates', () => {
    const scan = scanTwins([1e8]);
    const b = scan.snapshots[0].brun;
    const est = extrapolatedBrun(b, 1e8);
    expect(Math.abs(est - BRUN_REFERENCE)).toBeLessThan(2e-3);
    // The Sebah–Demichel partial sum to 10^16 plus the tail gives their estimate to 6 places.
    const partial = Number(BRUN_ESTIMATES[2].partial);
    expect(extrapolatedBrun(partial, 1e16)).toBeCloseTo(BRUN_REFERENCE, 6);
    expect(Number.isNaN(brunTail(1))).toBe(true);
    for (const e of BRUN_ESTIMATES) expect(Number(e.digits)).toBeCloseTo(e.estimate, 12);
  }, 30_000);

  it('checks the Pentium pair and the example division', () => {
    expect(isProbablePrime(BigInt(PENTIUM.pairLow))).toBe(true);
    expect(isProbablePrime(BigInt(PENTIUM.pairHigh))).toBe(true);
    expect(BigInt(PENTIUM.pairHigh) - BigInt(PENTIUM.pairLow)).toBe(BigInt(2));
    expect(PENTIUM.numerator / PENTIUM.denominator).toBeCloseTo(Number(PENTIUM.correct), 15);
    // x − (x/y)·y with the flawed quotient is 256.
    expect(Math.round(PENTIUM.numerator - Number(PENTIUM.flawed) * PENTIUM.denominator)).toBe(256);
    expect(firstDifference(PENTIUM.correct, PENTIUM.flawed)).toBe(5); // 1.3338… vs 1.3337…
    expect(firstDifference('1.5', '1.5')).toBe(-1);
    expect(firstDifference('1.5', '1.52')).toBe(3);
  });

  it('divides exactly with BigInt', () => {
    expect(reciprocalDigits(BigInt(7), 7)).toEqual({ mantissa: '1.428571', exponent: -1 });
    expect(reciprocalDigits(BigInt(1), 5)).toEqual({ mantissa: '1', exponent: 0 });
    const r = reciprocalDigits(BigInt(PENTIUM.pairLow), 16);
    expect(r.exponent).toBe(-12);
    expect(Number(`${r.mantissa}e${r.exponent}`)).toBeCloseTo(1 / 824633702441, 26);
  });
});

describe('Sieving for Twins', () => {
  it('leaves exactly the twin pairs above √N after sieving to √(N + 2)', () => {
    for (const N of [100, 1000, 30_000]) {
      const y = Math.floor(Math.sqrt(N + 2));
      expect(sieveCount(N, y), `N = ${N}`).toBe(twinPairsAbove(N, y));
    }
    const cells = twinSieveCells(100, primesUpTo(10));
    const alive = cells.filter((c) => !c.struckBy).map((c) => c.n);
    expect(alive).toEqual([11, 17, 29, 41, 59, 71]);
    expect(cells[2].reason).toBe('n'); // 3
    expect(cells[0].reason).toBe('n+2'); // 1 + 2 = 3
    expect(twinSieveCells(0, [2])).toEqual([]);
  });

  it('proves Legendre’s identity term by term, with alternating Brun–Bonferroni bounds', () => {
    for (const [N, y] of [[1000, 13], [100_000, 23], [37, 7]] as const) {
      const s = legendreSummary(N, y);
      const truth = sieveCount(N, y);
      expect(s.exactSum).toBe(truth);
      expect(s.mainSum).toBeCloseTo(mainTerm(N, y), 6);
      expect(s.terms).toBe(2 ** primesUpTo(y).length);
      s.truncations.forEach((v, k) => {
        if (k % 2 === 0) expect(v, `k = ${k}`).toBeGreaterThanOrEqual(truth);
        else expect(v, `k = ${k}`).toBeLessThanOrEqual(truth);
      });
      expect(s.truncations[s.truncations.length - 1]).toBe(truth);
      expect(Math.abs(truth - s.mainSum)).toBeLessThanOrEqual(s.errorSum + 1e-9);
    }
    expect(exactAd(100, [3])).toBe(67); // n ≡ 0 (33 of them) or 1 (34) mod 3 up to 100
    expect(exactAd(10, [])).toBe(10);
    expect(rho(2)).toBe(1);
    expect(rho(7)).toBe(2);
  });

  it('records the history of upper bounds and the Mertens overshoot', () => {
    expect(MERTENS_OVERSHOOT).toBeCloseTo(1.2609, 4);
    const factors = UPPER_BOUND_HISTORY.map((r) => r.factor).filter((f): f is number => f !== null);
    for (let i = 1; i < factors.length; i++) expect(factors[i]).toBeLessThan(factors[i - 1]);
    expect(UPPER_BOUND_HISTORY.find((r) => r.who === 'Bombieri and Davenport')?.factor).toBe(4);
  });
});
