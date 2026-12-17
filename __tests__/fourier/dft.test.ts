import { describe, expect, it } from 'vitest';
import {
  bitReverse,
  butterflyStages,
  createRace,
  dftAngle,
  dftMatrix,
  dftNaive,
  maxComplexDifference,
  operationCounts,
  rowTerms,
  unitarityDefect,
} from '@/lib/fourier/dft';
import { fft } from '@/lib/fourier/fft';
import { seededRandom } from '@/lib/fourier/random';
import type { Complex } from '@/lib/fourier/types';

const randomSignal = (n: number, seed: number): Complex[] => {
  const r = seededRandom(seed);
  return Array.from({ length: n }, () => ({ re: r() - 0.5, im: r() - 0.5 }));
};

describe('the DFT matrix', () => {
  it('has entries e^(−2πi·kn/N): first row and column all 1, W[1][1] = e^(−2πi/N)', () => {
    const w = dftMatrix(8);
    for (let j = 0; j < 8; j++) {
      expect(w[0][j].re).toBeCloseTo(1, 14);
      expect(w[j][0].re).toBeCloseTo(1, 14);
    }
    expect(w[1][1].re).toBeCloseTo(Math.cos(Math.PI / 4), 14);
    expect(w[1][1].im).toBeCloseTo(-Math.sin(Math.PI / 4), 14);
    // N = 4: the matrix is [[1,1,1,1],[1,−i,−1,i],[1,−1,1,−1],[1,i,−1,−i]].
    const w4 = dftMatrix(4);
    expect(w4[1][1].im).toBeCloseTo(-1, 14);
    expect(w4[1][3].im).toBeCloseTo(1, 14);
    expect(w4[2][1].re).toBeCloseTo(-1, 14);
  });

  it('reduces angles exactly and keeps them in (−π, π]', () => {
    expect(dftAngle(8, 3, 5)).toBeCloseTo((-2 * Math.PI * 7) / 8 + 2 * Math.PI, 14);
    for (let k = 0; k < 16; k++) for (let j = 0; j < 16; j++) {
      const a = dftAngle(16, k, j);
      expect(a).toBeGreaterThan(-Math.PI - 1e-12);
      expect(a).toBeLessThanOrEqual(Math.PI + 1e-12);
    }
  });

  it('is N times a unitary matrix: W·W* = N·I', () => {
    for (const n of [1, 2, 5, 8, 16]) expect(unitarityDefect(n)).toBeLessThan(1e-11);
  });

  it('row k summed against x gives X[k]', () => {
    const x = randomSignal(12, 3);
    const X = dftNaive(x.map((z) => z.re), x.map((z) => z.im));
    for (let k = 0; k < 12; k++) {
      const terms = rowTerms(x, k);
      const s = terms.reduce((a, b) => ({ re: a.re + b.re, im: a.im + b.im }), { re: 0, im: 0 });
      expect(s.re).toBeCloseTo(X.re[k], 12);
      expect(s.im).toBeCloseTo(X.im[k], 12);
    }
  });
});

describe('the naive DFT', () => {
  it('matches the FFT', () => {
    const x = randomSignal(64, 5);
    const a = dftNaive(x.map((z) => z.re), x.map((z) => z.im));
    const b = fft(x.map((z) => z.re), x.map((z) => z.im));
    for (let k = 0; k < 64; k++) {
      expect(a.re[k]).toBeCloseTo(b.re[k], 10);
      expect(a.im[k]).toBeCloseTo(b.im[k], 10);
    }
  });

  it('sends a cosine at frequency m to two spikes of height N/2', () => {
    const n = 16;
    const m = 3;
    const X = dftNaive(Array.from({ length: n }, (_, j) => Math.cos((2 * Math.PI * m * j) / n)));
    for (let k = 0; k < n; k++) {
      const mag = Math.hypot(X.re[k], X.im[k]);
      expect(mag).toBeCloseTo(k === m || k === n - m ? n / 2 : 0, 10);
    }
  });

  it('sends an impulse to a flat spectrum', () => {
    const X = dftNaive([1, 0, 0, 0, 0, 0, 0]);
    for (let k = 0; k < 7; k++) {
      expect(X.re[k]).toBeCloseTo(1, 14);
      expect(X.im[k]).toBeCloseTo(0, 14);
    }
  });
});

