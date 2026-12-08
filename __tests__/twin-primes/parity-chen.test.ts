import { describe, expect, it } from 'vitest';
import { MAX_OMEGA_N, createOmegaTable, liouville, omegaProgress, omegaTable, stepOmegaTable } from '@/lib/twin-primes/omega';
import { leastPrimeFactors, linearSieveFunctions, roughPairGrid, sampleAt, siftedCounts, splitByParity, squarefreeUpTo } from '@/lib/twin-primes/parity';
import { chenCounts, chenKind, omegaDistribution, omegaOfShiftedPrimes } from '@/lib/twin-primes/chen';
import { primeTable } from '@/lib/twin-primes/sieve';
import { factorNumber } from '@/lib/abc/factor';

const EG = Math.exp(0.5772156649015329);

describe('Ω and Liouville', () => {
  it('matches factorisation for every n up to 20,000', () => {
    const om = omegaTable(20_000);
    for (let n = 2; n <= 20_000; n++) {
      const total = factorNumber(n).reduce((a, [, e]) => a + e, 0);
      expect(om[n], `n = ${n}`).toBe(total);
    }
    expect(liouville(om, 12)).toBe(-1);
    expect(liouville(om, 10)).toBe(1);
  });

  it('builds the same table in slices, with progress reaching 1', () => {
    const t = createOmegaTable(300_000);
    let slices = 0;
    while (stepOmegaTable(t, 0)) slices++;
    expect(slices).toBeGreaterThan(100);
    expect(omegaProgress(t)).toBe(1);
    expect(Array.from(t.omega)).toEqual(Array.from(omegaTable(300_000)));
  });

  it('keeps Σλ(n) small: the summatory Liouville function L(10^6) = −530', () => {
    // Published value of L(10^6) (OEIS A090410).
    const om = omegaTable(1_000_000);
    let L = 0;
    for (let n = 1; n <= 1_000_000; n++) L += om[n] % 2 === 0 ? 1 : -1;
    expect(L).toBe(-530);
  });

  it('clamps the size to stay finite at the extremes', () => {
    expect(omegaTable(-5).length).toBe(3);
    expect(createOmegaTable(1e12).N).toBe(MAX_OMEGA_N);
  });
});

describe('Selberg’s parity example', () => {
  it('lists squarefree numbers', () => {
    expect(squarefreeUpTo(12)).toEqual([1, 2, 3, 5, 6, 7, 10, 11]);
  });

  it('gives every d almost exactly half of each parity, but all primes to λ = −1', () => {
    const x = 1_000_000;
    const om = omegaTable(x);
    for (const r of splitByParity(om, x, squarefreeUpTo(30))) {
      const total = r.even + r.odd;
      expect(total).toBe(Math.floor(x / r.d));
      expect(Math.abs(r.even - r.odd) / total, `d = ${r.d}`).toBeLessThan(0.01);
    }
    const one = splitByParity(om, x, [1])[0];
    expect(one.primes).toBe(78_498);
    expect(one.even - one.odd).toBe(-530);
  });

  it('sifts by the primes below √x: only primes and 1 survive, split completely by parity', () => {
    const x = 100_000;
    const lpf = leastPrimeFactors(x);
    const om = omegaTable(x);
    const [pt] = siftedCounts(lpf, om, x, [2]);
    // z = √x = 316.2…: survivors are 1 and the primes above 316.
    expect(pt.odd).toBe(9592 - 65);
    expect(pt.even).toBe(1);
    const all = siftedCounts(lpf, om, x, [1, 1.5, 2, 3, 4, 6, 100]);
    for (let i = 1; i < all.length; i++) expect(all[i].all).toBeGreaterThanOrEqual(all[i - 1].all);
    expect(all[0].all).toBe(1 + 0); // z = x: only n = 1 has no prime factor below x (x itself is composite)
  });

  it('computes least prime factors', () => {
    const lpf = leastPrimeFactors(100);
    expect([lpf[2], lpf[9], lpf[91], lpf[97], lpf[100]]).toEqual([2, 3, 7, 97, 2]);
  });
});

