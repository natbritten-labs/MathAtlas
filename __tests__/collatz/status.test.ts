import { describe, expect, it } from 'vitest';
import { AS_OF, PRIZES, STATUS_CARDS, STATUS_LABELS, TOPIC_LABELS, dateValue, filterCards, formatDate, type Status, type Topic } from '@/lib/collatz/status';
import {
  HEURISTIC_MAPS,
  advanceCensus,
  classReport,
  predictedDrift,
  settledCounts,
  startCensus,
  unsettledResidues,
} from '@/lib/collatz/strategies';
import { shortcutStep } from '@/lib/collatz/core';

describe('the status board', () => {
  it('every card has a unique id, a source, a valid date no later than the board, and known labels', () => {
    const ids = new Set<string>();
    for (const c of STATUS_CARDS) {
      expect(ids.has(c.id)).toBe(false);
      ids.add(c.id);
      expect(c.source.length).toBeGreaterThan(10);
      expect(c.summary.length).toBeGreaterThan(20);
      expect(Number.isFinite(dateValue(c.date))).toBe(true);
      expect(dateValue(c.date)).toBeLessThanOrEqual(dateValue(AS_OF));
      expect(Object.keys(STATUS_LABELS)).toContain(c.status);
      expect(Object.keys(TOPIC_LABELS)).toContain(c.topic);
    }
  });

  it('records the conjecture as open, the 2⁷¹ check, Tao’s theorem, and the positive proportion as an unrefereed Lean proof', () => {
    expect(STATUS_CARDS.find((c) => c.id === 'conjecture')!.status).toBe('open');
    expect(STATUS_CARDS.find((c) => c.id === 'verification')!.source).toContain('81 (2025) art. 810');
    expect(STATUS_CARDS.find((c) => c.id === 'tao')!.source).toContain('1909.03562');
    const lean = STATUS_CARDS.filter((c) => c.status === 'lean');
    expect(lean.map((c) => c.id)).toEqual(['positive-density']);
    expect(lean[0].summary).toMatch(/unrefereed/);
    expect(lean[0].source).toContain('PALOMAR-2026-10-15-000013');
  });

  it('filters and sorts newest first; formats dates', () => {
    const all = filterCards(STATUS_CARDS, new Set(Object.keys(STATUS_LABELS) as Status[]), new Set(Object.keys(TOPIC_LABELS) as Topic[]));
    expect(all.length).toBe(STATUS_CARDS.length);
    for (let i = 1; i < all.length; i++) expect(dateValue(all[i - 1].date)).toBeGreaterThanOrEqual(dateValue(all[i].date));
    expect(filterCards(STATUS_CARDS, new Set<Status>(), new Set<Topic>())).toEqual([]);
    expect(formatDate('2024-07-02')).toBe('2 July 2024');
    expect(formatDate('2019')).toBe('2019');
    expect(dateValue('2024-13')).toBeNaN();
    expect(PRIZES.map((p) => p.amount)).toEqual(['$50', '$500', '£1,000']);
  });
});

describe('residue-class induction mod 2ᵏ', () => {
  it('counts unsettled classes 1, 1, 2, 3, 4, 8, 13, 19, 38, 64 (OEIS A076227), checked by enumeration', () => {
    const counts = settledCounts(16);
    for (const { k, unsettled } of counts) expect(Number(unsettled)).toBe(unsettledResidues(k, 0).count);
    expect(counts.slice(0, 10).map((c) => Number(c.unsettled))).toEqual([1, 1, 2, 3, 4, 8, 13, 19, 38, 64]);
    // A076227 continues 128, 226, 367, 734, 1295, 2114, 4228, 7495, 14990 for k = 11..19.
    expect(settledCounts(19).slice(10).map((c) => Number(c.unsettled))).toEqual([128, 226, 367, 734, 1295, 2114, 4228, 7495, 14990]);
  });

  it('the unsettled proportion falls but never reaches 0', () => {
    const counts = settledCounts(60);
    const share = counts.map((c) => c.share);
    for (let i = 1; i < share.length; i++) expect(share[i]).toBeLessThanOrEqual(share[i - 1]);
    expect(share[share.length - 1]).toBeGreaterThan(0);
    expect(share[share.length - 1]).toBeLessThan(0.002);
  });

  it('2ᵏ − 1 is never settled within k steps; settled classes really drop', () => {
    for (let k = 1; k <= 20; k++) expect(classReport(2 ** k - 1, k).settledAt).toBeNull();
    for (let r = 0; r < 256; r++) {
      const rep = classReport(r, 8);
      if (rep.settledAt === null) continue;
      // Check the formula and the drop on several members of the class.
      for (let m = 0; m < 20; m++) {
        const n = r + 256 * m;
        let x = BigInt(n);
        for (let j = 0; j < rep.settledAt; j++) x = shortcutStep(x);
        expect(Number(x) * 2 ** rep.settledAt).toBe(3 ** rep.odd * n + rep.c);
        if (n > rep.bound) expect(Number(x)).toBeLessThan(n);
      }
    }
  });

  it('1 mod 4 settles in two steps, 3 mod 16 in four; 7, 11 and 15 mod 16 survive', () => {
    expect(classReport(1, 2).settledAt).toBe(2);
    expect(classReport(3, 2).settledAt).toBeNull();
    expect(classReport(3, 4).settledAt).toBe(4);
    expect(unsettledResidues(4).residues).toEqual([7, 11, 15]);
  });
});

describe('the probabilistic argument proves too much', () => {
  it('3n + 1 has one cycle among starts up to 20,000; 3n − 1 has three, from 1, 5 and 17', () => {
    const plus = advanceCensus(startCensus('plus', 20_000), 20_000);
    expect(plus.cycles.map((c) => c.members[0])).toEqual([1]);
    expect(plus.unresolved).toBe(0);
    const minus = advanceCensus(startCensus('minus', 20_000), 20_000);
    expect(minus.cycles.map((c) => c.members[0])).toEqual([1, 5, 17]);
    expect(minus.cycles.map((c) => c.members.length)).toEqual([1, 3, 11]);
    expect(minus.cycles.reduce((s, c) => s + c.starts, 0) + minus.unresolved).toBe(20_000);
  });

  it('both maps show the same drift, ½ ln(3/4), and fair parities', () => {
    for (const map of ['plus', 'minus'] as const) {
      const c = advanceCensus(startCensus(map, 5000), 5000);
      expect(c.logSum / c.steps).toBeGreaterThan(predictedDrift(3) - 0.05);
      expect(c.logSum / c.steps).toBeLessThan(predictedDrift(3) + 0.05);
      expect(c.oddSteps / c.steps).toBeGreaterThan(0.4);
      expect(c.oddSteps / c.steps).toBeLessThan(0.6);
    }
  });

  it('5n + 1 has its cycles and many starts that escape the cap', () => {
    const five = advanceCensus(startCensus('five', 2000), 2000);
    expect(five.cycles.map((c) => c.members[0])).toEqual(expect.arrayContaining([1, 13, 17]));
    expect(five.unresolved).toBeGreaterThan(1000);
    expect(predictedDrift(5)).toBeGreaterThan(0);
    expect(HEURISTIC_MAPS.length).toBe(3);
  });
});
