import { describe, expect, it } from 'vitest';
import {
  actions,
  delegationLoss,
  equilibriumLoss,
  maxIntervals,
  messageFor,
  partition,
  receiverLoss,
  shoot,
} from '@/lib/economics/lemons-and-signals/cheap-talk';

describe('partition equilibria', () => {
  it('builds the boundaries a_i = i/N + 2b·i(i − N)', () => {
    const p = partition(2, 0.1);
    expect(p[0]).toBe(0);
    expect(p[1]).toBeCloseTo(0.3, 12);
    expect(p[2]).toBe(1);
    const q = partition(3, 0.05);
    expect(q[1]).toBeCloseTo(1 / 3 - 0.2, 12);
    expect(q[2]).toBeCloseTo(2 / 3 - 0.2, 12);
  });

  it('makes the sender indifferent at each boundary', () => {
    const b = 0.04;
    const p = partition(maxIntervals(b), b);
    const y = actions(p);
    for (let i = 1; i < p.length - 1; i++) {
      expect(Math.abs(p[i] + b - y[i - 1])).toBeCloseTo(Math.abs(y[i] - p[i] - b), 12);
    }
  });

  it('counts the most messages a bias allows', () => {
    expect(maxIntervals(0.3)).toBe(1);
    expect(maxIntervals(0.25)).toBe(1);
    expect(maxIntervals(0.2)).toBe(2);
    expect(maxIntervals(0.1)).toBe(2);
    expect(maxIntervals(0.05)).toBe(3);
    expect(maxIntervals(0.01)).toBe(7);
    expect(maxIntervals(0)).toBe(40);
  });

  it('computes the receiver’s loss', () => {
    // intervals 0.3 and 0.7: (0.027 + 0.343)/12
    expect(receiverLoss(partition(2, 0.1))).toBeCloseTo(0.37 / 12, 12);
    expect(equilibriumLoss(2, 0.1)).toBeCloseTo(0.37 / 12, 12);
    expect(equilibriumLoss(1, 0.3)).toBeCloseTo(1 / 12, 12);
    expect(delegationLoss(0.1)).toBeCloseTo(0.01, 12);
  });

  it('reads messages off the partition', () => {
    const p = partition(2, 0.1);
    expect(messageFor(0.1, p)).toBe(0);
    expect(messageFor(0.5, p)).toBe(1);
    expect(messageFor(1, p)).toBe(1);
  });

  it('shoots from the first boundary', () => {
    const seq = shoot(0.3, 0.1);
    expect(seq).toHaveLength(3);
    expect(seq[2]).toBeCloseTo(1, 12);
    // too short a first interval overshoots: 0, 0.25, 0.9, 1.95
    const miss = shoot(0.25, 0.1);
    expect(miss).toHaveLength(4);
    expect(miss[3]).toBeCloseTo(1.95, 12);
  });
});
