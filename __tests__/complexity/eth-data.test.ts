import { describe, expect, it } from 'vitest';
import { BLOWUPS, BLOWUP_LABEL, PROBLEMS, REDUCTIONS, ancestry, getProblem, worstBlowup } from '@/lib/complexity/eth-data';

describe('ETH reduction data', () => {
  it('problem ids are unique', () => {
    const ids = PROBLEMS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every reduction joins existing problems, left to right, with a known blowup', () => {
    for (const r of REDUCTIONS) {
      const from = getProblem(r.from);
      const to = getProblem(r.to);
      expect(from, r.from).toBeDefined();
      expect(to, r.to).toBeDefined();
      expect(from!.col).toBeLessThan(to!.col);
      expect(BLOWUPS).toContain(r.blowup);
      expect(BLOWUP_LABEL[r.blowup]).toBeTruthy();
      expect(r.detail.length).toBeGreaterThan(20);
    }
    const pairs = REDUCTIONS.map((r) => `${r.from}>${r.to}`);
    expect(new Set(pairs).size).toBe(pairs.length);
  });

  it('every problem is reached from 3-SAT, which is the only hypothesis', () => {
    for (const p of PROBLEMS) expect(ancestry(p.id).problems.has('3sat')).toBe(true);
    expect(PROBLEMS.filter((p) => p.isHypothesis).map((p) => p.id)).toEqual(['3sat']);
  });

  it('layout positions are distinct', () => {
    const pos = PROBLEMS.map((p) => `${p.col},${p.row}`);
    expect(new Set(pos).size).toBe(pos.length);
  });

  it('the shape of each bound matches the worst blowup on the way', () => {
    for (const p of PROBLEMS) {
      const w = worstBlowup(p.id);
      if (p.shape === 'sqrt') expect(w).toBe('quadratic');
      if (p.shape === 'kexp') expect(w).toBe('parameterized');
      if (p.shape === 'exp' && p.id !== '3sat') expect(['sparsification', 'linear']).toContain(w);
    }
    expect(worstBlowup('3sat')).toBeNull();
  });

  it('upper bounds are sane rates', () => {
    for (const p of PROBLEMS) {
      expect(p.upperRate).toBeGreaterThan(0);
      if (p.shape === 'exp') expect(p.upperRate).toBeLessThan(1);
      if (p.shape === 'kexp') expect(p.upperRate).toBeLessThan(1);
    }
    expect(2 ** getProblem('3col')!.upperRate).toBeCloseTo(1.3289, 4);
    expect(2 ** getProblem('3sat')!.upperRate).toBeCloseTo(1.307, 3);
  });
});
