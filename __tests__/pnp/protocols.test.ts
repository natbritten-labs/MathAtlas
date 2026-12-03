import { describe, expect, it } from 'vitest';
import { assignmentFromIndex, countSolutions, isSatisfied, mulberry32, randomKCnf } from '@/lib/complexity/cnf';
import { interpolate, polyDegree } from '@/lib/pnp/field';
import { degrees, findColouring, findIsomorphism, isProperColouring, permuteGraph, type Graph } from '@/lib/pnp/graphs';
import {
  SUM_CHECK_FIELDS, arithmetise, badEdges, bluffSurvival, cheatSurvival, colourPairIndex, commit, countModP,
  evalArith, fitToClaim, gniAnswer, gniChallenge, gniMatchings, gniPair, gniRound, graphKey, opens,
  plantedColourable, proverEvaluations, proverMessage, roundEvaluations, roundPolynomial, roundValueAt,
  roundsToCatch, runSumCheck, soundnessBound, sumCheckFinal, sumCheckRound, valuesAt, verifierOperations,
  zkChallenge, zkCommit, zkOpen, zkRound, zkSimulate, zkSimulatorAttempt, zkVerify,
  type GniProverKind, type SumCheckStrategy,
} from '@/lib/pnp/protocols';

function permutations(n: number): number[][] {
  if (n === 0) return [[]];
  return permutations(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)]));
}

/** Every relabelling of g, as a histogram over labelled graphs. */
function relabellingHistogram(g: Graph): Map<string, number> {
  const out = new Map<string, number>();
  for (const perm of permutations(g.n)) {
    const key = graphKey(permuteGraph(g, perm));
    out.set(key, (out.get(key) ?? 0) + 1);
  }
  return out;
}

describe('graph non-isomorphism protocol', () => {
  it('uses pairs that are what they claim to be', () => {
    const different = gniPair('different');
    expect(different.g0.edges.length).not.toBe(different.g1.edges.length);
    const deg = gniPair('degrees');
    expect([...degrees(deg.g0)].sort()).toEqual([...degrees(deg.g1)].sort());
    expect(findIsomorphism(deg.g0, deg.g1)).toBeNull();
    const iso = gniPair('isomorphic');
    expect(findIsomorphism(iso.g0, iso.g1)).not.toBeNull();
    expect(graphKey(iso.g0)).not.toBe(graphKey(iso.g1));
  });

  it('lets the honest prover answer every one of 500 rounds on non-isomorphic pairs', () => {
    for (const kind of ['different', 'degrees'] as const) {
      const { g0, g1 } = gniPair(kind);
      const rng = mulberry32(kind === 'different' ? 3 : 4);
      let coins = 0;
      for (let t = 0; t < 500; t++) {
        const round = gniRound('search', g0, g1, rng);
        expect(round.correct).toBe(true);
        coins += round.coin;
        const [m0, m1] = gniMatchings(g0, g1, round.h);
        expect(m0 === null).toBe(round.coin === 1);
        expect(m1 === null).toBe(round.coin === 0);
      }
      expect(coins).toBeGreaterThan(200);
      expect(coins).toBeLessThan(300);
    }
  });

  it('gives every prover strategy 50% ± 5% over 4,000 rounds on an isomorphic pair', () => {
    const { g0, g1 } = gniPair('isomorphic');
    const kinds: GniProverKind[] = ['search', 'guess', 'always-one', 'peek'];
    kinds.forEach((kind, i) => {
      const rng = mulberry32(100 + i);
      let right = 0;
      for (let t = 0; t < 4000; t++) if (gniRound(kind, g0, g1, rng).correct) right++;
      expect(right / 4000).toBeGreaterThan(0.45);
      expect(right / 4000).toBeLessThan(0.55);
    });
    // Unlimited power finds a matching to both graphs, so it learns nothing about the coin.
    const challenge = gniChallenge(g0, g1, mulberry32(9));
    expect(gniMatchings(g0, g1, challenge.h).every((m) => m !== null)).toBe(true);
  });

  it('shows the prover exactly the same distribution for both coins when the graphs are isomorphic', () => {
    // 5 vertices: a path with a pendant triangle, and a relabelling of it. All 120 scrambles of each.
    const g0: Graph = { n: 5, edges: [[0, 1], [1, 2], [2, 3], [2, 4], [3, 4]] };
    const g1 = permuteGraph(g0, [3, 0, 4, 1, 2]);
    const h0 = relabellingHistogram(g0);
    const h1 = relabellingHistogram(g1);
    expect(h0.size).toBeGreaterThan(1);
    expect([...h0.entries()].sort()).toEqual([...h1.entries()].sort());
    // For a non-isomorphic graph with the same degrees, the two sets of scrambles never meet.
    const other: Graph = { n: 5, edges: [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4]] };
    const pathPlus: Graph = { n: 5, edges: [[0, 1], [1, 2], [0, 2], [3, 4], [2, 3]] };
    const a = relabellingHistogram(other);
    const b = relabellingHistogram(pathPlus);
    for (const key of a.keys()) expect(b.has(key)).toBe(false);
  });

  it('halves a bluffer’s chances every round', () => {
    expect(bluffSurvival(0)).toBe(1);
    expect(bluffSurvival(10)).toBe(1 / 1024);
    // On an isomorphic pair even exhaustive search gets through three rounds in a row about one time in eight.
    const { g0, g1 } = gniPair('isomorphic');
    const rng = mulberry32(77);
    let survived = 0;
    for (let t = 0; t < 2000; t++) {
      let ok = true;
      for (let k = 0; k < 3 && ok; k++) ok = gniRound('search', g0, g1, rng).correct;
      if (ok) survived++;
    }
    expect(Math.abs(survived / 2000 - bluffSurvival(3))).toBeLessThan(0.03);
    expect(gniAnswer('always-one', g0, g1, g0, rng)).toBe(1);
  });
});