describe('the linear sieve functions', () => {
  const fns = linearSieveFunctions(8, 0.0005);
  it('has the closed forms on the first intervals', () => {
    expect(sampleAt(fns, 'F', 2)).toBeCloseTo(EG, 10);
    expect(sampleAt(fns, 'F', 3)).toBeCloseTo((2 * EG) / 3, 10);
    expect(sampleAt(fns, 'f', 2)).toBe(0);
    // f(s) = 2e^γ log(s − 1)/s on [2, 4]; F(s) = (2e^γ/s)(1 + ∫₂^{s−1} log(t − 1)/t dt) on [3, 5].
    expect(sampleAt(fns, 'f', 3)).toBeCloseTo((2 * EG * Math.log(2)) / 3, 5);
    expect(sampleAt(fns, 'f', 4)).toBeCloseTo((2 * EG * Math.log(3)) / 4, 5);
    // Buchstab: ω(s) = 1/s on [1, 2], (1 + log(s − 1))/s on [2, 3].
    expect(sampleAt(fns, 'truth', 1.5)).toBeCloseTo(EG / 1.5, 10);
    expect(sampleAt(fns, 'truth', 2.5)).toBeCloseTo((EG * (1 + Math.log(1.5))) / 2.5, 5);
  });

  it('keeps f ≤ e^γ ω ≤ F, and both bounds tend to 1', () => {
    for (let i = 0; i < fns.s.length; i += 50) {
      expect(fns.f[i]).toBeLessThanOrEqual(fns.truth[i] + 1e-9);
      expect(fns.truth[i]).toBeLessThanOrEqual(fns.F[i] + 1e-9);
    }
    expect(Math.abs(sampleAt(fns, 'F', 8) - 1)).toBeLessThan(0.001);
    expect(Math.abs(sampleAt(fns, 'f', 8) - 1)).toBeLessThan(0.001);
    // e^γ ω(s) → 1 too (ω(∞) = e^{−γ}).
    expect(Math.abs(sampleAt(fns, 'truth', 8) - 1)).toBeLessThan(0.001);
    expect(Number.isFinite(sampleAt(fns, 'F', -3))).toBe(true);
    expect(Number.isFinite(sampleAt(fns, 'F', 100))).toBe(true);
  });

  it('puts the λ halves at the two extremes at s = 2', () => {
    const x = 1_000_000;
    const lpf = leastPrimeFactors(x);
    const om = omegaTable(x);
    const [pt] = siftedCounts(lpf, om, x, [2]);
    const half = pt.expected / 2;
    // The λ = −1 half (the primes) is near F(2) = e^γ, the λ = +1 half at f(2) = 0.
    expect(pt.odd / half).toBeGreaterThan(0.9 * EG);
    expect(pt.odd / half).toBeLessThan(1.1 * EG);
    expect(pt.even / half).toBeLessThan(1e-4);
  });
});

describe('rough pairs', () => {
  it('counts pairs with both members free of small primes', () => {
    const x = 200_000;
    const lpf = leastPrimeFactors(x + 2);
    const om = omegaTable(x + 2);
    const grid = roughPairGrid(lpf, om, x, Math.sqrt(x + 2) + 1);
    // Both free of primes ≤ √(x+2): both prime (or the pair is 1-adjacent) — so all in the (1,1) cell.
    expect(grid.counts[1][1]).toBe(grid.total);
    const z = 20;
    const g = roughPairGrid(lpf, om, x, z);
    let sum = 0;
    for (const row of g.counts) for (const c of row) sum += c;
    expect(sum).toBe(g.total);
    // Twin pairs with p ≥ 20 are exactly the (1, 1) cell.
    const table = primeTable(x + 2);
    let twins = 0;
    for (let p = 20; p <= x; p++) if (table[p] && table[p + 2]) twins++;
    expect(g.counts[1][1]).toBe(twins);
    expect(Math.abs(g.lambdaSum)).toBeLessThanOrEqual(g.total);
    // Parity totals use the true Ω, even at light sifting where many members have 5+ factors.
    const light = roughPairGrid(lpf, om, x, 3);
    let even = 0;
    for (let n = 2; n <= x; n++) if (lpf[n] >= 3 && lpf[n + 2] >= 3 && (om[n] + om[n + 2]) % 2 === 0) even++;
    expect(light.even).toBe(even);
    expect(light.even + light.odd).toBe(light.total);
    expect(light.even - light.odd).toBe(light.lambdaSum);
  });
});

describe('Chen primes', () => {
  it('matches the first 60 Chen primes in OEIS A109611', () => {
    const published = [
      2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 47, 53, 59, 67, 71, 83, 89, 101, 107, 109, 113, 127, 131, 137, 139, 149, 157, 167, 179, 181,
      191, 197, 199, 211, 227, 233, 239, 251, 257, 263, 269, 281, 293, 307, 311, 317, 337, 347, 353, 359, 379, 389, 401, 409,
    ];
    const om = omegaTable(420);
    const found: number[] = [];
    for (let p = 2; p <= 409; p++) if (om[p] === 1 && chenKind(om[p + 2]) !== 'other') found.push(p);
    expect(found).toEqual(published);
    // Non-Chen primes start 43, 61, 73, 79, 97 (OEIS A102540).
    const non: number[] = [];
    for (let p = 2; p <= 100; p++) if (om[p] === 1 && chenKind(om[p + 2]) === 'other') non.push(p);
    expect(non).toEqual([43, 61, 73, 79, 97]);
  });

  it('counts twins and Chen primes at checkpoints, twins matching the published counts', () => {
    const om = omegaTable(10_000_002);
    const snaps = chenCounts(om, [1000, 1e5, 1e6, 1e7]);
    expect(snaps.map((s) => s.twins)).toEqual([35, 1224, 8169, 58980]);
    expect(snaps.map((s) => s.primes)).toEqual([168, 9592, 78498, 664579]);
    for (const s of snaps) expect(s.chen).toBeGreaterThan(s.twins);
    // Chen primes outnumber twins by a growing factor.
    expect(snaps[3].chen / snaps[3].twins).toBeGreaterThan(snaps[1].chen / snaps[1].twins);
    const shifted = omegaOfShiftedPrimes(om, 1e6);
    expect(shifted.reduce((a, b) => a + b, 0)).toBe(78498);
    expect(shifted[1]).toBe(8169);
    expect(shifted[1] + shifted[2]).toBe(snaps[2].chen);
    const all = omegaDistribution(om, 1e6);
    expect(all[1]).toBe(78498);
    expect(all.reduce((a, b) => a + b, 0)).toBe(1e6 - 1);
  }, 60_000);
});
