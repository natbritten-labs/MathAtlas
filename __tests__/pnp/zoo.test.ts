import { describe, expect, it } from 'vitest';
import { bruteForceSolve, isSatisfied, mulberry32, randomKCnf } from '@/lib/complexity/cnf';
import {
  PETERSEN, cycleGraph, degrees, findIsomorphism, isIsomorphism, permuteGraph, randomGraph, randomPermutation,
  type Graph,
} from '@/lib/pnp/graphs';
import {
  CLASSES, CUBE, HYPOTHESES, INCLUSIONS, NODE_ACTIVE, NODE_UNVISITED, PRISM, QbfSearch, RULES, SEPARATIONS,
  TWO_TRIANGLES, WAGNER, alternatingPrefix, bestMove, classifyPrefix, className, closeUnder, colourHistogram,
  compareByRefinement, evaluateQbf, gameValue, graphPair, isRegular, prefixBlocks, randomQbf, randomRegularGraph,
  refine, searchIsomorphism, switchEdges,
  type ClassId, type PairKind, type Qbf, type Quantifier,
} from '@/lib/pnp/zoo';

const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b);

describe('colour refinement', () => {
  it('gives a graph and any relabelling of it the same stable histogram', () => {
    const rng = mulberry32(11);
    for (let t = 0; t < 30; t++) {
      const g = randomGraph(6 + (t % 6), 0.25 + 0.05 * (t % 8), rng);
      const h = permuteGraph(g, randomPermutation(g.n, rng));
      const result = compareByRefinement(g, h);
      expect(result.verdict).not.toBe('different');
      expect(result.splitRound).toBeNull();
      const { rounds, classes } = result.refinement;
      rounds.forEach(([a, b], r) => expect(colourHistogram(a, classes[r])).toEqual(colourHistogram(b, classes[r])));
      // Colours of the two graphs can be compared with each other and with a run on one graph alone.
      const alone = refine([g]);
      expect(alone.classes).toEqual(classes);
      if (result.verdict === 'matched') expect(isIsomorphism(g, h, result.map!)).toBe(true);
    }
  });

  it('only ever splits classes, and stops at a stable colouring', () => {
    const rng = mulberry32(5);
    for (let t = 0; t < 20; t++) {
      const g = randomGraph(10, 0.35, rng);
      const { rounds, classes } = refine([g]);
      for (let r = 1; r < rounds.length; r++) {
        expect(classes[r]).toBeGreaterThan(classes[r - 1]);
        // Vertices that differ at round r − 1 still differ at round r.
        for (let u = 0; u < g.n; u++) {
          for (let v = 0; v < g.n; v++) {
            if (rounds[r - 1][0][u] !== rounds[r - 1][0][v]) expect(rounds[r][0][u]).not.toBe(rounds[r][0][v]);
          }
        }
      }
      // Stable: refining the last colouring again changes nothing.
      const last = rounds[rounds.length - 1];
      expect(refine([g], last).rounds).toHaveLength(1);
    }
  });

  it('certifies non-isomorphism only for graphs that really differ', () => {
    const rng = mulberry32(21);
    let certified = 0;
    for (let t = 0; t < 60; t++) {
      const g = randomGraph(8, 0.4, rng);
      const h = t % 2 ? randomGraph(8, 0.4, rng) : permuteGraph(switchEdges(g, rng, 6), randomPermutation(8, rng));
      const result = compareByRefinement(g, h);
      if (result.verdict === 'different') {
        certified++;
        expect(findIsomorphism(g, h)).toBeNull();
      }
      if (result.verdict === 'matched') expect(isIsomorphism(g, h, result.map!)).toBe(true);
    }
    expect(certified).toBeGreaterThan(10);
  });

  it('is blind on regular graphs: the hexagon and two triangles look the same', () => {
    const result = compareByRefinement(cycleGraph(6), TWO_TRIANGLES);
    expect(result.verdict).toBe('undecided');
    expect(result.refinement.rounds).toHaveLength(1);
    expect(result.refinement.classes).toEqual([1]);
    expect(findIsomorphism(cycleGraph(6), TWO_TRIANGLES)).toBeNull();
    for (const [g, h] of [[CUBE, WAGNER], [PETERSEN, PRISM]] as Array<[Graph, Graph]>) {
      expect(isRegular(g) && isRegular(h)).toBe(true);
      expect(compareByRefinement(g, h).verdict).toBe('undecided');
      expect(findIsomorphism(g, h)).toBeNull();
    }
  });
});

