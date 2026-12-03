import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/complexity/cnf';
import {
  BruteForceSearch,
  MeetInTheMiddle,
  generateInstance,
  randomTargetInstance,
  reachableByDP,
  subsetSum,
  verify,
} from '@/lib/complexity/subset-sum';

describe('subset sum', () => {
  it('plants a reachable target and verifies certificates', () => {
    const rng = mulberry32(7);
    for (let t = 0; t < 50; t++) {
      const n = 1 + Math.floor(rng() * 20);
      const inst = generateInstance(n, rng);
      expect(inst.values).toHaveLength(n);
      expect(inst.values.every((v) => Number.isInteger(v) && v >= 1)).toBe(true);
      expect(verify(inst, inst.planted!)).toBe(true);
      expect(verify(inst, inst.values.map(() => false))).toBe(inst.target === 0);
    }
  });

  it('brute force finds a solution within 2ⁿ subsets, in Gray-code order', () => {
    const rng = mulberry32(11);
    for (let t = 0; t < 60; t++) {
      const n = 4 + Math.floor(rng() * 13);
      const inst = generateInstance(n, rng);
      const bf = new BruteForceSearch(inst);
      // chunked stepping gives the same answer as one run
      while (!bf.done) bf.step(37);
      expect(bf.found).not.toBeNull();
      expect(verify(inst, bf.found!)).toBe(true);
      expect(bf.examined).toBeGreaterThanOrEqual(1);
      expect(bf.examined).toBeLessThanOrEqual(2 ** n);
      // the live mask is the found subset and its sum is the target
      expect(subsetSum(inst.values, Array.from(bf.mask, (x) => x === 1))).toBe(inst.target);
    }
  });

  it('brute force visits every subset exactly once on a no-instance', () => {
    const n = 10;
    const inst = { values: Array.from({ length: n }, (_, i) => 2 ** i), target: -1, planted: null };
    const bf = new BruteForceSearch(inst);
    const seen = new Set<number>();
    while (!bf.done) {
      bf.step(1);
      seen.add(subsetSum(inst.values, Array.from(bf.mask, (x) => x === 1)));
    }
    expect(bf.found).toBeNull();
    expect(bf.examined).toBe(2 ** n);
    expect(seen.size).toBe(2 ** n);
  });

  it('meet in the middle agrees with brute force and dynamic programming, yes- and no-instances', () => {
    const rng = mulberry32(2024);
    let yes = 0;
    let no = 0;
    for (let t = 0; t < 300; t++) {
      const n = 1 + Math.floor(rng() * 16);
      const maxValue = rng() < 0.5 ? 40 : 2000;
      const inst = rng() < 0.5 ? generateInstance(n, rng, maxValue) : randomTargetInstance(n, rng, maxValue);
      const bf = new BruteForceSearch(inst).run();
      const mitm = new MeetInTheMiddle(inst).run();
      const dp = reachableByDP(inst.values, inst.target);
      expect(bf.found !== null).toBe(dp);
      expect(mitm.found !== null).toBe(dp);
      if (mitm.found) expect(verify(inst, mitm.found)).toBe(true);
      expect(mitm.listed).toBe(2 ** Math.floor(n / 2) + 2 ** Math.ceil(n / 2));
      expect(mitm.comparisons).toBeLessThanOrEqual(mitm.listed);
      if (dp) yes++;
      else no++;
    }
    expect(yes).toBeGreaterThan(30);
    expect(no).toBeGreaterThan(30);
  });

  it('meet in the middle does about 2·2^(n/2) work where brute force does up to 2ⁿ', () => {
    const inst = generateInstance(24, mulberry32(5));
    const mitm = new MeetInTheMiddle(inst).run();
    expect(verify(inst, mitm.found!)).toBe(true);
    expect(mitm.work).toBeLessThanOrEqual(4 * 2 ** 12);
  });
});
