import { describe, expect, it } from 'vitest';
import {
  KARP_PROBLEMS, allEightClauses, assignmentToCover, base4Value, chainFormula, chainSizes, cliqueOracle,
  cliqueQuestionBound, columnSums, cornerVertex, coverToAssignment, coverToSubset, exactCover, exactHittingSet,
  findAssignment, findMaxClique, hiddenAssignmentFormula, inducedSubgraph, karpPath, literalVertex, lyingOracle,
  maxCut, minSetCover, satOracle, satToVertexCover, searchAssignments, searchCover, searchSubsetSum, subsetToCover,
  subsetTotal, subsetWithSum, tinyInstance, vertexCoverToSubsetSum, withUnits, type CliqueQuery,
} from '@/lib/pnp/reductions-chain';
import { Search } from '@/lib/pnp/certificates';
import {
  chromaticNumber, completeGraph, cycleGraph, isClique, isHamiltonianCycle, isProperColouring, isVertexCover,
  maxClique, minVertexCover, randomGraph, type Graph,
} from '@/lib/pnp/graphs';
import {
  bruteForceSolve, countSolutions, forEachAssignment, isSatisfied, mulberry32, randomKCnf, type Clause, type Formula,
} from '@/lib/complexity/cnf';

/** Every clause on three different variables out of n, with every pattern of signs. */
function allClauses(n: number): Clause[] {
  const out: Clause[] = [];
  for (let a = 1; a <= n; a++)
    for (let b = a + 1; b <= n; b++)
      for (let c = b + 1; c <= n; c++)
        for (let signs = 0; signs < 8; signs++) out.push([signs & 4 ? -a : a, signs & 2 ? -b : b, signs & 1 ? -c : c]);
  return out;
}

/** The systematic family: every pair of clauses on three variables, then seeded random formulas. */
function family(): Formula[] {
  const list = allClauses(3);
  const formulas: Formula[] = [];
  for (const first of list) for (const second of list) formulas.push({ n: 3, clauses: [first, second] });
  const rng = mulberry32(2024);
  for (let i = 0; i < 200; i++) {
    const n = 3 + (i % 2);
    formulas.push(randomKCnf(n, 1 + Math.floor(rng() * 5), 3, rng));
  }
  // Clauses whose literals are drawn freely from few variables, repeats allowed: many of these are unsatisfiable.
  for (let i = 0; i < 150; i++) {
    const pool = 1 + (i % 2);
    const literal = () => (1 + Math.floor(rng() * pool)) * (rng() < 0.5 ? -1 : 1);
    formulas.push({ n: 3, clauses: Array.from({ length: 2 + Math.floor(rng() * 4) }, () => {
      const [a, b] = [literal(), literal()];
      return [a, b, i % 3 === 0 ? literal() : a];
    }) });
  }
  formulas.push({ n: 3, clauses: [[1, 1, 1], [-1, -1, -1]] });
  formulas.push({ n: 3, clauses: [[1, 1, 2], [-1, -1, 2], [1, -2, -2], [-1, -2, -2]] });
  formulas.push({ n: 3, clauses: [[1, -1, 2], [3, 3, -2]] });
  return formulas;
}

function finish<T>(search: Search<T>): Search<T> {
  return search.advance(Infinity);
}

/** Subset Sum by plain enumeration of every subset, with exact integers. Only for small instances. */
function bruteSubsetSum(values: bigint[], target: bigint): boolean {
  for (let pick = 0; pick < 2 ** values.length; pick++) {
    let sum = BigInt(0);
    for (let i = 0; i < values.length; i++) if (pick & (1 << i)) sum += values[i];
    if (sum === target) return true;
  }
  return false;
}

function subsets(n: number): number[][] {
  return Array.from({ length: 2 ** n }, (_, mask) => Array.from({ length: n }, (_, i) => i).filter((i) => mask & (1 << i)));
}