describe('arithmetisation', () => {
  it('agrees with the formula at every 0/1 point and counts its solutions', () => {
    const rng = mulberry32(21);
    for (let t = 0; t < 40; t++) {
      const n = 4 + (t % 3);
      const formula = randomKCnf(n, 3 + (t % 4), 3, rng);
      const p = SUM_CHECK_FIELDS[t % SUM_CHECK_FIELDS.length];
      const a = arithmetise(formula, p);
      for (let index = 0; index < 2 ** n; index++) {
        const assignment = assignmentFromIndex(n, index);
        expect(evalArith(a, assignment.slice(1).map(Number))).toBe(isSatisfied(formula, assignment) ? 1 : 0);
      }
      expect(countModP(a)).toBe(countSolutions(formula) % p);
    }
  });

  it('reports the largest number of clauses any variable appears in as the degree', () => {
    const a = arithmetise({ n: 4, clauses: [[1, 2, 3], [-1, 2, 4], [1, -3, -4]] }, 11);
    expect(a.d).toBe(3);
    expect(() => arithmetise({ n: 3, clauses: [[1, -1, 2]] }, 11)).toThrow();
    expect(() => arithmetise({ n: 3, clauses: Array.from({ length: 7 }, () => [1, 2, 3]) }, 7)).toThrow();
  });

  it('gives round polynomials of degree at most d', () => {
    const rng = mulberry32(8);
    for (let t = 0; t < 25; t++) {
      const p = [11, 101, 10007][t % 3];
      const a = arithmetise(randomKCnf(5, 5, 3, rng), p);
      const prefix = Array.from({ length: t % 5 }, () => Math.floor(rng() * p));
      const values = roundPolynomial(a, prefix);
      expect(values).toHaveLength(a.d + 1);
      expect(polyDegree(interpolate(values.map((v, i) => [i, v] as const), p))).toBeLessThanOrEqual(a.d);
      // The d + 1 values predict the polynomial everywhere else.
      for (let s = 0; s < 6; s++) {
        const x = Math.floor(rng() * p);
        expect(valuesAt(values, x, p)).toBe(roundValueAt(a, prefix, x));
      }
    }
  });
});

