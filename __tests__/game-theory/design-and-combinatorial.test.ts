import { describe, expect, it } from 'vitest';
import { makeRng } from '@/lib/codes/random';
import { additions, core3, objections, orders, passes, shapley, votingPower, type VotingRule } from '@/lib/game-theory/coalitions';
import { COUNCIL, COUNCIL_TOTALS } from '@/lib/game-theory/data/council';
import { CENTIPEDE, KICKS_459, KICKS_9017 } from '@/lib/game-theory/data/experiments';
import { solveZeroSum } from '@/lib/game-theory/bimatrix';
import { q, toNumber } from '@/lib/game-theory/exact';
import { HEIR_SHADE, cutAndChoose, halfway, heirGain, machineGain, movingKnife, normalise, projectGain, selfridgeConway, worthOf } from '@/lib/game-theory/design';
import { TAKING_GAMES, afterMove, chompLost, chompWins, grundyValues, heapValue, mex, nimSum, period, sumMoves, winningMoves, type Heap } from '@/lib/game-theory/impartial';
import { birthday, bornBy, dyadic, hackenbush, simplest, stalk, switchScore, temperature, type Colour, type Drawing } from '@/lib/game-theory/numbers';
import { HexSolver, hexPath, type HexCell } from '@/lib/game-theory/hex';
import { FictitiousPlay, RegretMatcher, SHAPLEY_GAME, bracket, guessNext } from '@/lib/game-theory/learning';

