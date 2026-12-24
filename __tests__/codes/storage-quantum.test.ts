import { describe, expect, it } from 'vitest';
import { copies, localCode, makeDrop, peel, raid, readsToRepair, rebuild, recoverable, reedSolomonStorage, robustSoliton, store, survivalCount } from '@/lib/codes/storage';
import { minimumMatching } from '@/lib/codes/matching';
import { alarms, decodeSurface, logicalFlip, surfaceCode, surfaceTrial } from '@/lib/codes/surface';
import { fidelity, majorityFailure, measureSyndrome, partialFlip, shorReading, threeQubitState, type Pauli } from '@/lib/codes/qubits';
import { bestGroup, completions, countWins, dorfmanCost, hatGuesses, peelSudoku, poolResults, poolsFor, runDorfman } from '@/lib/codes/puzzles';
import { makeRng } from '@/lib/codes/random';

describe('storage', () => {
  it('Reed–Solomon and RAID survive exactly as many losses as they have parity disks', () => {
    for (const [s, m] of [[reedSolomonStorage(10, 4), 4], [reedSolomonStorage(6, 3), 3], [raid(8, 5), 1], [raid(8, 6), 2]] as const) {
      const ok = survivalCount(s, m);
      expect(ok.survived, s.name).toBe(ok.total);
      expect(survivalCount(s, m + 1).survived, s.name).toBe(0);
    }
  });

  it('local codes survive any three losses and every four-loss pattern that any such layout could', () => {
    expect(survivalCount(localCode(6), 3)).toEqual({ survived: 120, total: 120 });
    // Huang and others (2012) give 86% for the 6 + 2 + 2 code.
    const four = survivalCount(localCode(6), 4);
    expect(four.total).toBe(210);
    expect(Math.round((100 * four.survived) / four.total)).toBe(86);
    const big = survivalCount(localCode(12), 3);
    expect(big.survived).toBe(big.total);
    expect(readsToRepair(localCode(12), 0)).toBe(6);
    expect(readsToRepair(reedSolomonStorage(12, 4), 0)).toBe(12);
    expect(readsToRepair(copies(4, 3), 0)).toBe(1);
  });

  it('rebuilds the bytes', () => {
    const s = localCode(12);
    const data = Array.from('Hello, disks', (c) => c.charCodeAt(0));
    const disks = store(s, data);
    expect(rebuild(s, disks, new Set([0, 5, 13]))).toEqual(data);
    expect(rebuild(s, disks, new Set([0, 1, 2, 3, 4]))).toBeNull();
    expect(recoverable(copies(4, 3), new Set([0, 4, 8]))).toBe(false);
  });

  it('fountain: the degree law is a distribution, and peeling finishes with a little extra', () => {
    for (const k of [2, 10, 50, 500]) expect(robustSoliton(k).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    const rng = makeRng(20);
    const k = 200;
    const law = robustSoliton(k, 0.05, 0.5);
    let done = 0;
    for (let t = 0; t < 20; t++) if (peel(k, Array.from({ length: 280 }, () => makeDrop(k, law, rng))).length === k) done++;
    expect(done).toBeGreaterThan(15);
    expect(peel(3, [{ blocks: [0, 1] }, { blocks: [1, 2] }])).toEqual([]);
    expect(peel(3, [{ blocks: [0, 1] }, { blocks: [1, 2] }, { blocks: [2] }])).toEqual([2, 1, 0]);
  });
});

describe('matching', () => {
  const brute = (n: number, w: (i: number, j: number) => number, used = 0): number => {
    let i = 0;
    while (i < n && (used >> i) & 1) i++;
    if (i === n) return 0;
    let best = Infinity;
    for (let j = i + 1; j < n; j++) if (!((used >> j) & 1)) best = Math.min(best, w(i, j) + brute(n, w, used | (1 << i) | (1 << j)));
    return best;
  };
  it('agrees with brute force on random graphs', () => {
    const rng = makeRng(21);
    for (let t = 0; t < 600; t++) {
      const n = 2 * (1 + Math.floor(rng() * 5));
      const top = [2, 5, 30][t % 3];
      const m = Array.from({ length: n * n }, () => Math.floor(rng() * top));
      const w = (i: number, j: number) => m[Math.min(i, j) * n + Math.max(i, j)];
      const mate = minimumMatching(n, w);
      mate.forEach((j, i) => expect(mate[j]).toBe(i));
      expect(mate.reduce((s, j, i) => s + (i < j ? w(i, j) : 0), 0)).toBe(brute(n, w));
    }
  });
});

describe('surface code', () => {
  it('has (d² − 1)/2 checks of each kind, which commute', () => {
    for (const d of [3, 5, 7, 9]) {
      const c = surfaceCode(d);
      expect(c.checks).toHaveLength((d * d - 1) / 2);
      expect(c.others).toHaveLength((d * d - 1) / 2);
      for (const a of c.checks) for (const b of c.others) expect(a.qubits.filter((q) => b.qubits.includes(q)).length % 2).toBe(0);
      expect(c.watching.every((w) => w.length === 1 || w.length === 2)).toBe(true);
    }
  });

  it('always clears the alarms, and repairs every pattern of up to (d − 1)/2 flips', () => {
    const check = (d: number, flips: Set<number>) => {
      const c = surfaceCode(d);
      const { correction } = decodeSurface(c, alarms(c, flips));
      const left = new Set([...flips, ...correction].filter((q) => flips.has(q) !== correction.has(q)));
      expect(alarms(c, left)).toEqual([]);
      return logicalFlip(c, flips, correction);
    };
    for (let a = 0; a < 9; a++) expect(check(3, new Set([a]))).toBe(false);
    for (let a = 0; a < 25; a++) for (let b = 0; b < a; b++) expect(check(5, new Set([a, b]))).toBe(false);
    // A full column is the logical flip itself: no alarms, and nobody can tell.
    expect(alarms(surfaceCode(5), new Set([2, 7, 12, 17, 22]))).toEqual([]);
    expect(check(5, new Set([2, 7, 12, 17, 22]))).toBe(true);
  });

  it('bigger is better below the threshold and worse above it', () => {
    const rng = makeRng(22);
    const rate = (d: number, p: number, n: number) => {
      let bad = 0;
      for (let t = 0; t < n; t++) if (!surfaceTrial(surfaceCode(d), p, rng)) bad++;
      return bad / n;
    };
    expect(rate(7, 0.05, 1500)).toBeLessThan(rate(3, 0.05, 1500) / 2);
    expect(rate(7, 0.16, 1500)).toBeGreaterThan(rate(3, 0.16, 1500));
  });
});

describe('small quantum codes', () => {
  it('repairs any flip of one qubit, whole or partial, without disturbing the amplitudes', () => {
    const start = threeQubitState(0.6, 0.8);
    for (let q = 0; q < 3; q++) for (const theta of [0, 0.3, Math.PI / 4, Math.PI / 2]) {
      const branches = measureSyndrome(partialFlip(start, q, theta));
      expect(branches.reduce((s, b) => s + b.chance, 0)).toBeCloseTo(1, 12);
      for (const b of branches) if (b.chance > 1e-12) expect(fidelity(b.repaired, start)).toBeCloseTo(1, 12);
      expect(branches[0].chance).toBeCloseTo(Math.cos(theta) ** 2, 12);
    }
  });

  it('fails when two are flipped, and beats a bare qubit only below one half', () => {
    const start = threeQubitState(0.6, 0.8);
    const two = partialFlip(partialFlip(start, 0, Math.PI / 2), 1, Math.PI / 2);
    const b = measureSyndrome(two).find((x) => x.chance > 0.5)!;
    expect(fidelity(b.repaired, start)).toBeLessThan(0.95);
    expect(majorityFailure(3, 0.1)).toBeCloseTo(0.028, 12);
    expect(majorityFailure(3, 0.5)).toBeCloseTo(0.5, 12);
  });

  it('Shor’s code repairs any one-qubit error', () => {
    for (let q = 0; q < 9; q++) for (const e of ['X', 'Y', 'Z'] as Pauli[]) {
      const errors = new Array<Pauli>(9).fill('I');
      errors[q] = e;
      expect(shorReading(errors).left).toBe('I');
    }
    const some = (o: Record<number, Pauli>) => shorReading(Array.from({ length: 9 }, (_, i) => o[i] ?? 'I')).left;
    // Two sign errors in one block cancel; in different blocks they fool it. Two flips in one block fool it too.
    expect(some({ 0: 'Z', 1: 'Z' })).toBe('I');
    expect(some({ 0: 'Z', 3: 'Z' })).toBe('X');
    expect(some({ 0: 'X', 1: 'X' })).toBe('Z');
    expect(some({ 0: 'X', 3: 'X', 6: 'X' })).toBe('I');
  });
});

describe('puzzles', () => {
  it('seven players win 112 of the 128 rows', () => {
    expect(countWins(3, hatGuesses)).toEqual({ wins: 6, total: 8 });
    expect(countWins(7, hatGuesses)).toEqual({ wins: 112, total: 128 });
  });

  it('pools spell out one positive sample', () => {
    for (let s = 1; s <= 15; s++) expect(poolResults(15, new Set([s])).reduce((v, b, j) => v + (b << j), 0)).toBe(s);
    expect(poolsFor(15)).toHaveLength(4);
  });

  it('Dorfman’s pooling costs what the formula says', () => {
    // His own table: at 1% the best group is 11, costing 20% of individual testing.
    expect(bestGroup(0.01)).toBe(11);
    expect(Math.round(100 * dorfmanCost(0.01, 11))).toBe(20);
    const rng = makeRng(23);
    expect(runDorfman(0.05, 5, 100_000, rng).tests / 100_000).toBeCloseTo(dorfmanCost(0.05, 5), 2);
    expect(bestGroup(0.5)).toBe(1);
  });

  it('there are 288 four-by-four sudokus', () => {
    expect(completions(new Array(16).fill(0))).toHaveLength(288);
    const full = completions(new Array(16).fill(0), 1)[0];
    expect(peelSudoku(full.map((v, i) => (i % 5 === 0 ? 0 : v))).grid).toEqual(full);
  });
});
