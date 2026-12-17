import { describe, expect, it } from 'vitest';
import { advanceVerify, covered, runStart, sieveSurvivors, sievedShare, startVerify } from '@/lib/collatz/verify';
import { SURVIVORS_OEIS } from '@/lib/collatz/data/log2of3';
import { VERIFICATION_MILESTONES } from '@/lib/collatz/data/verification';
import { shortcutStep } from '@/lib/collatz/core';

/** Direct check: does T^j(n) < n for some j ≤ k? */
function dropsWithin(n: number, k: number): boolean {
  let x = BigInt(n);
  const start = x;
  for (let j = 0; j < k; j++) {
    x = shortcutStep(x);
    if (x < start) return true;
  }
  return false;
}

describe('the 2ᵏ sieve', () => {
  it('counts the surviving residues of OEIS A076227 with the coefficient test', () => {
    for (let k = 0; k <= 22; k++) expect(sieveSurvivors(k, true).length).toBe(SURVIVORS_OEIS[k]);
  });

  it('is exact: a sieved class really drops within k steps for every n ≥ 2ᵏ, checked directly', () => {
    for (const k of [3, 6, 8, 10]) {
      const keep = new Set(sieveSurvivors(k));
      const M = 2 ** k;
      for (let n = M; n < M * 9; n++) {
        if (!keep.has(n % M)) expect(dropsWithin(n, k)).toBe(true);
      }
      // And every class it keeps has a member that does not drop within k steps.
      for (const r of keep) {
        let found = false;
        for (let m = 1; m <= 64 && !found; m++) found = !dropsWithin(r + m * M, k);
        expect(found).toBe(true);
      }
    }
  });

  it('keeps exactly the classes of the coefficient count, and the share falls', () => {
    let last = 1;
    for (let k = 1; k <= 20; k++) {
      const exact = sieveSurvivors(k).length;
      expect(exact).toBe(SURVIVORS_OEIS[k]);
      const share = sievedShare(k, exact);
      expect(share).toBeLessThanOrEqual(last + 1e-12);
      last = share;
    }
    expect(sievedShare(20, sieveSurvivors(20).length)).toBeLessThan(0.03);
    expect(sievedShare(10, 64, true)).toBeCloseTo((64 / 1024) * (2 / 3), 12);
  });

  it('rejects out-of-range k', () => {
    expect(() => sieveSurvivors(25)).toThrow();
    expect(sieveSurvivors(0).length).toBe(1);
  });
});

describe('the verifier', () => {
  it('runs single starts to 1 or until they drop', () => {
    expect(runStart(27, true).steps).toBe(70); // 111 steps of 3n + 1 = 41 odd + 70 T-steps
    expect(runStart(27, true).peak).toBe(4616); // 9232 / 2: T skips the even peak
    expect(runStart(1, true).steps).toBe(0);
    expect(runStart(1, false).steps).toBe(0);
    expect(runStart(2, false).steps).toBe(1);
    expect(runStart(27, false).steps).toBe(59);
    // A start beyond 2⁵³/3 finishes in BigInt.
    const r = runStart(2 ** 52 + 1, false);
    expect(r.steps).toBeGreaterThan(0);
  });

  it('covers the same starts in all three modes, iterating far fewer with the sieve', () => {
    const k = 10;
    const target = 2 ** 16;
    const runs = (['full', 'drop', 'sieve'] as const).map((mode) => {
      const s = startVerify(mode, 2 ** k, k);
      while (covered(s) < target) advanceVerify(s, 700);
      return s;
    });
    const [full, drop, sieve] = runs;
    expect(covered(full)).toBeGreaterThanOrEqual(target);
    expect(drop.checked).toBe(drop.frontier - drop.start);
    expect(sieve.checked).toBeLessThan(drop.checked / 15);
    expect(drop.steps).toBeLessThan(full.steps / 5);
    // Sieve mode starts at a block boundary and accounts for whole blocks.
    expect(sieve.start % 2 ** k).toBe(0);
  });

  it('records the longest run and the peak', () => {
    const s = startVerify('full', 1);
    advanceVerify(s, 100);
    expect(s.longest.n).toBe(97); // 97 has the most steps below 100 (118 steps of 3n + 1)
    expect(s.peak).toBe(BigInt(4616)); // 27, 31, 41, … reach 9232, which T visits as 4616
  });

  it('starts sieve runs at a block boundary at least 2ᵏ', () => {
    expect(startVerify('sieve', 1, 12).start).toBe(4096);
    expect(startVerify('sieve', 10_000, 12).start).toBe(8192);
    expect(startVerify('drop', 0).start).toBe(1);
  });
});

describe('published verification milestones', () => {
  it('are in date order and end at 2⁷¹, the largest', () => {
    for (let i = 1; i < VERIFICATION_MILESTONES.length; i++) {
      expect(VERIFICATION_MILESTONES[i].year).toBeGreaterThan(VERIFICATION_MILESTONES[i - 1].year);
    }
    expect(Math.max(...VERIFICATION_MILESTONES.map((m) => m.log2))).toBe(71);
    expect(VERIFICATION_MILESTONES[VERIFICATION_MILESTONES.length - 1].log2).toBe(71);
  });
});
