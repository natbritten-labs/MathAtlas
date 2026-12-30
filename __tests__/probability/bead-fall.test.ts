import { describe, expect, it } from 'vitest';
import { ALL_PATHS, ROWS, dropBead, expectedShare, heapUp, pathsTo } from '@/lib/probability/bead-fall';
import { galtonDrop } from '@/lib/probability/limits';
import { mulberry32 } from '@/lib/probability/random';
import { binomialPmf, normalPdf } from '@/lib/statistics/distributions';

const FAIR = { p: 0.5, kick: 0 };
const LEANING = { p: 0.7, kick: 0 };
const KICKED = { p: 0.5, kick: 3 };
const channels = Array.from({ length: ROWS + 1 }, (_, k) => k);

describe('the bead machine', () => {
  it('drops a bead exactly as the Galton board of the lesson does', () => {
    for (const p of [0.5, 0.7]) {
      const [a, b] = [mulberry32(5), mulberry32(5)];
      for (let i = 0; i < 200; i++) {
        const bead = dropBead(a, { p, kick: 0 });
        const { bin, path } = galtonDrop(b, ROWS, p);
        expect(bead.rights).toBe(bin);
        for (let r = 0; r < ROWS; r++) expect((bead.bits >> r) & 1).toBe(path[r + 1] - path[r]);
      }
    }
  });

  it('expects the binomial shares, which are close to a bell curve', () => {
    for (const rule of [FAIR, LEANING]) {
      for (const k of channels) expect(expectedShare(rule, k)).toBeCloseTo(binomialPmf(k, ROWS, rule.p), 10);
    }
    for (const k of channels) expect(Math.abs(expectedShare(FAIR, k) - normalPdf(k, 12, Math.sqrt(6)))).toBeLessThan(0.002);
  });

  it('counts the paths to each channel', () => {
    expect(pathsTo(12)).toBe(2704156);
    expect(pathsTo(0)).toBe(1);
    expect(channels.reduce((s, k) => s + pathsTo(k), 0)).toBe(ALL_PATHS);
  });

  it('fills the channels in the shares it expects, with and without a kick', () => {
    const n = 40000;
    for (const rule of [FAIR, LEANING, KICKED]) {
      const rng = mulberry32(11);
      const counts = channels.map(() => 0);
      for (let i = 0; i < n; i++) {
        const { rights, jump } = dropBead(rng, rule);
        if (rights + jump in counts) counts[rights + jump]++;
      }
      for (const k of channels) {
        const share = expectedShare(rule, k);
        expect(Math.abs(counts[k] / n - share)).toBeLessThan(4.5 * Math.sqrt(share / n) + 1e-4);
      }
    }
  });

  it('has shares that add up to one when kicked beads are followed off the machine', () => {
    let sum = 0;
    for (let x = -4000; x <= 4000; x++) sum += expectedShare(KICKED, x);
    expect(sum).toBeCloseTo(1, 2);
  });

  it('heaps beads up inside the channel without overlaps, at a steady rate', () => {
    const [r, w, d, n] = [0.07, 0.9, 1.2, 1500];
    const at = heapUp(mulberry32(3), r, w, d, n);
    let closest = Infinity;
    for (let i = 0; i < n; i++) {
      expect(Math.abs(at[i * 3])).toBeLessThanOrEqual(w / 2 - r + 1e-6);
      expect(Math.abs(at[i * 3 + 2])).toBeLessThanOrEqual(d / 2 - r + 1e-6);
      for (let j = 0; j < i; j++) closest = Math.min(closest, Math.hypot(at[i * 3] - at[j * 3], at[i * 3 + 1] - at[j * 3 + 1], at[i * 3 + 2] - at[j * 3 + 2]));
    }
    expect(closest).toBeGreaterThan(2 * r - 1e-4);
    const height = (from: number) => { let s = 0; for (let i = from; i < from + 100; i++) s += at[i * 3 + 1]; return s / 100; };
    expect(height(1400) / height(700)).toBeCloseTo(1450 / 750, 1);
  });
});
