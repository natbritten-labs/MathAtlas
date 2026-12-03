import { describe, expect, it } from 'vitest';
import {
  cascade,
  cascadeSize,
  clearingVector,
  contagionPoint,
  isVulnerable,
  randomNetwork,
  type Network,
} from '@/lib/economics/bubbles-and-panics/contagion';

describe('Gai–Kapadia cascades', () => {
  it('marks banks with fewer than interbank ÷ capital borrowers as vulnerable', () => {
    // 0.2 / 0.04 = 5: losing one of four borrowers costs 5% of assets, more than the 4% buffer
    expect(isVulnerable(4)).toBe(true);
    expect(isVulnerable(5)).toBe(false);
    expect(isVulnerable(0)).toBe(false);
  });

  it('spreads round by round along lending links', () => {
    // 0 lends to 1 only, 1 lends to 2 only, 3 lends to 2 and five others
    const net: Network = { n: 9, lends: [[1], [2], [], [2, 4, 5, 6, 7, 8], [], [], [], [], []] };
    const rounds = cascade(net, [2]);
    expect(rounds).toEqual([[2], [1], [0]]);
    expect(cascadeSize(rounds, 9)).toBeCloseTo(3 / 9, 12);
  });

  it('builds networks with the requested average connectivity', () => {
    const net = randomNetwork(200, 4, 3);
    const links = net.lends.reduce((s, l) => s + l.length, 0);
    expect(links / 200).toBeGreaterThan(3.6);
    expect(links / 200).toBeLessThan(4.4);
  });

  it('is robust yet fragile', () => {
    const sparse = contagionPoint(100, 0.5, 200);
    const middle = contagionPoint(100, 3, 200);
    const dense = contagionPoint(100, 12, 200);
    expect(middle.frequency).toBeGreaterThan(0.5);
    expect(middle.extent).toBeGreaterThan(0.8);
    expect(sparse.frequency).toBeLessThan(0.1);
    expect(dense.frequency).toBeLessThan(0.05);
  });
});

describe('Eisenberg–Noe clearing', () => {
  it('passes a shortfall down a chain', () => {
    // A owes B 10 and C 10 but has 8, so pays 4 each; B then has 2 + 4 of the 10 it owes C
    const { pay, defaultRound } = clearingVector(
      [
        [0, 10, 10],
        [0, 0, 10],
        [0, 0, 0],
      ],
      [8, 2, 0]
    );
    expect(pay[0]).toBeCloseTo(8, 12);
    expect(pay[1]).toBeCloseTo(6, 12);
    expect(pay[2]).toBe(0);
    expect(defaultRound).toEqual([0, 1, -1]);
  });

  it('lets offsetting debts clear in full', () => {
    expect(
      clearingVector(
        [
          [0, 10],
          [10, 0],
        ],
        [0, 0]
      ).pay
    ).toEqual([10, 10]);
  });

  it('solves cycles of defaulters together', () => {
    // A and B each owe the other 10 and C 10, with 4 outside: p = 4 + p/2, so p = 8
    const { pay } = clearingVector(
      [
        [0, 10, 10],
        [10, 0, 10],
        [0, 0, 0],
      ],
      [4, 4, 0]
    );
    expect(pay[0]).toBeCloseTo(8, 12);
    expect(pay[1]).toBeCloseTo(8, 12);
  });
});