describe('3-SAT → Vertex Cover → Subset Sum', () => {
  const formulas = family();

  it('the family is large and contains both answers', () => {
    expect(formulas.length).toBe(8 * 8 + 200 + 150 + 3);
    const satisfiable = formulas.filter((f) => bruteForceSolve(f).solution !== null).length;
    expect(satisfiable).toBeGreaterThan(250);
    expect(formulas.length - satisfiable).toBeGreaterThan(25);
  });

  it('builds the gadget graph: one edge per variable, a triangle and three links per clause', () => {
    const formula: Formula = { n: 3, clauses: [[1, -2, 3], [-1, 2, 3]] };
    const { graph, k, vertexRoles, edgeRoles } = satToVertexCover(formula);
    expect(graph.n).toBe(12);
    expect(graph.edges.length).toBe(15);
    expect(k).toBe(7);
    expect(graph.edges[0]).toEqual([literalVertex(1), literalVertex(-1)]);
    expect(edgeRoles.filter((r) => r.kind === 'variable').length).toBe(3);
    expect(edgeRoles.filter((r) => r.kind === 'triangle').length).toBe(6);
    expect(edgeRoles.filter((r) => r.kind === 'link').length).toBe(6);
    // The second corner of the first clause is joined to ¬x₂.
    expect(vertexRoles[cornerVertex(3, 0, 1)]).toEqual({ kind: 'corner', clause: 0, position: 1, literal: -2 });
    expect(graph.edges).toContainEqual([literalVertex(-2), cornerVertex(3, 0, 1)]);
    expect(new Set(graph.edges.map(([u, v]) => `${u},${v}`)).size).toBe(graph.edges.length);
    expect(graph.edges.every(([u, v]) => u < v)).toBe(true);
    expect(() => satToVertexCover({ n: 3, clauses: [[1, 2]] })).toThrow();
  });

  it('sizes grow linearly along the chain and match the constructions', () => {
    for (const formula of formulas.filter((_, i) => i % 8 === 0)) {
      const sizes = chainSizes(formula.n, formula.clauses.length);
      const cover = satToVertexCover(formula);
      const sum = vertexCoverToSubsetSum(cover.graph, cover.k);
      expect(cover.graph.n).toBe(sizes.vertices);
      expect(cover.graph.edges.length).toBe(sizes.edges);
      expect(cover.k).toBe(sizes.k);
      expect(sum.numbers.length).toBe(sizes.numbers);
      expect(sum.target.digits.length).toBe(sizes.digits);
    }
  });

  it('satisfiable ⇔ a cover of size n + 2m exists ⇔ the subset sum has a solution, on the whole family', () => {
    for (const formula of formulas) {
      const satisfiable = bruteForceSolve(formula).solution !== null;
      const cover = satToVertexCover(formula);
      // Every cover needs at least n + 2m vertices, so "a cover of size n + 2m exists" means the minimum is n + 2m.
      const smallest = minVertexCover(cover.graph).length;
      expect(smallest).toBeGreaterThanOrEqual(cover.k);
      expect(smallest === cover.k).toBe(satisfiable);
      const instance = vertexCoverToSubsetSum(cover.graph, cover.k);
      const found = finish(new Search(searchSubsetSum(instance))).found;
      expect(found !== null).toBe(satisfiable);
      if (found) expect(subsetTotal(instance, found)).toBe(instance.target.value);
    }
  });

  it('the three exhaustive searches agree with one another and return genuine solutions', () => {
    for (const formula of formulas.filter((_, i) => i % 3 === 0)) {
      const cover = satToVertexCover(formula);
      const instance = vertexCoverToSubsetSum(cover.graph, cover.k);
      const a = finish(new Search(searchAssignments(formula))).found;
      const b = finish(new Search(searchCover(cover.graph, cover.k))).found;
      const c = finish(new Search(searchSubsetSum(instance))).found;
      expect(b !== null).toBe(a !== null);
      expect(c !== null).toBe(a !== null);
      if (a) expect(isSatisfied(formula, a)).toBe(true);
      if (b) {
        expect(b.length).toBe(cover.k);
        expect(isVertexCover(cover.graph, b)).toBe(true);
      }
    }
  });

  it('forwards: every satisfying assignment becomes a cover of the right size and a subset with the exact sum', () => {
    let carried = 0;
    for (const formula of formulas.filter((_, i) => i % 2 === 0)) {
      const cover = satToVertexCover(formula);
      const instance = vertexCoverToSubsetSum(cover.graph, cover.k);
      forEachAssignment(formula.n, (assignment) => {
        if (!isSatisfied(formula, assignment)) {
          expect(() => assignmentToCover(formula, assignment)).toThrow();
          return;
        }
        const vertices = assignmentToCover(formula, assignment);
        expect(vertices.length).toBe(cover.k);
        expect(new Set(vertices).size).toBe(cover.k);
        expect(isVertexCover(cover.graph, vertices)).toBe(true);
        const subset = coverToSubset(cover.graph, vertices);
        expect(subsetTotal(instance, subset)).toBe(instance.target.value);
        expect(columnSums(instance, subset)).toEqual(instance.target.digits);
        // And the round trip gives the assignment back.
        expect(coverToAssignment(formula, subsetToCover(cover.graph, subset))).toEqual(assignment.slice());
        carried++;
      });
    }
    expect(carried).toBeGreaterThan(500);
  });

  it('backwards: every exact subset is a cover, and every minimum cover is a satisfying assignment', () => {
    for (const formula of formulas.filter((_, i) => i % 2 === 1)) {
      const cover = satToVertexCover(formula);
      const instance = vertexCoverToSubsetSum(cover.graph, cover.k);
      const subset = finish(new Search(searchSubsetSum(instance))).found;
      if (subset) {
        const vertices = subsetToCover(cover.graph, subset);
        expect(vertices.length).toBe(cover.k);
        expect(isVertexCover(cover.graph, vertices)).toBe(true);
        expect(isSatisfied(formula, coverToAssignment(formula, vertices))).toBe(true);
      }
      const smallest = minVertexCover(cover.graph);
      if (smallest.length === cover.k) expect(isSatisfied(formula, coverToAssignment(formula, smallest))).toBe(true);
    }
  });

  it('backwards, exhaustively on a small formula: all exact subsets decode to satisfying assignments', () => {
    const formula: Formula = { n: 3, clauses: [[1, -2, 3]] };
    const cover = satToVertexCover(formula);
    const instance = vertexCoverToSubsetSum(cover.graph, cover.k);
    expect(instance.numbers.length).toBe(18);
    const decoded = new Set<string>();
    for (let pick = 0; pick < 2 ** 18; pick++) {
      let sum = BigInt(0);
      for (let i = 0; i < 18; i++) if (pick & (1 << i)) sum += instance.numbers[i].value;
      if (sum !== instance.target.value) continue;
      const subset = Array.from({ length: 18 }, (_, i) => i).filter((i) => pick & (1 << i));
      const vertices = subsetToCover(cover.graph, subset);
      expect(isVertexCover(cover.graph, vertices)).toBe(true);
      const assignment = coverToAssignment(formula, vertices);
      expect(isSatisfied(formula, assignment)).toBe(true);
      decoded.add(assignment.join());
    }
    // Every one of the seven satisfying assignments is reached.
    expect(decoded.size).toBe(countSolutions(formula));
    expect(decoded.size).toBe(7);
  });

  it('no digit ever carries: every column holds at most three 1s', () => {
    for (const formula of formulas.filter((_, i) => i % 5 === 0)) {
      const cover = satToVertexCover(formula);
      const instance = vertexCoverToSubsetSum(cover.graph, cover.k);
      const everything = columnSums(instance, instance.numbers.map((_, i) => i));
      expect(everything[0]).toBe(cover.graph.n);
      expect(everything.slice(1).every((s) => s === 3)).toBe(true);
      expect(instance.numbers.every((x) => x.digits.every((d) => d === 0 || d === 1))).toBe(true);
    }
  });

  it('writes the numbers in base 4 with the target k followed by 2s', () => {
    const g = cycleGraph(3);
    const instance = vertexCoverToSubsetSum(g, 2);
    expect(instance.target.digits).toEqual([2, 2, 2, 2]);
    expect(instance.target.value).toBe(BigInt(2 * 64 + 2 * 16 + 2 * 4 + 2));
    expect(base4Value([5, 0, 1])).toBe(BigInt(81));
    // Vertex 0 touches edges 0 = {0,1} and 2 = {0,2}.
    expect(g.edges).toEqual([[0, 1], [1, 2], [0, 2]]);
    expect(instance.numbers[0].digits).toEqual([1, 1, 0, 1]);
    expect(instance.numbers[0].source).toEqual({ kind: 'vertex', vertex: 0 });
    expect(instance.numbers[3].digits).toEqual([0, 1, 0, 0]);
    expect(instance.numbers[3].source).toEqual({ kind: 'slack', edge: 0 });
  });

  it('Vertex Cover → Subset Sum is right on arbitrary small graphs, against plain enumeration', () => {
    const rng = mulberry32(5);
    for (let trial = 0; trial < 40; trial++) {
      const g = randomGraph(3 + (trial % 3), 0.5, rng);
      if (g.n + g.edges.length > 14) continue;
      const least = minVertexCover(g).length;
      for (let k = 0; k <= g.n; k++) {
        const instance = vertexCoverToSubsetSum(g, k);
        const expected = k >= least;
        expect(bruteSubsetSum(instance.numbers.map((x) => x.value), instance.target.value)).toBe(expected);
        expect(finish(new Search(searchSubsetSum(instance))).found !== null).toBe(expected);
        const cover = finish(new Search(searchCover(g, k))).found;
        expect(cover !== null).toBe(expected);
        if (cover) expect(cover.length === k && isVertexCover(g, cover)).toBe(true);
      }
    }
  });

  it('all eight clauses on three variables is a no-instance in all three worlds, within the demo’s budget', () => {
    const formula = allEightClauses();
    expect(formula.clauses.length).toBe(8);
    expect(countSolutions(formula)).toBe(0);
    const cover = satToVertexCover(formula);
    const instance = vertexCoverToSubsetSum(cover.graph, cover.k);
    expect(cover.graph.n).toBe(30);
    expect(instance.numbers.length).toBe(81);
    const a = finish(new Search(searchAssignments(formula)));
    const b = finish(new Search(searchCover(cover.graph, cover.k)));
    const c = finish(new Search(searchSubsetSum(instance)));
    expect([a.found, b.found, c.found]).toEqual([null, null, null]);
    expect(a.examined).toBe(8);
    expect(b.examined).toBeLessThan(3_000_000);
    expect(c.examined).toBeLessThan(3_000_000);
    expect(minVertexCover(cover.graph).length).toBeGreaterThan(cover.k);
  });

  it('the demo’s random formulas are reproducible 3-CNFs', () => {
    const f = chainFormula(3, 3, 1);
    expect(f).toEqual(chainFormula(3, 3, 1));
    expect(f.clauses.every((c) => c.length === 3 && new Set(c.map(Math.abs)).size === 3)).toBe(true);
  });
});