describe('sum-check', () => {
  it('accepts the honest prover on 200 random formulas and fields', () => {
    const rng = mulberry32(2024);
    for (let t = 0; t < 200; t++) {
      const n = 4 + (t % 3);
      const p = SUM_CHECK_FIELDS[t % SUM_CHECK_FIELDS.length];
      const a = arithmetise(randomKCnf(n, 3 + (t % 4), 3, rng), p);
      const result = runSumCheck(a, countModP(a), 'honest', rng);
      expect(result.accepted).toBe(true);
      expect(result.rejectedAt).toBeNull();
      expect(result.rounds).toHaveLength(n);
      expect(result.point).toHaveLength(n);
      // The last claim is P at the verifier's random point.
      expect(result.rounds[n - 1].nextClaim).toBe(evalArith(a, result.point));
      expect(result.finalValue).toBe(evalArith(a, result.point));
      result.rounds.forEach((round, i) => {
        expect(round.sumOk).toBe(true);
        expect(round.values).toEqual(roundPolynomial(a, result.point.slice(0, i)));
      });
    }
  });

  it('rejects a wrong count from a prover who then tells the truth', () => {
    const a = arithmetise(randomKCnf(5, 5, 3, mulberry32(1)), 101);
    const truth = roundPolynomial(a, []);
    const round = sumCheckRound(a, (countModP(a) + 1) % 101, truth, 5);
    expect(round.sumOk).toBe(false);
    expect(round.r).toBeNull();
    expect(sumCheckFinal(a, [1, 2, 3, 4, 5], evalArith(a, [1, 2, 3, 4, 5])).ok).toBe(true);
  });

  it('fits a polynomial to a claim by changing one value, leaving d agreements', () => {
    const a = arithmetise(randomKCnf(5, 5, 3, mulberry32(6)), 101);
    const truth = roundPolynomial(a, []);
    const fake = fitToClaim(truth, (countModP(a) + 3) % 101, 101);
    expect((fake[0] + fake[1]) % 101).toBe((countModP(a) + 3) % 101);
    let agree = 0;
    for (let x = 0; x < 101; x++) if (valuesAt(fake, x, 101) === valuesAt(truth, x, 101)) agree++;
    expect(agree).toBe(a.d);
    expect(fitToClaim(truth, countModP(a), 101)).toEqual(truth);
  });

  it('catches every cheating strategy except with frequency at most n·d/p, and p = 7 lets some through', () => {
    const strategies: SumCheckStrategy[] = ['lie-once', 'consistent', 'random'];
    const trials = 1500;
    for (const p of [7, 11, 101]) {
      const a = arithmetise(randomKCnf(4, 4, 3, mulberry32(50 + p)), p);
      const truth = countModP(a);
      const bound = soundnessBound(a);
      expect(bound).toBe(Math.min(1, (a.n * a.d) / p));
      strategies.forEach((strategy, i) => {
        const rng = mulberry32(1000 * p + i);
        let accepted = 0;
        for (let t = 0; t < trials; t++) {
          const lie = (truth + 1 + Math.floor(rng() * (p - 1))) % p;
          if (runSumCheck(a, lie, strategy, rng).accepted) accepted++;
        }
        const rate = accepted / trials;
        expect(rate).toBeLessThanOrEqual(bound + 3 * Math.sqrt(0.25 / trials));
        if (p === 7) expect(rate).toBeGreaterThan(0.05);
        if (p === 101 && strategy === 'consistent') {
          // The best of the three comes close to the bound: 1 − (1 − d/p)^n.
          const exact = 1 - (1 - a.d / p) ** a.n;
          expect(Math.abs(rate - exact)).toBeLessThan(0.035);
        }
      });
    }
  });

  it('makes the cheating strategies behave as described', () => {
    const a = arithmetise(randomKCnf(5, 5, 3, mulberry32(31)), 10007);
    const lie = (countModP(a) + 1) % 10007;
    const rng = mulberry32(5);
    // One false round and then the truth: caught by the sum check of round 2.
    expect(runSumCheck(a, lie, 'lie-once', rng).rejectedAt).toBe(1);
    // Consistent to the end: every sum check passes and only the verifier's own evaluation catches it.
    const consistent = runSumCheck(a, lie, 'consistent', rng);
    expect(consistent.rounds.every((r) => r.sumOk)).toBe(true);
    expect(consistent.rejectedAt).toBe(a.n);
    expect(runSumCheck(a, lie, 'random', rng).rejectedAt).toBe(a.n);
    expect(proverMessage('lie-once', a, [3], 17, rng)).toEqual(roundPolynomial(a, [3]));
  });

  it('costs the verifier work linear in n and the prover at least 2ⁿ evaluations', () => {
    const rng = mulberry32(12);
    const costs = [4, 5, 6].map((n) => {
      // Every variable in exactly three clauses, so d is the same for each n.
      const clauses = Array.from({ length: n }, (_, i) => [1 + i, 1 + ((i + 1) % n), -(1 + ((i + 2) % n))]);
      const a = arithmetise({ n, clauses }, 101);
      expect(a.d).toBe(3);
      expect(proverEvaluations(a)).toBeGreaterThanOrEqual(2 ** n);
      let total = 0;
      for (let i = 0; i < n; i++) total += roundEvaluations(a, i);
      expect(total).toBe(proverEvaluations(a));
      expect(runSumCheck(a, countModP(a), 'honest', rng).accepted).toBe(true);
      return verifierOperations(a);
    });
    expect(costs[1] - costs[0]).toBe(costs[2] - costs[1]);
    expect(costs[2]).toBeLessThan(400);
  });
});