describe('individualisation–refinement', () => {
  it('finds an isomorphism exactly when the exhaustive solver does', () => {
    const rng = mulberry32(3);
    let yes = 0;
    let no = 0;
    for (let t = 0; t < 60; t++) {
      let g: Graph;
      let h: Graph;
      if (t % 3 === 0) {
        // Regular graphs, where refinement alone says nothing.
        g = randomRegularGraph(8, 3, rng);
        h = t % 2 ? randomRegularGraph(8, 3, rng) : permuteGraph(g, randomPermutation(8, rng));
      } else if (t % 3 === 1) {
        g = randomGraph(8, 0.4, rng);
        h = permuteGraph(t % 2 ? g : switchEdges(g, rng, 4), randomPermutation(8, rng));
      } else {
        g = randomGraph(7, 0.5, rng);
        h = randomGraph(7, 0.5, rng);
      }
      const search = searchIsomorphism(g, h);
      const reference = findIsomorphism(g, h);
      expect(search.map !== null).toBe(reference !== null);
      if (search.map) {
        expect(isIsomorphism(g, h, search.map)).toBe(true);
        yes++;
      } else no++;
      expect(search.nodes[0].depth).toBe(0);
      expect(search.nodes[0].comparison.verdict).toBe(compareByRefinement(g, h).verdict);
    }
    expect(yes).toBeGreaterThan(10);
    expect(no).toBeGreaterThan(10);
  });

  it('needs to branch on the symmetric pairs, and settles them', () => {
    const hexagon = searchIsomorphism(cycleGraph(6), TWO_TRIANGLES);
    expect(hexagon.map).toBeNull();
    // The root, then one failed attempt for each of the six places vertex 0 could go.
    expect(hexagon.nodes).toHaveLength(7);
    expect(searchIsomorphism(CUBE, WAGNER).map).toBeNull();
    expect(searchIsomorphism(PETERSEN, PRISM).map).toBeNull();
    const scrambled = permuteGraph(PETERSEN, randomPermutation(10, mulberry32(8)));
    const found = searchIsomorphism(PETERSEN, scrambled);
    expect(found.map && isIsomorphism(PETERSEN, scrambled, found.map)).toBe(true);
    expect(found.nodes.length).toBeGreaterThan(1);
  });

  it('builds the demo pairs it promises', () => {
    const kinds: PairKind[] = ['copy', 'degrees', 'hexagon', 'cubic', 'petersen', 'petersen-copy'];
    for (const kind of kinds) {
      for (let index = 0; index < 4; index++) {
        const { g, h, isomorphic } = graphPair(kind, index, mulberry32(1000 + index));
        expect(g.n).toBe(h.n);
        expect(g.n).toBeLessThanOrEqual(12);
        expect(isomorphic).toBe(kind === 'copy' || kind === 'petersen-copy');
        expect(sorted(degrees(g))).toEqual(sorted(degrees(h)));
        if (kind === 'cubic' || kind === 'petersen') {
          expect(degrees(g).every((d) => d === 3) && degrees(h).every((d) => d === 3)).toBe(true);
        }
        expect(searchIsomorphism(g, h).map !== null).toBe(isomorphic);
        if (kind === 'copy' && index === 0) expect(compareByRefinement(g, h).verdict).toBe('matched');
      }
    }
  });

  it('switching edges keeps every degree; random regular graphs are regular', () => {
    const rng = mulberry32(9);
    for (let t = 0; t < 20; t++) {
      const g = randomGraph(9, 0.4, rng);
      expect(degrees(switchEdges(g, rng, 30))).toEqual(degrees(g));
      const r = randomRegularGraph(10, 3, rng);
      expect(r.edges).toHaveLength(15);
      expect(isRegular(r)).toBe(true);
    }
  });
});