describe('the butterfly stages', () => {
  it('reverses bits', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((i) => bitReverse(i, 3))).toEqual([0, 4, 2, 6, 1, 5, 3, 7]);
  });

  it('end at the DFT for N = 1, 2, 8, 16', () => {
    for (const n of [1, 2, 8, 16]) {
      const x = randomSignal(n, n);
      const stages = butterflyStages(x);
      expect(stages.length).toBe(Math.log2(n) + 1);
      const X = dftNaive(x.map((z) => z.re), x.map((z) => z.im));
      const exact = Array.from(X.re, (re, k) => ({ re, im: X.im[k] }));
      expect(maxComplexDifference(stages[stages.length - 1].values, exact)).toBeLessThan(1e-12);
    }
  });

  it('do N/2 butterflies per stage and count only non-trivial twiddles', () => {
    const stages = butterflyStages(randomSignal(16, 2));
    for (const s of stages.slice(1)) expect(s.butterflies.length).toBe(8);
    // Stage sizes 2, 4, 8, 16: non-trivial twiddles 0, 4, 6, 7 → running totals 0, 4, 10, 17.
    expect(stages.map((s) => s.multiplications)).toEqual([0, 0, 4, 10, 17]);
    // After stage 1 each pair holds x[a] ± x[b] for bit-reversed partners.
    const x = randomSignal(8, 9);
    const st = butterflyStages(x);
    expect(st[1].values[0].re).toBeCloseTo(x[0].re + x[4].re, 14);
    expect(st[1].values[1].re).toBeCloseTo(x[0].re - x[4].re, 14);
  });

  it('rejects lengths that are not powers of two', () => {
    expect(() => butterflyStages(randomSignal(6, 1))).toThrow();
  });

  it('counts operations: N² against (N/2)·log₂N', () => {
    expect(operationCounts(1024)).toEqual({ naive: 1048576, butterflies: 5120, ratio: 204.8 });
    expect(operationCounts(1).butterflies).toBe(0);
  });
});

describe('the timing race', () => {
  it('runs in slices, finishes every size, and the two transforms agree', () => {
    let clock = 0;
    const now = () => (clock += 0.01);
    const race = createRace([16, 64, 256], now);
    let slices = 0;
    while (!race.done && slices < 10000) {
      race.step(5);
      slices++;
    }
    expect(race.done).toBe(true);
    expect(slices).toBeGreaterThan(1);
    expect(race.results.map((r) => r.n)).toEqual([16, 64, 256]);
    for (const r of race.results) {
      expect(r.agreement).toBeLessThan(1e-12);
      expect(Number.isFinite(r.naiveMs) && Number.isFinite(r.fftMs)).toBe(true);
    }
    expect(race.progress()).toEqual({ n: null, fraction: 1 });
  });

  it('averages repeated runs, so a coarse browser clock still times small transforms', () => {
    // A clock that ticks once per millisecond and only every 50 calls, like a rounded performance.now().
    let calls = 0;
    const now = () => Math.floor(calls++ / 50);
    const race = createRace([16, 32], now);
    let slices = 0;
    while (!race.done && slices < 10000) {
      race.step(5);
      slices++;
    }
    for (const r of race.results) {
      // One run would read as 0 or a whole tick; the average of many lies strictly between.
      expect(r.naiveMs).toBeGreaterThan(0);
      expect(r.naiveMs).toBeLessThan(0.5);
      expect(r.fftMs).toBeGreaterThan(0);
      expect(r.fftMs).toBeLessThan(0.5);
    }
  });
});
