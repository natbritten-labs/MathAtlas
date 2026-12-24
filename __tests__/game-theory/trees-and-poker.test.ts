import { describe, expect, it } from 'vitest';
import { backwardInduction, bestResponse, end, expected, informationSets, isNash, isSubgamePerfect, move, pathOf, plans, quantalResponse, subgames, type Tree } from '@/lib/game-theory/tree';
import { KUHN, KUHN_VALUE, LEDUC, RegretSolver, asBehaviour, dealChance, exploit, exploitability, kuhnEquilibrium, kuhnTree, policyValue, publicTree, showdown, uniformPolicy } from '@/lib/game-theory/poker';

const entry = move(0, 'entrant', { 'stay out': end(0, 2), enter: move(1, 'incumbent', { fight: end(-1, -1), share: end(1, 1) }) });

describe('game trees', () => {
  it('separates empty threats from credible ones', () => {
    const { pays, best } = backwardInduction(entry);
    expect(pays).toEqual([1, 1]);
    expect(best.get('incumbent')).toEqual([1]);
    const threat = { entrant: [1, 0], incumbent: [1, 0] };
    expect(isNash(entry, threat)).toBe(true);
    expect(isSubgamePerfect(entry, threat)).toBe(false);
    expect(isSubgamePerfect(entry, { entrant: [0, 1], incumbent: [0, 1] })).toBe(true);
    expect(pathOf(entry, threat)).toEqual(['stay out']);
    expect(plans(entry, 0)).toHaveLength(2);
    expect(subgames(entry)).toHaveLength(2);
  });
  it('does not call a hidden choice a subgame', () => {
    const hidden = (h: string): Tree => move(1, 'guess', { H: end(h === 'H' ? -1 : 1, h === 'H' ? 1 : -1), T: end(h === 'T' ? -1 : 1, h === 'T' ? 1 : -1) });
    const pennies = move(0, 'coin', { H: hidden('H'), T: hidden('T') });
    expect(subgames(pennies)).toHaveLength(1);
    expect(bestResponse(pennies, 1, { coin: [0.7, 0.3] }).value).toBeCloseTo(0.4, 12);
    expect(isNash(pennies, {})).toBe(true);
    expect(isNash(pennies, { coin: [0.6, 0.4] })).toBe(false);
    expect(() => backwardInduction(pennies)).toThrow();
  });
  it('keeps ties and softens choices', () => {
    const tie = move(0, 'a', { l: end(1, 0), r: end(1, 5) });
    expect(backwardInduction(tie).best.get('a')).toEqual([0, 1]);
    expect(quantalResponse(entry, 0).behaviour.entrant).toEqual([0.5, 0.5]);
    expect(quantalResponse(entry, 1000).pays).toEqual([1, 1]);
  });
});

describe('Kuhn poker', () => {
  it('has twelve information sets and the known value along the whole family', () => {
    const tree = kuhnTree();
    expect(informationSets(tree).size).toBe(12);
    for (const a of [0, 0.1, 0.2, 1 / 3]) {
      const p = kuhnEquilibrium(a);
      expect(policyValue(KUHN, p)).toBeCloseTo(KUHN_VALUE, 12);
      expect(exploitability(KUHN, p)).toBeLessThan(1e-12);
      expect(expected(tree, asBehaviour(p))[0]).toBeCloseTo(KUHN_VALUE, 12);
      expect(isNash(tree, asBehaviour(p))).toBe(true);
    }
    expect(exploitability(KUHN, kuhnEquilibrium(0.33 + 0.01))).toBeGreaterThan(0);
  });
  it('the fast solver and the general tree agree on any strategy', () => {
    const p = uniformPolicy(KUHN);
    const tree = kuhnTree();
    expect(policyValue(KUHN, p)).toBeCloseTo(expected(tree, {})[0], 12);
    for (const s of [0, 1] as const) expect(exploit(KUHN, p, s).value).toBeCloseTo(bestResponse(tree, s, {}).value, 12);
  });
  it('regret minimisation finds it', () => {
    for (const method of ['plain', 'plus'] as const) {
      const s = new RegretSolver(KUHN, method);
      s.run(3000);
      const p = s.average();
      expect(exploitability(KUHN, p)).toBeLessThan(0.005);
      expect(policyValue(KUHN, p)).toBeCloseTo(KUHN_VALUE, 2);
      expect(p[0][0][1]).toBeLessThan(0.36);
    }
  });
});

describe('Leduc hold’em', () => {
  it('deals add up and pairs beat everything', () => {
    let sum = 0;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let b = 0; b < 3; b++) sum += dealChance(LEDUC, i, j, b);
    expect(sum).toBeCloseTo(1, 12);
    expect(dealChance(LEDUC, 1, 1, 1)).toBe(0);
    expect([showdown(0, 2, 0), showdown(0, 2, 1), showdown(2, 2, 0)]).toEqual([1, -1, 0]);
  });
  it('has 288 information sets once suits are ignored', () => {
    // A rank pair on the board leaves every private rank possible, so each decision point has three hands.
    expect(publicTree(LEDUC).nodes.length * 3).toBe(288);
  });
  it('approaches the published value of about −0.0856 chips', () => {
    const s = new RegretSolver(LEDUC, 'plus');
    s.run(1000);
    const p = s.average();
    expect(exploitability(LEDUC, p)).toBeLessThan(0.002);
    expect(policyValue(LEDUC, p)).toBeCloseTo(-0.0856, 3);
    // Both sides of the same bound.
    expect(exploit(LEDUC, p, 0).value).toBeGreaterThanOrEqual(-0.0857);
    expect(-exploit(LEDUC, p, 1).value).toBeLessThanOrEqual(-0.0855);
  });
  it('guessing at random loses heavily to a perfect opponent', () => {
    expect(exploitability(LEDUC, uniformPolicy(LEDUC))).toBeGreaterThan(1);
  });
});
