import { describe, expect, it } from 'vitest';
import { makeRng } from '@/lib/codes/random';
import { act, startHand, worths } from '@/lib/game-theory/coach';
import { KUHN, KUHN_VALUE, LEDUC, RegretSolver, exploit, kuhnEquilibrium, policyValue, publicTree, uniformPolicy } from '@/lib/game-theory/poker';
import { backwardInduction, isNash, isSubgamePerfect } from '@/lib/game-theory/tree';
import { bestFit, centipede, endings, entryGame, fit, lastBet, lastBetAnswer, riverGame } from '@/lib/game-theory/unfold';

describe('games that unfold', () => {
  it('separates empty threats from credible ones', () => {
    const threat = { newcomer: [1, 0], shop: [1, 0] };
    expect(isNash(entryGame(-1), threat)).toBe(true);
    expect(isSubgamePerfect(entryGame(-1), threat)).toBe(false);
    expect(isSubgamePerfect(entryGame(3), threat)).toBe(true);
  });

  it('rewards burning the bridge', () => {
    expect(backwardInduction(riverGame(-2, false)).pays[1]).toBe(0);
    expect(backwardInduction(riverGame(-2, true)).pays[1]).toBe(5);
  });

  it('builds the published centipede and fits it', () => {
    expect(backwardInduction(centipede(4)).pays).toEqual([0.4, 0.1]);
    for (const n of [4, 6] as const) {
      expect(endings(n, Object.fromEntries(Array.from({ length: n }, (_, k) => [String(k), [0.5, 0.5]]))).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
      const best = bestFit(n);
      expect(best).toBeGreaterThan(0);
      expect(best).toBeLessThan(10);
      expect(fit(n, best)).toBeGreaterThan(fit(n, 0));
    }
  });

  it('leaves both sides of the last bet indifferent', () => {
    const { bluff, call, share } = lastBetAnswer(10, 5, 0.4);
    expect(share).toBeCloseTo(0.25, 12);
    expect(((1 - 0.4) * bluff) / ((1 - 0.4) * bluff + 0.4)).toBeCloseTo(share, 12);
    expect(lastBet(10, 5, 0.4, bluff, 0).caller).toBeCloseTo(lastBet(10, 5, 0.4, bluff, 1).caller, 12);
    expect(lastBet(10, 5, 0.4, 0, call).bettor).toBeCloseTo(lastBet(10, 5, 0.4, 1, call).bettor, 12);
    expect(lastBetAnswer(10, 10, 0.9).call).toBe(0);
  });
});

describe('the poker coach', () => {
  it('agrees with the value of the best reply at the start of a hand', () => {
    for (const rules of [KUHN, LEDUC]) {
      const policy = uniformPolicy(rules);
      const root = publicTree(rules).root;
      if (root.kind !== 'act') throw new Error('the first player acts first');
      const mean = [0, 1, 2].reduce((s, r) => s + Math.max(...worths(rules, policy, root, r)), 0) / 3;
      expect(mean).toBeCloseTo(exploit(rules, policy, 0).value, 10);
    }
  });

  it('costs nothing to play an equilibrium against an equilibrium', () => {
    const policy = kuhnEquilibrium(0.2);
    for (const n of publicTree(KUHN).nodes) {
      for (const r of [0, 1, 2]) {
        const w = worths(KUHN, policy, n, r);
        policy[n.id][r].forEach((p, a) => { if (p > 1e-9) expect(Math.max(...w) - w[a]).toBeLessThan(1e-9); });
      }
    }
  });

  it('accounts for every chip on average', () => {
    const policy = kuhnEquilibrium(0.2);
    const rng = makeRng(8);
    let won = 0;
    let given = 0;
    const hands = 40000;
    for (let i = 0; i < hands; i++) {
      let h = startHand(KUHN, policy, (i % 2) as 0 | 1, rng);
      while (h.result === null) h = act(KUHN, policy, h, h.node.kind === 'act' ? Math.floor(rng() * h.node.actions.length) : 0, rng);
      won += h.result;
      given += h.lost.reduce((s, l) => s + l.cost, 0);
    }
    // Over both seats the game is fair, so what is lost on average is what was given up.
    expect(given / hands).toBeGreaterThan(0.1);
    expect(Math.abs((won + given) / hands)).toBeLessThan(0.03);
    expect(policyValue(KUHN, policy)).toBeCloseTo(KUHN_VALUE, 12);
  });

  it('finishes Leduc hands against a trained strategy', () => {
    const solver = new RegretSolver(LEDUC, 'plus');
    solver.run(50);
    const rng = makeRng(4);
    for (let i = 0; i < 300; i++) {
      let h = startHand(LEDUC, solver.average(), (i % 2) as 0 | 1, rng);
      for (let k = 0; h.result === null && k < 9; k++) h = act(LEDUC, solver.average(), h, k % 2, rng);
      expect(h.result).not.toBeNull();
      expect(h.lost.every((l) => Number.isFinite(l.cost))).toBe(true);
    }
  });
});
