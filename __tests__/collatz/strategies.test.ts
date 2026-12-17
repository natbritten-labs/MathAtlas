import { describe, expect, it } from 'vitest';
import { classReport, settledCounts, unsettledResidues } from '@/lib/collatz/strategies';
import { survivorCounts } from '@/lib/collatz/parity';

describe('induction on residue classes mod 2ᵏ', () => {
  it('counts the unsettled classes as OEIS A076227 does (via survivorCounts), k = 1..45', () => {
    const expected = survivorCounts(45).slice(1);
    expect(settledCounts(45).map((r) => r.unsettled)).toEqual(expected);
  });

  it('the DP agrees with enumerating every residue, k ≤ 16', () => {
    const counts = settledCounts(16);
    for (let k = 1; k <= 16; k++) expect(BigInt(unsettledResidues(k, 0).count)).toBe(counts[k - 1].unsettled);
  });

  it('the share falls but never reaches 0 up to k = 60, and 2ᵏ − 1 is never settled', () => {
    const rows = settledCounts(60);
    expect(rows[59].unsettled > BigInt(0)).toBe(true);
    expect(rows[59].share).toBeGreaterThan(0.001);
    expect(rows[59].share).toBeLessThan(0.003);
    for (let k = 1; k <= 26; k++) {
      const r = classReport(2 ** k - 1, k);
      expect(r.settledAt).toBeNull();
      expect(r.parities).toBe('1'.repeat(k));
    }
  });
});
