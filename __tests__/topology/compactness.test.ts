import { describe, expect, it } from 'vitest';
import { SEQUENCES, bolzanoWeierstrass, extremes, greedySubcover, lebesgueNumber, uncovered, type OpenInterval } from '@/lib/topology/compactness';

const unit = { lo: 0, hi: 1, loClosed: true, hiClosed: true };
const open = { lo: 0, hi: 1, loClosed: false, hiClosed: false };

describe('open covers', () => {
  it('thins a cover of [0, 1] to a finite subcover', () => {
    const cover: OpenInterval[] = Array.from({ length: 41 }, (_, k) => ({ lo: k / 40 - 0.03, hi: k / 40 + 0.03 }));
    const r = greedySubcover(unit, cover);
    expect(r.covers).toBe(true);
    expect(r.chosen.length).toBeLessThan(cover.length);
    expect(uncovered(unit, r.chosen.map((i) => cover[i]))).toEqual([]);
  });

  it('cannot thin (1/n, 1) on (0, 1), though it covers', () => {
    const cover = Array.from({ length: 50 }, (_, k) => ({ lo: 1 / (k + 2), hi: 1 }));
    expect(uncovered(open, cover)).toEqual([{ lo: 0, hi: 1 / 51, loClosed: false, hiClosed: true }]);
    expect(greedySubcover(open, cover).reason).toBe('left-end');
  });

  it('cannot thin (−n, n) on ℝ', () => {
    const cover = Array.from({ length: 10 }, (_, k) => ({ lo: -(k + 1), hi: k + 1 }));
    expect(greedySubcover({ lo: -Infinity, hi: Infinity, loClosed: false, hiClosed: false }, cover).reason).toBe('unbounded');
  });

  it('reports uncovered points, including a single missed point', () => {
    expect(uncovered(unit, [{ lo: -1, hi: 0.5 }, { lo: 0.5, hi: 2 }])).toEqual([{ lo: 0.5, hi: 0.5, loClosed: true, hiClosed: true }]);
    expect(greedySubcover(unit, [{ lo: -1, hi: 0.5 }, { lo: 0.5, hi: 2 }]).reason).toBe('gap');
  });

  it('computes the Lebesgue number as the shortest overlap', () => {
    expect(lebesgueNumber(0, 1, [{ lo: -0.1, hi: 0.6 }, { lo: 0.5, hi: 1.1 }])).toBeCloseTo(0.1, 12);
    expect(lebesgueNumber(0, 1, [{ lo: -1, hi: 2 }])).toBe(Infinity);
    expect(lebesgueNumber(0, 1, [{ lo: -1, hi: 0.5 }])).toBe(0);
  });
});

describe('Bolzano–Weierstrass bisection', () => {
  it('nests intervals and picks increasing indices that converge', () => {
    for (const seq of SEQUENCES) {
      const steps = bolzanoWeierstrass(seq, 4000, 12);
      expect(steps.length).toBeGreaterThan(5);
      for (let k = 1; k < steps.length; k++) {
        expect(steps[k].index).toBeGreaterThan(steps[k - 1].index);
        expect(steps[k].lo).toBeGreaterThanOrEqual(steps[k - 1].lo);
        expect(steps[k].hi).toBeLessThanOrEqual(steps[k - 1].hi);
        expect(steps[k].value).toBeGreaterThanOrEqual(steps[k].lo);
        expect(steps[k].value).toBeLessThanOrEqual(steps[k].hi);
      }
    }
  });

  it('finds the limit 1 or −1 for (−1)ⁿ + 1/n', () => {
    const steps = bolzanoWeierstrass(SEQUENCES.find((s) => s.id === 'alternating')!, 4000, 14);
    const last = steps[steps.length - 1];
    expect(Math.min(Math.abs(last.value - 1), Math.abs(last.value + 1))).toBeLessThan(0.01);
  });
});

describe('extreme values', () => {
  const xs = [0, 0.25, 0.5, 0.75, 1];
  const ys = [0.2, 0.5, 0.3, 0.6, 0.9];
  it('attains the maximum on [0, 1] and not on (0, 1)', () => {
    expect(extremes(xs, ys, true, true)).toEqual({ sup: 0.9, inf: 0.2, supAt: 1, infAt: 0 });
    expect(extremes(xs, ys, false, false)).toEqual({ sup: 0.9, inf: 0.2, supAt: null, infAt: null });
  });

  it('loses the maximum on [0, 1] when one value is moved off the graph', () => {
    const e = extremes([0, 0.5, 1], [0, 1, 0], true, true, { index: 1, y: 0 });
    expect(e.sup).toBe(1);
    expect(e.supAt).toBeNull();
  });
});
