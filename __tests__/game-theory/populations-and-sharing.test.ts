import { describe, expect, it } from 'vitest';
import { makeRng } from '@/lib/codes/random';
import { balance, cooperators, interior, moranRun, oneDefector, randomGrid, replicatorPath, resistsInvasion, stepInTurn, stepTogether, takeover } from '@/lib/game-theory/evolution';
import { settle, totalPotential, worstRatio, type Road } from '@/lib/game-theory/roads';
import { bestEffort, bestReplyEffort, fineNeeded, fines, gift, nextStock, policedEffort, potIncome, rent, selfishEffort, steadyStock } from '@/lib/game-theory/commons';
import { acceptance, bestOffer, equalGains, finiteOffers, frontier, nashDeal, possible, proportionalDeal, rubinstein, smallestAccepted } from '@/lib/game-theory/bargaining';
import { LIZARDS } from '@/lib/game-theory/data/experiments';

describe('the replicator equation', () => {
  const rps = [[0, -1, 1], [1, 0, -1], [-1, 1, 0]];
  it('keeps the product of shares constant in rock, paper, scissors', () => {
    const path = replicatorPath(rps, [0.5, 0.3, 0.2], 60);
    const start = 0.5 * 0.3 * 0.2;
    for (const x of path) expect(x[0] * x[1] * x[2]).toBeCloseTo(start, 6);
  });
  it('settles hawks and doves at V/C', () => {
    const [v, c] = [2, 5];
    const a = [[(v - c) / 2, v], [0, v / 2]];
    expect(balance(a)).toMatchObject({ stable: true });
    expect(balance(a)!.share).toBeCloseTo(v / c, 12);
    expect(replicatorPath(a, [0.9, 0.1], 60).at(-1)![0]).toBeCloseTo(v / c, 6);
    expect(resistsInvasion(a, 0)).toBe(false);
    expect(resistsInvasion([[1, 2], [0, 1]], 0)).toBe(true);
    expect(balance([[1, 2], [0, 1]])).toBeNull();
  });
  it('finds the published balance of the lizards and spirals into it', () => {
    const x = interior(LIZARDS.payoffs)!;
    LIZARDS.balance.forEach((v, i) => expect(x[i]).toBeCloseTo(v, 1.5));
    const last = replicatorPath(LIZARDS.payoffs, [0.8, 0.1, 0.1], 400).at(-1)!;
    last.forEach((v, i) => expect(v).toBeCloseTo(x[i], 3));
  });
  it('survives extreme payoffs', () => {
    for (const x of replicatorPath([[0, 99, -99], [-99, 0, 99], [99, -99, 0]], [0.98, 0.01, 0.01], 50)) {
      expect(x.every((v) => Number.isFinite(v) && v >= 0)).toBe(true);
      expect(x.reduce((a, b) => a + b)).toBeCloseTo(1, 9);
    }
  });
});

describe('neighbours on a grid', () => {
  it('a lone defector grows into a symmetric carpet', () => {
    let g = oneDefector(41);
    for (let i = 0; i < 12; i++) g = stepTogether(g, 1.9);
    const at = (r: number, c: number) => g.cells[r * 41 + c];
    for (let r = 0; r < 41; r++) for (let c = 0; c < 41; c++) {
      expect(at(r, c)).toBe(at(c, r));
      expect(at(r, c)).toBe(at(40 - r, c));
    }
    expect(cooperators(g)).toBeLessThan(1);
  });
  it('settles near Nowak and May’s 0.318 when b lies between 1.8 and 2', () => {
    let g = randomGrid(100, 0.6, makeRng(4));
    let sum = 0;
    for (let i = 0; i < 160; i++) { g = stepTogether(g, 1.85); if (i >= 100) sum += cooperators(g); }
    expect(sum / 60).toBeGreaterThan(0.28);
    expect(sum / 60).toBeLessThan(0.35);
  });
  it('one at a time, cooperation dies at the same b', () => {
    const rng = makeRng(4);
    let g = randomGrid(60, 0.6, rng);
    for (let i = 0; i < 100; i++) g = stepInTurn(g, 1.85, rng);
    expect(cooperators(g)).toBeLessThan(0.05);
  });
});

describe('small populations', () => {
  it('a neutral newcomer takes over one time in n', () => expect(takeover([[1, 1], [1, 1]], 20, 1)).toBeCloseTo(1 / 20, 12));
  it('matches simulation', () => {
    const a = [[3, 0], [4, 1]];
    const rng = makeRng(8);
    const runs = 6000;
    let won = 0;
    for (let i = 0; i < runs; i++) if (moranRun(a, 8, 0.2, rng).won) won++;
    const p = takeover(a, 8, 0.2);
    expect(Math.abs(won / runs - p)).toBeLessThan(4.5 * Math.sqrt((p * (1 - p)) / runs));
  });
  it('stays finite at the extremes', () => expect(takeover([[-99, -99], [99, 99]], 100, 10)).toBe(0));
});