/** Minimax straight from the definition, over the whole truth table. */
function minimax(qbf: Qbf, values: boolean[] = []): boolean {
  if (values.length === qbf.formula.n) return isSatisfied(qbf.formula, [false, ...values]);
  const results = [false, true].map((b) => minimax(qbf, [...values, b]));
  return qbf.prefix[values.length] === 'E' ? results.some(Boolean) : results.every(Boolean);
}

function randomPrefix(n: number, rng: () => number): Quantifier[] {
  return Array.from({ length: n }, () => (rng() < 0.5 ? 'E' : 'A'));
}

describe('quantified Boolean formulas', () => {
  it('the depth-first evaluator agrees with brute-force minimax on 200 random formulas', () => {
    const rng = mulberry32(17);
    let trueCount = 0;
    for (let t = 0; t < 200; t++) {
      const n = 3 + (t % 4);
      const qbf: Qbf = { prefix: randomPrefix(n, rng), formula: randomKCnf(n, 2 + (t % 7), 3, rng) };
      const want = minimax(qbf);
      if (want) trueCount++;
      expect(evaluateQbf(qbf, true).value).toBe(want);
      expect(evaluateQbf(qbf, false).value).toBe(want);
      expect(gameValue(qbf)).toBe(want);
    }
    expect(trueCount).toBeGreaterThan(30);
    expect(trueCount).toBeLessThan(170);
  });

  it('with only ∃ quantifiers it is satisfiability', () => {
    const rng = mulberry32(23);
    for (let t = 0; t < 60; t++) {
      const n = 4 + (t % 3);
      const formula = randomKCnf(n, 4 + (t % 30), 3, rng);
      const qbf: Qbf = { prefix: alternatingPrefix(n, 0, 'E'), formula };
      expect(evaluateQbf(qbf).value).toBe(bruteForceSolve(formula).solution !== null);
    }
  });

  it('uses a stack no deeper than n while visiting up to 2ⁿ⁺¹ − 1 nodes', () => {
    const rng = mulberry32(29);
    for (let t = 0; t < 40; t++) {
      const n = 3 + (t % 4);
      const qbf: Qbf = { prefix: randomPrefix(n, rng), formula: randomKCnf(n, 6, 3, rng) };
      const full = evaluateQbf(qbf, false);
      expect(full.nodes).toBe(2 ** (n + 1) - 1);
      expect(full.maxDepth).toBe(n);
      const pruned = evaluateQbf(qbf, true);
      expect(pruned.nodes).toBeLessThanOrEqual(full.nodes);
      expect(pruned.maxDepth).toBeLessThanOrEqual(n);
      // Step by step: one node per step, the stack is a path from the root, and it never exceeds n + 1 nodes.
      const search = new QbfSearch(qbf, true);
      let steps = 0;
      while (search.step()) {
        steps++;
        expect(search.nodes).toBe(steps);
        const stack = search.stack;
        expect(stack.length).toBeLessThanOrEqual(n + 1);
        stack.forEach((index, i) => expect(i === 0 ? index : index >> 1).toBe(i === 0 ? 1 : stack[i - 1]));
        expect(search.depth).toBe(stack.length - 1);
      }
      expect(search.done).toBe(true);
      expect(steps).toBe(pruned.nodes);
      expect(search.status[1]).not.toBe(NODE_ACTIVE);
      expect([...search.status].filter((s) => s !== NODE_UNVISITED)).toHaveLength(pruned.nodes);
      expect([...search.status].includes(NODE_ACTIVE)).toBe(false);
    }
  });

  it('the perfect player never loses a winnable position', () => {
    const rng = mulberry32(31);
    for (let t = 0; t < 60; t++) {
      const n = 4 + (t % 3);
      const qbf: Qbf = { prefix: randomPrefix(n, rng), formula: randomKCnf(n, 5 + (t % 5), 3, rng) };
      // Every position of the game.
      const visit = (values: boolean[]) => {
        if (values.length === n) return;
        const exists = qbf.prefix[values.length] === 'E';
        const { move, winning } = bestMove(qbf, values);
        // The mover wins from here exactly when the game value is on their side.
        expect(winning).toBe(minimax(qbf, values) === exists);
        if (winning) expect(minimax(qbf, [...values, move])).toBe(exists);
        visit([...values, false]);
        visit([...values, true]);
      };
      visit([]);
    }
  });

  it('names the class of a prefix by its blocks', () => {
    expect(classifyPrefix(['E', 'E', 'E']).name).toBe('NP');
    expect(classifyPrefix(['A', 'A']).name).toBe('co-NP');
    expect(classifyPrefix(['E', 'A', 'A']).name).toBe('Σ₂');
    expect(classifyPrefix(['A', 'E', 'A', 'E']).name).toBe('Π₄');
    for (let n = 4; n <= 6; n++) {
      for (let k = 0; k < n; k++) {
        for (const first of ['E', 'A'] as const) {
          const prefix = alternatingPrefix(n, k, first);
          expect(prefix).toHaveLength(n);
          expect(prefix[0]).toBe(first);
          expect(prefixBlocks(prefix)).toBe(k + 1);
        }
      }
    }
  });

  it('random games are won by each side about half the time', () => {
    const rng = mulberry32(37);
    let existsWins = 0;
    for (let t = 0; t < 60; t++) {
      const qbf = randomQbf(alternatingPrefix(5, 4, 'E'), 8, rng);
      expect(qbf.formula.n).toBe(5);
      expect(qbf.formula.clauses).toHaveLength(8);
      if (gameValue(qbf)) existsWins++;
    }
    expect(existsWins).toBeGreaterThan(15);
    expect(existsWins).toBeLessThan(45);
  });
});