describe('Karp’s tree', () => {
  it('has 21 problems and 20 reductions, rooted at Satisfiability and connected', () => {
    expect(KARP_PROBLEMS.length).toBe(21);
    expect(new Set(KARP_PROBLEMS.map((p) => p.id)).size).toBe(21);
    expect(KARP_PROBLEMS.filter((p) => p.parent !== null).length).toBe(20);
    expect(KARP_PROBLEMS.filter((p) => p.parent === null).map((p) => p.id)).toEqual(['satisfiability']);
    for (const p of KARP_PROBLEMS) {
      const path = karpPath(p.id);
      expect(path[0]).toBe('satisfiability');
      expect(path[path.length - 1]).toBe(p.id);
    }
  });

  it('has the edges of Karp’s paper', () => {
    const children = (id: string) => KARP_PROBLEMS.filter((p) => p.parent === id).map((p) => p.id).sort();
    expect(children('satisfiability')).toEqual(['clique', 'integer-programming', 'three-sat']);
    expect(children('clique')).toEqual(['node-cover', 'set-packing']);
    expect(children('node-cover')).toEqual(['directed-hamilton-circuit', 'feedback-arc-set', 'feedback-node-set', 'set-covering']);
    expect(children('directed-hamilton-circuit')).toEqual(['undirected-hamilton-circuit']);
    expect(children('three-sat')).toEqual(['chromatic-number']);
    expect(children('chromatic-number')).toEqual(['clique-cover', 'exact-cover']);
    expect(children('exact-cover')).toEqual(['hitting-set', 'knapsack', 'steiner-tree', 'three-dimensional-matching']);
    expect(children('knapsack')).toEqual(['job-sequencing', 'partition']);
    expect(children('partition')).toEqual(['max-cut']);
    expect(karpPath('max-cut')).toEqual(['satisfiability', 'three-sat', 'chromatic-number', 'exact-cover', 'knapsack', 'partition', 'max-cut']);
  });

  it('offers a live instance for exactly the problems marked live, at least ten of them', () => {
    const live = KARP_PROBLEMS.filter((p) => p.live);
    expect(live.length).toBeGreaterThanOrEqual(10);
    for (const p of KARP_PROBLEMS) expect(tinyInstance(p.id, 1) !== null).toBe(p.live);
    expect(tinyInstance('clique', 4)).toEqual(tinyInstance('clique', 4));
  });
});