describe('roads', () => {
  const square = (short: boolean): Road[] => [
    { from: 0, to: 1, fixed: 0, slope: 40 }, { from: 1, to: 3, fixed: 45, slope: 0 },
    { from: 0, to: 2, fixed: 45, slope: 0 }, { from: 2, to: 3, fixed: 0, slope: 40 },
    ...(short ? [{ from: 1, to: 2, fixed: 0, slope: 0 }] : []),
  ];
  it('a new road makes everybody slower', () => {
    expect(settle(square(false), 3, 'selfish')!.average).toBeCloseTo(65, 6);
    expect(settle(square(true), 3, 'selfish')!.average).toBeCloseTo(80, 6);
    expect(settle(square(true), 3, 'best')!.average).toBeLessThan(65.001);
  });
  it('random straight-line networks never pass 4/3, and nobody can gain by switching', () => {
    const rng = makeRng(6);
    for (let k = 0; k < 150; k++) {
      const roads = square(true).map((r) => ({ ...r, fixed: Math.floor(rng() * 50), slope: Math.floor(rng() * 50) }));
      const s = settle(roads, 3, 'selfish')!;
      const b = settle(roads, 3, 'best')!;
      expect(s.average).toBeLessThanOrEqual((4 / 3) * b.average + 1e-6);
      expect(b.average).toBeLessThanOrEqual(s.average + 1e-6);
      s.share.forEach((v, i) => { if (v > 1e-6) expect(s.times[i]).toBeLessThan(Math.min(...s.times) + 1e-5); });
      expect(s.share.reduce((x, y) => x + y, 0)).toBeCloseTo(1, 9);
      expect(totalPotential(roads, s.load)).toBeLessThanOrEqual(totalPotential(roads, b.load) + 1e-6);
    }
  });
  it('two roads reach the worst case for every degree', () => {
    for (const power of [1, 2, 4, 8]) {
      const roads: Road[] = [{ from: 0, to: 1, fixed: 1, slope: 0 }, { from: 0, to: 1, fixed: 0, slope: 1, power }];
      expect(settle(roads, 1, 'selfish')!.average / settle(roads, 1, 'best')!.average).toBeCloseTo(worstRatio(power), 6);
    }
    expect(worstRatio(1)).toBeCloseTo(4 / 3, 12);
    expect(settle([], 3, 'best')).toBeNull();
  });
});

describe('commons', () => {
  it('finds the smallest fine that holds an agreement together', () => {
    for (const n of [2, 8, 30]) {
      expect(policedEffort(n, 0.2, 0)).toBeCloseTo(selfishEffort(n, 0.2), 12);
      expect(policedEffort(n, 0.2, fineNeeded(n, 0.2))).toBeCloseTo(bestEffort(0.2), 12);
      expect(policedEffort(n, 0.2, 0.9 * fineNeeded(n, 0.2))).toBeGreaterThan(bestEffort(0.2));
    }
  });
  it('giving is dominated yet good for all', () => {
    expect(potIncome([0, 20, 20, 20], 20, 1.6)[0]).toBeGreaterThan(potIncome([20, 20, 20, 20], 20, 1.6)[0]);
    expect(potIncome([20, 20, 20, 20], 20, 1.6)[0]).toBeGreaterThan(potIncome([0, 0, 0, 0], 20, 1.6)[0]);
    expect(fines([0, 20, 20, 20], ['you', 'matcher', 'matcher', 'giver'])).toEqual({ received: [6, 0, 0, 0], given: [0, 3, 3, 0] });
    const g = gift('matcher', 20, 100, 9, 20, makeRng(1));
    expect(g).toBeLessThanOrEqual(20);
  });
  it('boats settle where no boat would change its effort', () => {
    for (const n of [1, 2, 5, 40]) {
      const e = selfishEffort(n, 0.2);
      expect(bestReplyEffort((e * (n - 1)) / n, 0.2)).toBeCloseTo(e / n, 12);
      expect(rent(e, 0.2)).toBeLessThanOrEqual(rent(bestEffort(0.2), 0.2) + 1e-12);
    }
    expect(selfishEffort(1, 0.2)).toBeCloseTo(bestEffort(0.2), 12);
    let s = 1;
    for (let y = 0; y < 200; y++) s = nextStock(s, 0.4);
    expect(s).toBeCloseTo(steadyStock(0.4), 6);
  });
});

describe('bargaining', () => {
  it('Nash’s deal respects symmetry and scale, and ignores options nobody picks', () => {
    expect(nashDeal({ a: 1, b: 1, bend: 1 }, [0, 0])[0]).toBeCloseTo(0.5, 6);
    expect(nashDeal({ a: 1, b: 1, bend: 1 }, [0.4, 0])[0]).toBeCloseTo(0.7, 6);
    const p = nashDeal({ a: 2, b: 5, bend: 1.7 }, [0, 0]);
    const q = nashDeal({ a: 1, b: 1, bend: 1.7 }, [0, 0]);
    expect(p[0]).toBeCloseTo(2 * q[0], 6);
    expect(p[1]).toBeCloseTo(5 * q[1], 6);
    for (const f of [proportionalDeal, equalGains]) { const [u, v] = f({ a: 1, b: 1, bend: 2 }, [0.1, 0.3]); expect(v).toBeCloseTo(frontier({ a: 1, b: 1, bend: 2 }, u), 6); }
    expect(possible({ a: 1, b: 1, bend: 1 }, [0.6, 0.6])).toBe(false);
  });
  it('a long finite haggle approaches Rubinstein’s share', () => {
    const shares = finiteOffers(0.9, 0.8, 201);
    expect(shares[200]).toBeCloseTo(rubinstein(0.9, 0.8), 9);
    expect(finiteOffers(0.9, 0.8, 1)).toEqual([1]);
    expect(finiteOffers(0.9, 0.8, 2)[1]).toBeCloseTo(0.2, 12);
  });
  it('envious responders make a third the best selfish offer, as Fehr and Schmidt found', () => {
    expect([0, 0.5, 1, 4].map(smallestAccepted)).toEqual([0, 0.25, 1 / 3, 4 / 9]);
    expect(bestOffer()).toBeCloseTo(1 / 3, 12);
    expect(acceptance(0.3)).toBeCloseTo(0.6, 12);
  });
});
