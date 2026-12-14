import { describe, expect, it } from 'vitest';
import { shortcutStep } from '@/lib/collatz/core';
import {
  advanceBijectionCheck,
  bijectionRunning,
  binomial,
  coefficientStoppingTime,
  guaranteedDropShare,
  oddCounts,
  parityCode,
  parityVector,
  residueForParity,
  runBijectionCheck,
  startBijectionCheck,
  survivorCounts,
  tStoppingTime,
  tStoppingTimesUpTo,
} from '@/lib/collatz/parity';

// OEIS A076227, surviving Collatz residues mod 2ⁿ, n = 0..45 (CC BY-SA 4.0, b-file retrieved 2026-12-13).
const A076227 = [
  1, 1, 1, 2, 3, 4, 8, 13, 19, 38, 64, 128, 226, 367, 734, 1295, 2114, 4228, 7495, 14990, 27328, 46611, 93222, 168807, 286581, 573162, 1037374, 1762293,
  3524586, 6385637, 12771274, 23642078, 41347483, 82694966, 151917636, 263841377, 527682754, 967378591, 1934757182, 3611535862, 6402835000, 12805670000,
  23711865322, 41700700058, 83401400116, 153993322696,
];

describe('parity vectors', () => {
  it('reads the parities of the T-orbit', () => {
    // 27 → 41 → 62 → 31 → 47 → 71 → 107 → 161 → 242 → 121
    expect(parityVector(BigInt(27), 10)).toEqual([1, 1, 0, 1, 1, 1, 1, 1, 0, 1]);
    expect(parityCode(27, 10)).toBe(parityVector(BigInt(27), 10).reduce((a, b, j) => a + b * 2 ** j, 0));
    expect(oddCounts([1, 0, 1])).toEqual([0, 1, 1, 2]);
  });

  it('depends only on n mod 2ᵏ, even for huge n', () => {
    const k = 30;
    const big = BigInt(2) ** BigInt(200) + BigInt(12345);
    const r = big % BigInt(2) ** BigInt(k);
    expect(parityVector(big, k)).toEqual(parityVector(r, k));
    expect(parityVector(r + (BigInt(7) << BigInt(k)), k)).toEqual(parityVector(r, k));
  });

  it('is a bijection from residues mod 2ᵏ to vectors, for every k up to 16 (Terras 1976, Everett 1977)', () => {
    for (let k = 1; k <= 16; k++) {
      const c = runBijectionCheck(k);
      expect(c.distinct).toBe(2 ** k);
      expect(c.collisions).toBe(0);
      c.byOdd.forEach((count, m) => expect(count).toBe(binomial(k, m)));
    }
  });

  it('builds the residue for any pattern, and the residue has that pattern', () => {
    for (let code = 0; code < 2 ** 10; code++) {
      const bits = Array.from({ length: 10 }, (_, j) => (code >> j) & 1);
      const r = residueForParity(bits);
      expect(r >= BigInt(0) && r < BigInt(1024)).toBe(true);
      expect(parityVector(r, 10)).toEqual(bits);
    }
    const long = Array.from({ length: 64 }, (_, j) => (j % 3 === 0 ? 1 : 0));
    expect(parityVector(residueForParity(long), 64)).toEqual(long);
    // All odd for k steps: the residue 2ᵏ − 1.
    expect(residueForParity(new Array(12).fill(1))).toBe(BigInt(4095));
    expect(residueForParity([])).toBe(BigInt(0));
  });

  it('gives the same check in chunks', () => {
    let c = startBijectionCheck(12);
    while (bijectionRunning(c)) c = advanceBijectionCheck(c, 333);
    expect(c.distinct).toBe(4096);
    expect(c.guaranteed).toBe(4096 - A076227[12]);
    expect(startBijectionCheck(99).k).toBe(20);
    expect(startBijectionCheck(0).k).toBe(1);
  });
});

describe('coefficient stopping times and Terras’s density theorem', () => {
  it('counts the surviving vectors as OEIS A076227 does, k = 0..45', () => {
    expect(survivorCounts(45).map(Number)).toEqual(A076227);
    for (let k = 1; k <= 18; k++) expect(runBijectionCheck(k).guaranteed).toBe(2 ** k - A076227[k]);
  });

  it('has the share of guaranteed drops tending to 1', () => {
    const share = guaranteedDropShare(1000);
    for (let k = 0; k <= 45; k++) expect(share[k]).toBeCloseTo(1 - A076227[k] / 2 ** k, 12);
    for (let k = 1; k < share.length; k++) expect(share[k]).toBeGreaterThanOrEqual(share[k - 1] - 1e-15);
    expect(share[100]).toBeGreaterThan(0.9997);
    expect(share[1000]).toBeGreaterThan(1 - 1e-12);
  });

  it('agrees with real stopping times for every n below 20,000', () => {
    expect(coefficientStoppingTime([0])).toBe(1);
    expect(coefficientStoppingTime([1, 0, 0])).toBe(2);
    expect(coefficientStoppingTime([1, 1, 0, 0])).toBe(4);
    expect(coefficientStoppingTime([1, 1, 1])).toBeNull();
    expect(tStoppingTime(BigInt(27))).toBe(59);
    expect(tStoppingTime(BigInt(1))).toBeNull();
    // Terras's conjecture, checked here for 2 ≤ n < 20000: stopping time = coefficient stopping time.
    for (let n = 2; n < 20_000; n++) {
      const s = tStoppingTime(BigInt(n))!;
      expect(coefficientStoppingTime(parityVector(BigInt(n), s))).toBe(s);
    }
    const fast = tStoppingTimesUpTo(5000);
    for (let n = 2; n <= 5000; n++) expect(fast[n]).toBe(tStoppingTime(BigInt(n)));
    let x = BigInt(27);
    for (let i = 0; i < 59; i++) x = shortcutStep(x);
    expect(x < BigInt(27)).toBe(true);
  });
});