describe('tiny instances agree with independent brute force', () => {
  const seeds = Array.from({ length: 12 }, (_, i) => i);

  it('formulas: the assignment satisfies, or there is none', () => {
    for (const id of ['satisfiability', 'three-sat']) {
      let yes = 0;
      for (const seed of seeds) {
        const t = tinyInstance(id, seed);
        if (t?.kind !== 'formula') throw new Error('expected a formula');
        const brute = bruteForceSolve(t.formula).solution;
        expect(t.assignment !== null).toBe(brute !== null);
        if (t.assignment) expect(isSatisfied(t.formula, t.assignment)).toBe(true);
        if (t.assignment) yes++;
        if (id === 'three-sat') expect(t.formula.clauses.every((c) => c.length === 3)).toBe(true);
      }
      expect(yes).toBeGreaterThan(0);
    }
  });

  it('clique and node cover: the chosen vertices are valid and no better set exists', () => {
    for (const seed of seeds) {
      const clique = tinyInstance('clique', seed);
      const cover = tinyInstance('node-cover', seed);
      if (clique?.kind !== 'vertices' || cover?.kind !== 'vertices') throw new Error('expected vertices');
      expect(isClique(clique.graph, clique.chosen)).toBe(true);
      expect(isVertexCover(cover.graph, cover.chosen)).toBe(true);
      const all = subsets(7);
      expect(Math.max(...all.filter((s) => isClique(clique.graph, s)).map((s) => s.length))).toBe(clique.chosen.length);
      expect(Math.min(...all.filter((s) => isVertexCover(cover.graph, s)).map((s) => s.length))).toBe(cover.chosen.length);
    }
  });

  it('chromatic number: a proper colouring with k colours, and none with k − 1', () => {
    for (const seed of seeds) {
      const t = tinyInstance('chromatic-number', seed);
      if (t?.kind !== 'colouring') throw new Error('expected a colouring');
      expect(isProperColouring(t.graph, t.colours)).toBe(true);
      expect(new Set(t.colours).size).toBe(t.k);
      // Every assignment of k − 1 colours to 7 vertices fails.
      const fewer = t.k - 1;
      let proper = 0;
      for (let code = 0; code < fewer ** 7; code++) {
        const colours = Array.from({ length: 7 }, (_, v) => Math.floor(code / fewer ** v) % fewer);
        if (isProperColouring(t.graph, colours)) proper++;
      }
      expect(proper).toBe(0);
      expect(chromaticNumber(t.graph)).toBe(t.k);
    }
  });

  it('Hamiltonian circuit: a genuine circuit, or none among all orderings', () => {
    const permutations = (items: number[]): number[][] =>
      items.length <= 1 ? [items] : items.flatMap((x, i) => permutations([...items.slice(0, i), ...items.slice(i + 1)]).map((p) => [x, ...p]));
    const tours = permutations([1, 2, 3, 4, 5, 6]).map((p) => [0, ...p]);
    const answers = new Set<boolean>();
    for (const seed of seeds) {
      const t = tinyInstance('undirected-hamilton-circuit', seed);
      if (t?.kind !== 'circuit') throw new Error('expected a circuit');
      const exists = tours.some((tour) => isHamiltonianCycle(t.graph, tour));
      expect(t.cycle !== null).toBe(exists);
      if (t.cycle) expect(isHamiltonianCycle(t.graph, t.cycle)).toBe(true);
      answers.add(exists);
    }
    expect(answers.size).toBe(2);
  });

  it('max cut: the cut has the stated size and no split does better', () => {
    const crossing = (g: Graph, side: number[]) => g.edges.filter(([u, v]) => side.includes(u) !== side.includes(v)).length;
    for (const seed of seeds) {
      const t = tinyInstance('max-cut', seed);
      if (t?.kind !== 'cut') throw new Error('expected a cut');
      expect(crossing(t.graph, t.side)).toBe(t.size);
      expect(Math.max(...subsets(7).map((s) => crossing(t.graph, s)))).toBe(t.size);
    }
    expect(maxCut(completeGraph(4)).size).toBe(4);
    expect(maxCut(cycleGraph(5)).size).toBe(4);
    expect(maxCut(cycleGraph(6)).size).toBe(6);
  });

  it('set covering, exact cover and hitting set', () => {
    const answers = { exact: new Set<boolean>(), hitting: new Set<boolean>() };
    for (const seed of seeds) {
      const covering = tinyInstance('set-covering', seed);
      const exact = tinyInstance('exact-cover', seed);
      const hitting = tinyInstance('hitting-set', seed);
      if (covering?.kind !== 'sets' || exact?.kind !== 'sets' || hitting?.kind !== 'sets') throw new Error('expected sets');
      const union = (sets: number[][], pick: number[]) => new Set(pick.flatMap((i) => sets[i]));
      const everything = (sets: number[][]) => new Set(sets.flat()).size;

      // Set covering: the chosen sets cover, and no smaller choice does.
      const families = subsets(covering.sets.length);
      const covers = families.filter((pick) => union(covering.sets, pick).size === everything(covering.sets));
      expect(covering.pick).toBe('sets');
      expect(covering.chosen).not.toBeNull();
      expect(union(covering.sets, covering.chosen!).size).toBe(everything(covering.sets));
      expect(covering.chosen!.length).toBe(Math.min(...covers.map((c) => c.length)));

      // Exact cover: every element exactly once.
      const isExact = (sets: number[][], pick: number[]) => {
        const all = pick.flatMap((i) => sets[i]);
        return all.length === new Set(all).size && new Set(all).size === everything(sets);
      };
      const exactExists = subsets(exact.sets.length).some((pick) => isExact(exact.sets, pick));
      expect(exact.chosen !== null).toBe(exactExists);
      if (exact.chosen) expect(isExact(exact.sets, exact.chosen)).toBe(true);
      answers.exact.add(exactExists);

      // Hitting set, as Karp defined it: every set met exactly once.
      const hits = (pick: number[]) => hitting.sets.every((s) => s.filter((x) => pick.includes(x)).length === 1);
      const hittingExists = subsets(hitting.universe).some(hits);
      expect(hitting.pick).toBe('elements');
      expect(hitting.chosen !== null).toBe(hittingExists);
      if (hitting.chosen) expect(hits(hitting.chosen)).toBe(true);
      answers.hitting.add(hittingExists);
    }
    expect(answers.exact.size).toBe(2);
    expect(answers.hitting.has(true)).toBe(true);
    expect(minSetCover([[0, 1], [1, 2], [0, 1, 2]])).toEqual([2]);
    expect(exactCover([[0, 1], [1, 2], [2]])).toEqual([0, 2]);
    expect(exactCover([[0, 1], [1, 2]])).toBeNull();
    expect(exactHittingSet(3, [[0, 1], [1, 2], [0, 2]])).toBeNull();
    expect(exactHittingSet(3, [[0, 1], [1, 2]])).toEqual([1]);
  });

  it('knapsack and partition: the chosen numbers add up, or nothing does', () => {
    const answers = { knapsack: new Set<boolean>(), partition: new Set<boolean>() };
    for (const seed of seeds) {
      for (const id of ['knapsack', 'partition'] as const) {
        const t = tinyInstance(id, seed);
        if (t?.kind !== 'numbers') throw new Error('expected numbers');
        const sums = subsets(t.numbers.length).map((pick) => pick.reduce((s, i) => s + t.numbers[i], 0));
        expect(t.chosen !== null).toBe(sums.includes(t.target));
        if (t.chosen) expect(t.chosen.reduce((s, i) => s + t.numbers[i], 0)).toBe(t.target);
        if (id === 'partition') expect(t.target * 2).toBe(t.numbers.reduce((a, b) => a + b, 0));
        answers[id].add(t.chosen !== null);
      }
    }
    expect(answers.knapsack.size).toBe(2);
    expect(answers.partition.has(true)).toBe(true);
    expect(subsetWithSum([3, 5, 9], 12)).toEqual([0, 2]);
    expect(subsetWithSum([3, 5, 9], 7)).toBeNull();
  });
});