describe('the class zoo', () => {
  const ids = CLASSES.map((c) => c.id);
  const groupOf = (groups: ClassId[][], id: ClassId) => groups.find((g) => g.includes(id))!;

  it('has consistent data', () => {
    expect(new Set(ids).size).toBe(ids.length);
    for (const { sub, sup } of INCLUSIONS) expect(ids.includes(sub) && ids.includes(sup) && sub !== sup).toBe(true);
    for (const c of CLASSES) {
      if (c.complement) expect(CLASSES.find((d) => d.id === c.complement)!.complement).toBe(c.id);
    }
    for (const rule of RULES) {
      for (const [sub, sup] of [...rule.premises, ...rule.conclusions]) expect(ids.includes(sub) && ids.includes(sup)).toBe(true);
    }
    expect(className('NPcoNP')).toBe('NP ∩ co-NP');
  });

  it('with no hypothesis nothing merges and nothing new is derived', () => {
    const base = closeUnder([]);
    // Acyclic: no two classes are forced equal by the proved inclusions.
    expect(base.groups).toHaveLength(ids.length);
    expect(base.derived).toHaveLength(0);
    expect(base.contradiction).toBeNull();
    expect(base.includes('L', 'EXPSPACE')).toBe(true);
    expect(base.includes('NP', 'P')).toBe(false);
    expect(base.includes('NP', 'BPP')).toBe(false);
    expect(base.includes('BPP', 'NP')).toBe(false);
    expect(base.includes('NP', 'BQP')).toBe(false);
    expect(base.includes('BQP', 'PH')).toBe(false);
    expect(base.explain('P', 'NP')!.map((f) => f.sup)).toHaveLength(2);
    expect(base.explain('NP', 'P')).toBeNull();
  });

  it('every proved separation is between comparable classes', () => {
    const base = closeUnder([]);
    for (const s of SEPARATIONS) {
      expect(base.includes(s.smaller, s.larger)).toBe(true);
      expect(base.includes(s.larger, s.smaller)).toBe(false);
    }
  });

  it('P = NP collapses the hierarchy to P, and no further', () => {
    const c = closeUnder(['P=NP']);
    expect(c.contradiction).toBeNull();
    const p = groupOf(c.groups, 'P');
    for (const id of ['NP', 'coNP', 'NPcoNP', 'RP', 'BPP', 'Sigma2', 'Pi2', 'PH'] as ClassId[]) expect(p).toContain(id);
    for (const id of ['L', 'NL', 'BQP', 'PSPACE', 'EXP', 'NEXP', 'EXPSPACE'] as ClassId[]) expect(p).not.toContain(id);
    expect(groupOf(c.groups, 'EXP')).toEqual(['EXP', 'NEXP']);
    // The collapse is derived, not assumed: a chain of facts leads from PH down to P.
    const chain = c.explain('PH', 'P')!;
    expect(chain[0].sub).toBe('PH');
    expect(chain[chain.length - 1].sup).toBe('P');
    chain.forEach((fact, i) => i > 0 && expect(fact.sub).toBe(chain[i - 1].sup));
    expect(c.derived.some((f) => f.source === 'theorem' && f.sub === 'PH' && f.sup === 'NP')).toBe(true);
    expect(c.derived.some((f) => f.source === 'complement' && f.sub === 'coNP' && f.sup === 'P')).toBe(true);
  });

  it('NP = co-NP collapses the hierarchy to NP but leaves P alone', () => {
    const c = closeUnder(['NP=coNP']);
    expect(sorted(groupOf(c.groups, 'NP').map((id) => ids.indexOf(id)))).toEqual(
      sorted((['NPcoNP', 'NP', 'coNP', 'Sigma2', 'Pi2', 'PH'] as ClassId[]).map((id) => ids.indexOf(id))),
    );
    expect(groupOf(c.groups, 'P')).toEqual(['P']);
    expect(c.includes('BPP', 'NPcoNP')).toBe(true);
  });

  it('P = PSPACE merges everything from P to PSPACE', () => {
    const c = closeUnder(['P=PSPACE']);
    expect(c.contradiction).toBeNull();
    const p = groupOf(c.groups, 'P');
    for (const id of ['RP', 'NPcoNP', 'NP', 'coNP', 'BPP', 'BQP', 'Sigma2', 'Pi2', 'PH', 'PSPACE'] as ClassId[]) {
      expect(p).toContain(id);
    }
    expect(p).not.toContain('NL');
    expect(p).not.toContain('EXP');
  });

  it('NP ⊆ BPP collapses the hierarchy to its second level and makes NP = RP', () => {
    const c = closeUnder(['NP⊆BPP']);
    expect(c.contradiction).toBeNull();
    expect(groupOf(c.groups, 'PH')).toEqual(['Sigma2', 'Pi2', 'PH']);
    expect(groupOf(c.groups, 'NP')).toEqual(['RP', 'NP']);
    expect(c.includes('coNP', 'BPP')).toBe(true);
    expect(groupOf(c.groups, 'P')).toEqual(['P']);
  });

  it('P = BPP and NP ⊆ BQP force little', () => {
    expect(groupOf(closeUnder(['P=BPP']).groups, 'P')).toEqual(['P', 'RP', 'BPP']);
    const q = closeUnder(['NP⊆BQP']);
    expect(q.groups).toHaveLength(ids.length);
    expect(q.includes('coNP', 'BQP')).toBe(true);
    expect(q.contradiction).toBeNull();
  });

  it('refuses hypotheses that contradict a hierarchy theorem', () => {
    const c = closeUnder(['P=EXP']);
    expect(c.contradiction!.separation.smaller).toBe('P');
    expect(c.contradiction!.separation.larger).toBe('EXP');
    expect(c.contradiction!.separation.theorem).toContain('time hierarchy theorem');
    expect(c.contradiction!.chain.map((f) => f.source)).toEqual(['hypothesis']);
    // Two hypotheses that are each open can be contradictory together.
    expect(closeUnder(['L=P']).contradiction).toBeNull();
    const both = closeUnder(['L=P', 'P=PSPACE']);
    expect(both.contradiction!.separation.smaller).toBe('NL');
    expect(both.contradiction!.separation.larger).toBe('PSPACE');
    // Every single hypothesis other than P = EXP is consistent with what is proved.
    for (const h of HYPOTHESES) expect(closeUnder([h.id]).contradiction === null).toBe(h.id !== 'P=EXP');
  });
});