describe('zero knowledge for 3-colouring', () => {
  const setup = (seed: number, n = 10, m = 15) => plantedColourable(n, m, mulberry32(seed));

  it('builds graphs with the planted colouring', () => {
    for (let seed = 0; seed < 30; seed++) {
      const { graph, colouring } = setup(seed, 8 + (seed % 5), 12 + (seed % 6));
      expect(isProperColouring(graph, colouring)).toBe(true);
      expect(graph.edges).toHaveLength(12 + (seed % 6));
      expect(Math.min(...degrees(graph))).toBeGreaterThanOrEqual(1);
      expect(findColouring(graph, 3)).not.toBeNull();
    }
  });

  it('opens commitments correctly and rejects a tampered opening', () => {
    const rng = mulberry32(4);
    for (let t = 0; t < 300; t++) {
      const value = Math.floor(rng() * 3);
      const nonce = Math.floor(rng() * 4294967296);
      const digest = commit(value, nonce);
      expect(digest).toMatch(/^[0-9a-f]{8}$/);
      expect(opens(digest, value, nonce)).toBe(true);
      expect(opens(digest, (value + 1) % 3, nonce)).toBe(false);
      expect(opens(digest, (value + 2) % 3, nonce)).toBe(false);
      expect(opens(digest, value, (nonce + 1) >>> 0)).toBe(false);
    }
    // A prover caught on a bad edge who announces a different colour fails the digest check instead.
    const { graph, colouring } = setup(2);
    const bad = [...colouring];
    const [u, v] = graph.edges[0];
    bad[u] = bad[v];
    const commitment = zkCommit(bad, rng);
    const honest = zkOpen(commitment, graph.edges[0]);
    expect(zkVerify(commitment.digests, honest)).toBe('same-colour');
    expect(zkVerify(commitment.digests, { ...honest, colourU: (honest.colourU + 1) % 3 })).toBe('bad-opening');
  });

  it('always accepts the honest prover over 2,000 rounds, and shows a uniform colour pair', () => {
    const { graph, colouring } = setup(7);
    const rng = mulberry32(70);
    const pairs = new Array<number>(6).fill(0);
    for (let t = 0; t < 2000; t++) {
      const round = zkRound(graph, colouring, rng);
      expect(round.verdict).toBe('accept');
      pairs[colourPairIndex(round.opening.colourU, round.opening.colourV)]++;
    }
    for (const count of pairs) expect(Math.abs(count / 2000 - 1 / 6)).toBeLessThan(0.035);
  });

  it('catches a colouring with b bad edges at rate b/|E|', () => {
    const { graph, colouring } = setup(11);
    const rng = mulberry32(110);
    let cheat = [...colouring];
    for (let v = 0; v < graph.n && badEdges(graph, cheat).length === 0; v++) {
      const neighbour = graph.edges.find(([a, b]) => a === v || b === v)!;
      cheat = [...colouring];
      cheat[v] = colouring[neighbour[0] === v ? neighbour[1] : neighbour[0]];
    }
    const b = badEdges(graph, cheat).length;
    expect(b).toBeGreaterThanOrEqual(1);
    expect(badEdges(graph, colouring)).toEqual([]);
    const trials = 6000;
    let caught = 0;
    for (let t = 0; t < trials; t++) if (zkRound(graph, cheat, rng).verdict !== 'accept') caught++;
    const rate = b / graph.edges.length;
    expect(Math.abs(caught / trials - rate)).toBeLessThan(3 * Math.sqrt((rate * (1 - rate)) / trials));
    expect(cheatSurvival(b, graph.edges.length, 1)).toBeCloseTo(1 - rate, 12);
    const k = roundsToCatch(b, graph.edges.length, 0.99);
    expect(cheatSurvival(b, graph.edges.length, k)).toBeLessThanOrEqual(0.01);
    expect(cheatSurvival(b, graph.edges.length, k - 1)).toBeGreaterThan(0.01);
    expect(roundsToCatch(0, 15, 0.99)).toBe(Infinity);
  });

  it('lets a simulator with no colouring produce the same view, in |E| attempts on average', () => {
    const { graph, colouring } = setup(5, 8, 10);
    const edges = graph.edges.length;
    const samples = 12000;
    const cells = edges * 6;
    const real = new Array<number>(cells).fill(0);
    const fake = new Array<number>(cells).fill(0);
    const rng = mulberry32(55);
    let attempts = 0;
    for (let t = 0; t < samples; t++) {
      const r = zkRound(graph, colouring, rng);
      real[r.edgeIndex * 6 + colourPairIndex(r.opening.colourU, r.opening.colourV)]++;
      const s = zkSimulate(graph, rng);
      expect(s.round.verdict).toBe('accept');
      fake[s.round.edgeIndex * 6 + colourPairIndex(s.round.opening.colourU, s.round.opening.colourV)]++;
      attempts += s.attempts;
    }
    let variation = 0;
    let chi = 0;
    for (let c = 0; c < cells; c++) {
      variation += Math.abs(real[c] - fake[c]) / samples / 2;
      chi += (fake[c] - samples / cells) ** 2 / (samples / cells);
      chi += (real[c] - samples / cells) ** 2 / (samples / cells);
    }
    expect(variation).toBeLessThan(0.06);
    // Both are uniform over (edge, colour pair): two chi-squared statistics with 59 degrees of freedom each.
    expect(chi).toBeLessThan(2 * 59 + 4 * Math.sqrt(4 * 59));
    expect(Math.abs(attempts / samples - edges) / edges).toBeLessThan(0.04);
  });

  it('has the simulator fill only the two boxes it bets on', () => {
    const { graph } = setup(3);
    const rng = mulberry32(33);
    for (let t = 0; t < 200; t++) {
      const attempt = zkSimulatorAttempt(graph, rng);
      const [u, v] = graph.edges[attempt.guess];
      attempt.commitment.colours.forEach((c, w) => expect(c >= 0).toBe(w === u || w === v));
      expect(attempt.commitment.colours[u]).not.toBe(attempt.commitment.colours[v]);
      const verdict = zkChallenge(graph, attempt.commitment, attempt.edgeIndex).verdict;
      expect(verdict === 'accept').toBe(attempt.kept);
    }
  });
});