describe('search from decision', () => {
  it('finds a satisfying assignment with exactly n + 1 questions, or learns there is none with 1', () => {
    const rng = mulberry32(77);
    let yes = 0;
    let no = 0;
    for (let trial = 0; trial < 150; trial++) {
      const n = 4 + (trial % 7);
      const formula = randomKCnf(n, Math.round(n * (2 + 4 * rng())), 3, rng);
      let calls = 0;
      const { assignment, questions } = findAssignment(formula, (f) => {
        calls++;
        return satOracle(f);
      });
      expect(questions.length).toBe(calls);
      if (bruteForceSolve(formula).solution) {
        expect(calls).toBe(n + 1);
        expect(assignment).not.toBeNull();
        expect(isSatisfied(formula, assignment!)).toBe(true);
        yes++;
      } else {
        expect(calls).toBe(1);
        expect(assignment).toBeNull();
        no++;
      }
    }
    expect(yes).toBeGreaterThan(20);
    expect(no).toBeGreaterThan(20);
  });

  it('each question fixes the earlier answers and tries one more variable', () => {
    const formula = hiddenAssignmentFormula(8, 1);
    const { assignment, questions } = findAssignment(formula, satOracle);
    expect(questions[0]).toEqual({ units: [], answer: true });
    questions.slice(1).forEach((q, i) => {
      expect(q.units.length).toBe(i + 1);
      expect(q.units[i]).toBe(i + 1);
      expect(q.answer).toBe(assignment![i + 1]);
      expect(satOracle(withUnits(formula, q.units))).toBe(q.answer);
    });
    expect(withUnits(formula, [1, -2]).clauses.slice(-2)).toEqual([[1], [-2]]);
  });

  it('the demo’s formulas are satisfiable at every size offered', () => {
    for (let n = 8; n <= 14; n++) {
      for (let seed = 1; seed <= 5; seed++) {
        const formula = hiddenAssignmentFormula(n, seed);
        expect(formula.n).toBe(n);
        expect(findAssignment(formula, satOracle).questions.length).toBe(n + 1);
      }
    }
  });

  it('a lying oracle changes exactly one answer, and the verifier can tell when it matters', () => {
    const formula = hiddenAssignmentFormula(10, 3);
    const honest = findAssignment(formula, satOracle);
    let harmful = 0;
    for (let lieAt = 0; lieAt <= formula.n; lieAt++) {
      const lied = findAssignment(formula, lyingOracle(satOracle, lieAt));
      if (lieAt === 0) {
        expect(lied.assignment).toBeNull();
        continue;
      }
      const differing = lied.questions.filter((q, i) => honest.questions[i].answer !== q.answer && i <= lieAt);
      expect(differing.length).toBe(1);
      // A false "yes" always produces an assignment that fails; a false "no" fails unless both values work.
      const ok = isSatisfied(formula, lied.assignment!);
      if (!honest.questions[lieAt].answer) expect(ok).toBe(false);
      if (!ok) harmful++;
    }
    expect(harmful).toBeGreaterThan(0);
    expect(findAssignment(formula, lyingOracle(satOracle, null))).toEqual(honest);
  });

  it('finds a maximum clique within ⌈log₂(n + 1)⌉ + n questions', () => {
    const rng = mulberry32(11);
    for (let trial = 0; trial < 120; trial++) {
      const n = 1 + (trial % 12);
      const g = trial % 10 === 0 ? completeGraph(n) : randomGraph(n, 0.2 + 0.6 * rng(), rng);
      let calls = 0;
      const { clique, size, questions } = findMaxClique(g, (q: CliqueQuery) => {
        calls++;
        return cliqueOracle(q);
      });
      expect(questions.length).toBe(calls);
      expect(calls).toBeLessThanOrEqual(cliqueQuestionBound(n));
      expect(calls).toBeLessThanOrEqual(Math.ceil(Math.log2(n + 1)) + n + 1);
      expect(questions.filter((q) => q.phase === 'size').length).toBeLessThanOrEqual(Math.ceil(Math.log2(n + 1)));
      expect(size).toBe(maxClique(g).length);
      expect(clique.length).toBe(size);
      expect(isClique(g, clique)).toBe(true);
    }
  });

  it('the clique oracle answers about the graph it is shown', () => {
    const g = completeGraph(5);
    expect(cliqueOracle({ graph: g, k: 5 })).toBe(true);
    expect(cliqueOracle({ graph: g, k: 6 })).toBe(false);
    const sub = inducedSubgraph(g, [0, 2, 4]);
    expect(sub.n).toBe(3);
    expect(sub.edges.length).toBe(3);
    expect(inducedSubgraph(cycleGraph(5), [0, 2, 3]).edges).toEqual([[1, 2]]);
  });

  it('a lying clique oracle is caught when the result is not a clique, and can pass when it is merely too small', () => {
    const rng = mulberry32(3);
    const g = randomGraph(10, 0.5, rng);
    const truth = maxClique(g).length;
    const outcomes = new Set<string>();
    const honest = findMaxClique(g, cliqueOracle);
    for (let lieAt = 0; lieAt < honest.questions.length; lieAt++) {
      const lied = findMaxClique(g, lyingOracle(cliqueOracle, lieAt));
      const valid = isClique(g, lied.clique) && lied.clique.length === lied.size;
      outcomes.add(!valid ? 'caught' : lied.size === truth ? 'harmless' : 'too small');
      expect(lied.size > truth && valid).toBe(false);
    }
    expect(outcomes.has('caught')).toBe(true);
  });
});