describe('coalitions', () => {
  const gloves = [0, 0, 0, 0, 0, 1, 1, 1]; // players 0 and 1 hold left gloves, player 2 the only right one
  it('shares the glove market', () => {
    expect(orders(4)).toHaveLength(24);
    shapley(gloves).forEach((v, i) => expect(v).toBeCloseTo([1 / 6, 1 / 6, 2 / 3][i], 12));
    expect(core3(gloves)).toEqual([[0, 0, 1]]);
    expect(additions(gloves, [2, 0, 1])).toEqual([1, 0, 0]);
  });
  it('knows an empty core and a wide one', () => {
    expect(core3([0, 0, 0, 1, 0, 1, 1, 1])).toHaveLength(0);
    expect(core3([0, 0, 0, 0, 0, 0, 0, 1])).toHaveLength(3);
    expect(objections([0, 0, 0, 1, 0, 1, 1, 1], [0.5, 0.5, 0])).toEqual([{ group: 5, gain: 0.5 }, { group: 6, gain: 0.5 }]);
  });
  it('counts voting power exactly', () => {
    const rng = makeRng(2);
    for (let t = 0; t < 12; t++) {
      const n = 3 + (t % 6);
      const weights = Array.from({ length: n }, () => 1 + Math.floor(rng() * 30));
      const r: VotingRule = { weights, members: 1 + Math.floor(n / 2), weight: Math.ceil(weights.reduce((a, b) => a + b) * 0.6), enough: n - 1 };
      const swing = weights.map(() => 0);
      let pass = 0;
      for (let s = 0; s < 2 ** n; s++) {
        const yes = weights.map((_, i) => Boolean((s >> i) & 1));
        if (!passes(r, yes)) continue;
        pass++;
        yes.forEach((y, i) => { if (y && !passes(r, yes.map((v, k) => (k === i ? false : v)))) swing[i]++; });
      }
      const p = votingPower(r);
      p.swing.forEach((v, i) => expect(v * 2 ** (n - 1)).toBeCloseTo(swing[i], 9));
      expect(p.passing * 2 ** n).toBeCloseTo(pass, 9);
      const joined = weights.map(() => 0);
      const all = orders(n <= 6 ? n : 0);
      for (const o of all) { const yes = weights.map(() => false); for (const i of o) { yes[i] = true; if (passes(r, yes)) { joined[i]++; break; } } }
      if (n <= 6) p.shapley.forEach((v, i) => expect(v).toBeCloseTo(joined[i] / all.length, 9));
    }
  });
  it('the Council table adds up to the published totals and its power adds up to one', () => {
    expect(COUNCIL).toHaveLength(27);
    for (const [k, year] of [[1, 2026], [2, 2027]] as const) {
      const weights = COUNCIL.map((c) => c[k]);
      expect(weights.reduce((a, b) => a + b, 0)).toBe(COUNCIL_TOTALS[year]);
      const p = votingPower({ weights, members: 15, weight: Math.ceil(0.65 * COUNCIL_TOTALS[year]), enough: 24 });
      expect(p.shapley.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
      expect(p.shapley[0]).toBeGreaterThan(p.shapley[26]);
      expect(p.passing).toBeGreaterThan(0.1);
      expect(p.passing).toBeLessThan(0.2);
    }
  });
});

describe('published measurements', () => {
  it('the kick tables agree with their own totals', () => {
    expect(KICKS_459.taken.flat().reduce((a: number, b) => a + b, 0)).toBe(459);
    const goals = KICKS_459.taken.flatMap((r, i) => r.map((n, j) => (n * KICKS_459.scored[i][j]) / 100)).reduce((a, b) => a + b, 0);
    expect((100 * goals) / 459).toBeCloseTo(74.9, 0);
  });
  it('the equilibrium of the larger table is the one the paper gives', () => {
    const s = solveZeroSum(KICKS_9017.scored.map((r) => r.map((v) => q(Math.round(v * 100), 100))));
    expect(toNumber(s.x[0])).toBeCloseTo(KICKS_9017.equilibrium.kicker, 3);
    expect(toNumber(s.y[0])).toBeCloseTo(KICKS_9017.equilibrium.keeper, 3);
  });
  it('the centipede shares add up', () => { for (const k of [4, 6] as const) expect(CENTIPEDE[k].ended.reduce((a: number, b) => a + b, 0)).toBeCloseTo(1, 2); });
});

describe('rules people try to bend', () => {
  it('the pivot rule rewards honesty; the others do not', () => {
    const rng = makeRng(4);
    let sayBent = 0;
    for (let t = 0; t < 300; t++) {
      const others = Array.from({ length: 3 }, () => Math.floor(rng() * 60));
      const v = Math.floor(rng() * 60);
      const honest = projectGain('pivot', v, v, others, 100);
      for (let r = 0; r <= 120; r += 5) expect(projectGain('pivot', v, r, others, 100)).toBeLessThanOrEqual(honest + 1e-9);
      if (projectGain('say', v, Math.max(0, v - 10), others, 100) > projectGain('say', v, v, others, 100) + 1e-9) sayBent++;
    }
    expect(sayBent).toBeGreaterThan(20);
    expect(projectGain('say', 0, 0, [0, 0], 0)).toBe(0);
  });
  it('writing two thirds is best against someone who does the same, so the machine makes honesty best', () => {
    for (const v of [0, 0.2, 0.5, 0.9, 1]) {
      const at = Array.from({ length: 101 }, (_, i) => i / 100);
      const best = at.reduce((a, b) => (heirGain(v, b) > heirGain(v, a) ? b : a));
      expect(best).toBeCloseTo(HEIR_SHADE * v, 1);
      expect(Math.max(...at.map((r) => machineGain(v, r)))).toBeLessThanOrEqual(machineGain(v, v) + 1e-12);
    }
  });
  it('cakes: everybody gets a fair share and nobody envies where the method promises it', () => {
    const rng = makeRng(12);
    for (let t = 0; t < 120; t++) {
      const tastes = Array.from({ length: 3 }, () => normalise(Array.from({ length: 12 }, () => (rng() < 0.3 ? 0 : rng()))));
      const two = cutAndChoose(tastes[1], halfway(tastes[0]));
      expect(worthOf(tastes[0], two[0])).toBeCloseTo(0.5, 6);
      expect(worthOf(tastes[1], two[1])).toBeGreaterThanOrEqual(0.5 - 1e-9);
      const knife = movingKnife(tastes);
      tastes.forEach((p, i) => expect(worthOf(p, knife[i])).toBeGreaterThanOrEqual(1 / 3 - 1e-9));
      const { shares } = selfridgeConway(tastes);
      const length = shares.flat().reduce((s, [a, b]) => s + b - a, 0);
      expect(length).toBeCloseTo(1, 9);
      tastes.forEach((p, i) => shares.forEach((s) => expect(worthOf(p, shares[i])).toBeGreaterThanOrEqual(worthOf(p, s) - 1e-7)));
    }
    expect(normalise([0, 0])).toEqual([0.5, 0.5]);
  });
});

describe('impartial games', () => {
  it('matches the known sequences', () => {
    expect(mex([0, 1, 3])).toBe(2);
    expect(grundyValues(TAKING_GAMES.Kayles, 12)).toEqual([0, 1, 2, 3, 1, 4, 3, 2, 1, 4, 2, 6, 4]);
    expect(grundyValues(TAKING_GAMES['Dawson’s Kayles'], 12)).toEqual([0, 0, 1, 1, 2, 0, 3, 1, 1, 0, 3, 3, 2]);
    expect(period(TAKING_GAMES['Take 1, 2 or 3'], grundyValues(TAKING_GAMES['Take 1, 2 or 3'], 30))).toEqual({ from: 0, length: 4 });
    expect(period(TAKING_GAMES.Kayles, grundyValues(TAKING_GAMES.Kayles, 200))).toEqual({ from: 71, length: 12 });
    expect(period(TAKING_GAMES['Dawson’s Kayles'], grundyValues(TAKING_GAMES['Dawson’s Kayles'], 200))).toEqual({ from: 53, length: 34 });
    expect(period(TAKING_GAMES.Kayles, grundyValues(TAKING_GAMES.Kayles, 60))).toBeNull();
  });
  it('the nim-sum decides every mixed pile, checked by brute force', () => {
    const memo = new Map<string, boolean>();
    const wins = (h: Heap[]): boolean => {
      const key = h.map((x) => `${x.game}${x.size}`).sort().join();
      const known = memo.get(key);
      if (known !== undefined) return known;
      const v = sumMoves(h).some((m) => !wins(afterMove(h, m)));
      memo.set(key, v);
      return v;
    };
    for (let a = 0; a <= 5; a++) for (let b = 0; b <= 5; b++) for (let c = 0; c <= 5; c++) {
      const h = ([{ game: 'nim', size: a }, { game: 'Kayles', size: b }, { game: 'Take 1, 3 or 4', size: c }] as Heap[]).filter((x) => x.size > 0);
      expect(nimSum(h.map(heapValue)) !== 0).toBe(wins(h));
      expect(winningMoves(h).length > 0).toBe(wins(h));
    }
  });
  it('the first player wins every chocolate bar but the smallest', () => {
    expect(chompLost([1])).toBe(true);
    for (let r = 1; r <= 5; r++) for (let c = 1; c <= 7; c++) if (r * c > 1) expect(chompLost(Array.from({ length: r }, () => c))).toBe(false);
    expect(chompWins([4, 4, 4, 4])).toEqual([[1, 1]]);
    expect(chompWins([5, 5])).toEqual([[1, 4]]);
    // Gale's exception: a 3 × n bar can have more than one winning bite only rarely; 8 × 10 is the smallest known with two.
    expect(chompWins([4, 4, 4])).toHaveLength(1);
  });
});

describe('games as numbers', () => {
  it('finds the simplest number', () => {
    expect([simplest(0, 1), simplest(-3, 5), simplest(2, 5), simplest(0.25, 0.375), simplest(-Infinity, 0), simplest(3, Infinity), simplest(-0.5, 0)]).toEqual([0.5, 0, 3, 0.3125, -1, 4, -0.25]);
    expect(() => simplest(1, 1)).toThrow();
    expect(bornBy(2)).toEqual([-2, -1, -0.5, 0, 0.5, 1, 2]);
    for (let d = 0; d <= 5; d++) { expect(bornBy(d)).toHaveLength(2 ** (d + 1) - 1); expect(bornBy(d).every((x) => birthday(x) <= d)).toBe(true); }
    expect([dyadic(-1.75), dyadic(3), dyadic(0)]).toEqual(['−7/4', '3', '0']);
  });
  it('the sign rule for stalks agrees with playing them out', () => {
    for (let n = 1; n <= 7; n++) for (let s = 0; s < 2 ** n; s++) {
      const colours = Array.from({ length: n }, (_, i): Colour => ((s >> i) & 1 ? 'blue' : 'red'));
      const d: Drawing = { edges: colours.map((colour, i) => ({ from: i, to: i + 1, colour })) };
      expect(hackenbush(d)(2 ** n - 1)).toBe(stalk(colours));
    }
  });
  it('the sign of the value says who wins, checked by playing', () => {
    const d: Drawing = { edges: [{ from: 0, to: 1, colour: 'blue' }, { from: 1, to: 2, colour: 'red' }, { from: 0, to: 2, colour: 'red' }, { from: 0, to: 3, colour: 'red' }, { from: 3, to: 4, colour: 'blue' }, { from: 1, to: 4, colour: 'blue' }] };
    const v = hackenbush(d);
    const wins = (set: number, blue: boolean): boolean => d.edges.some((e, i) => (set >> i) & 1 && (e.colour === 'blue') === blue && !wins(standingOf(set & ~(1 << i)), !blue));
    const standingOf = (s: number) => { let keep = 0; const seen = new Set([0]); for (let k = 0; k < 7; k++) d.edges.forEach((e, i) => { if ((s >> i) & 1 && (seen.has(e.from) || seen.has(e.to))) { keep |= 1 << i; seen.add(e.from); seen.add(e.to); } }); return keep; };
    for (let s = 0; s < 64; s++) {
      const x = v(s);
      const at = standingOf(s);
      expect([wins(at, true), wins(at, false)]).toEqual([x > 0, x < 0]);
    }
  });
  it('taking the hottest switch is best', () => {
    const rng = makeRng(3);
    for (let t = 0; t < 40; t++) {
      const list = Array.from({ length: 5 }, () => { const a = Math.floor(rng() * 20) - 5; return { blue: a, red: a - Math.floor(rng() * 16) }; });
      const hot = [...list].sort((a, b) => temperature(b) - temperature(a));
      expect(switchScore(list, true)).toBe(hot.reduce((s, x, i) => s + (i % 2 === 0 ? x.blue : x.red), 0));
    }
  });
});

describe('Hex', () => {
  it('every full board has exactly one winner', () => {
    const rng = makeRng(5);
    for (let t = 0; t < 300; t++) {
      const board = Array.from({ length: 25 }, (): HexCell => (rng() < 0.5 ? 1 : 2));
      expect((hexPath(5, board, 1) ? 1 : 0) + (hexPath(5, board, 2) ? 1 : 0)).toBe(1);
    }
  });
  it('the first player wins, from these openings', () => {
    const at = (n: number) => new HexSolver(n).winningMoves(Array.from({ length: n * n }, (): HexCell => 0), 1).sort((a, b) => a - b);
    expect(at(1)).toEqual([0]);
    expect(at(2)).toEqual([1, 2]);
    expect(at(3)).toHaveLength(5);
    const t = performance.now();
    expect(at(4).length).toBeGreaterThan(0);
    expect(performance.now() - t).toBeLessThan(8000);
  });
});

describe('learners', () => {
  it('the habit hunter sees a cycle and is helpless against chance', () => {
    const rng = makeRng(1);
    const cycle = Array.from({ length: 30 }, (_, i) => i % 3);
    expect(guessNext(cycle, 3, 3, rng).guess).toBe(0);
    expect(guessNext([], 3, 3, rng).matched).toBe(0);
    const luck: number[] = [];
    let hits = 0;
    for (let i = 0; i < 1500; i++) { const g = guessNext(luck, 3, 3, rng).guess; const next = Math.floor(rng() * 3); if (g === next) hits++; luck.push(next); }
    expect(hits / 1500).toBeGreaterThan(0.28);
    expect(hits / 1500).toBeLessThan(0.39);
  });
  it('fictitious play closes in on the value', () => {
    const a = [[2, -3], [-3, 4]];
    const f = new FictitiousPlay(a, a.map((r) => r.map((v) => -v)));
    for (let i = 0; i < 5000; i++) f.step();
    const [low, high] = bracket(a, f.x, f.y);
    expect(low).toBeLessThanOrEqual(-1 / 12 + 1e-9);
    expect(high).toBeGreaterThanOrEqual(-1 / 12 - 1e-9);
    expect(high - low).toBeLessThan(0.2);
  });
  it('but not in Shapley’s game', () => {
    const f = new FictitiousPlay(SHAPLEY_GAME.a, SHAPLEY_GAME.b, [0, 1]);
    let far = 0;
    for (let i = 0; i < 20000; i++) { f.step(); if (i > 10000) far = Math.max(far, Math.max(...f.x) - 1 / 3); }
    expect(far).toBeGreaterThan(0.1);
  });
  it('regret matching learns to beat a fixed habit', () => {
    const r = new RegretMatcher(3);
    // Against somebody who plays rock half the time.
    for (let i = 0; i < 500; i++) r.learn([0 * 0.5 - 0.25 + 0.25, 0.5 - 0.25, -0.5 + 0.25]);
    expect(r.average()[1]).toBeGreaterThan(0.95);
  });
});
