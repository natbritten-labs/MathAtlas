import { describe, expect, it } from 'vitest';
import { firstAuxiliary, germainTable, planPrimes, powerResidues, testAuxiliary } from '@/lib/fermat/germain';
import { SCHUR_NUMBERS, barrenPrimes, countSolutions, monochromeSums, powerTable, schurColouring, weilThreshold } from '@/lib/fermat/congruence';
import { primesUpTo } from '@/lib/langlands/arith';

describe('Sophie Germain', () => {
  it('p = 3, q = 13 works as in Laubenbacher and Pengelley’s example', () => {
    const t = testAuxiliary(3, 2)!;
    expect(t.powers).toEqual([1, 5, 8, 12]);
    expect(t.works).toBe(true);
    expect(powerResidues(3, 13)).toEqual(t.powers);
  });

  it('the fast residue set agrees with brute force', () => {
    for (const p of [3, 5, 7, 11]) for (let k = 1; k < 12; k++) {
      const t = testAuxiliary(p, k);
      if (t) expect(t.powers).toEqual(powerResidues(p, t.q));
    }
  });

  it('every odd prime below 200 has an auxiliary prime, and 2p + 1 always works when prime', () => {
    for (const { p, aux } of germainTable(200)) {
      expect(aux, `p = ${p}`).not.toBeNull();
      if (primesUpTo(2 * p + 1).includes(2 * p + 1)) expect(aux!.k).toBe(1);
    }
    expect(firstAuxiliary(7)!.q).toBe(29);
  });

  it('for p = 3 only 7 and 13 satisfy the first condition', () => {
    expect(planPrimes(3, 5000).filter((x) => x.works).map((x) => x.q)).toEqual([7, 13]);
  });
});

describe('congruences', () => {
  it('counts agree with brute force and obey Weil’s bound', () => {
    for (const n of [2, 3, 4, 5]) for (const p of [5, 7, 11, 13, 29]) {
      const c = countSolutions(n, p);
      const t = powerTable(n, p);
      let brute = 0;
      let inner = 0;
      for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) for (let z = 0; z < p; z++) if ((t[x] + t[y] - t[z]) % p === 0) { brute++; if (x && y && z) inner++; }
      expect(c.points).toBe((brute - 1) / (p - 1));
      expect(c.nontrivial).toBe(inner / (p - 1));
      if (c.smooth) expect(Math.abs(c.points - p - 1)).toBeLessThanOrEqual(c.slack + 1e-9);
    }
  });

  it('barren primes stop: 7 and 13 for cubes; none beyond the threshold', () => {
    expect(barrenPrimes(3, 400)).toEqual([2, 7, 13]);
    for (const n of [3, 4, 5]) {
      const list = barrenPrimes(n, Math.min(1200, weilThreshold(n) + 200));
      expect(Math.max(...list)).toBeLessThan(weilThreshold(n));
    }
  });

  it('Schur’s colouring produces genuine solutions, and never at a barren prime', () => {
    for (const n of [3, 4, 5, 6]) for (const p of primesUpTo(200).filter((q) => q > 3)) {
      const s = schurColouring(n, p);
      if (!s.solution) continue;
      const t = powerTable(n, p);
      const { x, y, z } = s.solution;
      expect((t[x] + t[y] - t[z]) % p).toBe(0);
      expect(x * y * z).not.toBe(0);
      expect(countSolutions(n, p).nontrivial).toBeGreaterThan(0);
    }
  });

  it('S(3) = 13: a sum-free 3-colouring of 1…13 exists and none of 1…14 does', () => {
    const extend = (list: number[], length: number): boolean => {
      if (list.length === length) return true;
      return [0, 1, 2].some((c) => { const next = [...list, c]; return monochromeSums(next).length === 0 && extend(next, length); });
    };
    expect(extend([], SCHUR_NUMBERS[2])).toBe(true);
    expect(extend([], SCHUR_NUMBERS[2] + 1)).toBe(false);
  });
});
