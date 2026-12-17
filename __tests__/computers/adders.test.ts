import { describe, expect, it } from 'vitest';
import { adderTransition, buildAdder, randomOperands, seeded, settleCurve, valueDuring, worstCase } from '@/lib/computers/adders';
import { rippleCarryAdder } from '@/lib/computers/circuits';

describe('adder transitions', () => {
  it('records the carry crawling through a ripple adder', () => {
    const n = 4;
    const tr = adderTransition(rippleCarryAdder(n), n, ...worstCase(n));
    expect(tr.sum).toBe(BigInt(0));
    expect(tr.carry).toBe(1);
    // Two gate delays per bit: an AND and an OR.
    expect(tr.settle).toBe(2 * n);
    // Carries rise bit by bit, two gate delays apart.
    const rise = [0, 1, 2, 3].map((i) => tr.history.get(`fa${i}_c`)![0].time);
    expect(rise.slice(1).map((t, i) => t - rise[i])).toEqual([2, 2, 2]);
    expect(valueDuring(tr, 'Cout', 0)).toBe(0);
    expect(valueDuring(tr, 'Cout', tr.settle)).toBe(1);
  });

  it('shows glitches: a sum bit that changes more than once', () => {
    // 0 + 0 → 0111 + 0001: S1 and S2 go to 1 as soon as their XORs see the new bits, then back to 0
    // when the carry arrives.
    const tr = adderTransition(rippleCarryAdder(4), 4, [BigInt(0), BigInt(0), 0], [BigInt(0b0111), BigInt(0b0001), 0]);
    expect(tr.sum).toBe(BigInt(0b1000));
    expect(tr.changes.S1).toBe(2);
    expect(tr.changes.S2).toBe(2);
    // The worst case has no glitches: every sum bit falls once, as the carry reaches it.
    const clean = adderTransition(rippleCarryAdder(4), 4, ...worstCase(4));
    expect(Object.values(clean.changes).every((c) => c === 1)).toBe(true);
  });

  it('is the same sum for ripple and lookahead on random operands', () => {
    const rand = seeded(3);
    for (const n of [4, 8, 16]) {
      for (let k = 0; k < 10; k++) {
        const a = randomOperands(n, rand);
        const b = randomOperands(n, rand);
        const r = adderTransition(buildAdder('ripple', n), n, a, b);
        const l = adderTransition(buildAdder('lookahead', n), n, a, b);
        expect(r.sum).toBe(l.sum);
        expect(r.sum).toBe((b[0] + b[1]) & ((BigInt(1) << BigInt(n)) - BigInt(1)));
      }
    }
  });
});

describe('settle curves', () => {
  it('ripple grows by two delays a bit; lookahead by a constant per doubling', () => {
    const ws = [2, 4, 8, 16, 32];
    const r = settleCurve('ripple', ws, 2);
    const l = settleCurve('lookahead', ws, 2);
    expect(r.map((p) => p.worst)).toEqual(ws.map((n) => 2 * n));
    const steps = l.slice(1).map((p, i) => p.worst - l[i].worst);
    expect(new Set(steps).size).toBe(1);
    expect(l[4].gates).toBeGreaterThan(r[4].gates);
    for (const p of [...r, ...l]) expect(p.typical).toBeLessThanOrEqual(p.worst + 1e-9);
  });

  it('is deterministic for a seed', () => {
    expect(settleCurve('ripple', [8], 4, 1)).toEqual(settleCurve('ripple', [8], 4, 1));
  });
});
