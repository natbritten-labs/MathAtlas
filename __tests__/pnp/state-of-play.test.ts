import { describe, expect, it } from 'vitest';
import { bruteForceSolve, isSatisfied, mulberry32, randomKCnf } from '@/lib/complexity/cnf';
import { PNP_PAGES } from '@/lib/p-versus-np-config';
import {
  CLAIMED_REFUTATION_PATH,
  EIGHT_SIGNS_PARAPHRASED,
  EIGHT_SIGNS_SOURCE,
  ETH_CLAIM_STATUS,
  FEATURES,
  FIRST_YEAR,
  FRONTIER,
  IMPLICATIONS,
  LANES,
  LAST_YEAR,
  LEAN_GUARANTEES,
  OBSTACLES,
  PRESETS,
  STATEMENTS,
  STATUSES,
  STATUS_LABEL,
  TIMELINE,
  VERIFIED_ON,
  WOEGINGER_LIST,
  COMPARISON_NODE_CAP,
  COMPARISON_SIZES,
  bigTwoSat,
  closure,
  compareWidths,
  countsByLane,
  inferences,
  inspect,
  knownBy,
  lessonHref,
  lessonTitle,
  literalKey,
  literalText,
  median,
  negate,
  obstacleById,
  randomXorSystem,
  solveTwoSat,
  solveXorSat,
  statementById,
  twoSatOperationBound,
  xorOperationBound,
  xorSatisfied,
  type Literal,
  type StatementId,
} from '@/lib/pnp/state-of-play';

const isHttps = (url: string) => /^https:\/\/[^\s]+$/.test(url);
const sentences = (text: string) => text.split(/(?<=[.?!])\s+(?=[A-Z“])/).length;
const unique = (ids: string[]) => new Set(ids).size === ids.length;

describe('timeline data', () => {
  it('gives every entry an allowed status, a year, a statement and an https source', () => {
    for (const e of TIMELINE) {
      expect(STATUSES, e.id).toContain(e.status);
      expect(Number.isInteger(e.year) && e.year >= 1950 && e.year <= 2026, e.id).toBe(true);
      if (e.endYear !== undefined) expect(e.endYear, e.id).toBeGreaterThan(e.year);
      expect(e.statement.trim().length, e.id).toBeGreaterThan(40);
      expect(sentences(e.statement), e.id).toBeLessThanOrEqual(2);
      expect(e.title.trim().length && e.people.trim().length, e.id).toBeGreaterThan(0);
      expect(isHttps(e.source), e.id).toBe(true);
      expect(e.sourceLabel.trim().length, e.id).toBeGreaterThan(0);
    }
  });

  it('has unique ids and every lane populated', () => {
    expect(unique(TIMELINE.map((e) => e.id))).toBe(true);
    for (const lane of LANES) expect(TIMELINE.some((e) => e.lane === lane.id), lane.id).toBe(true);
    for (const e of TIMELINE) expect(LANES.map((l) => l.id)).toContain(e.lane);
    for (const status of STATUSES) expect(STATUS_LABEL[status].length).toBeGreaterThan(0);
  });

  it('is sorted by year within each lane', () => {
    for (const lane of LANES) {
      const years = TIMELINE.filter((e) => e.lane === lane.id).map((e) => e.year);
      expect(years, lane.id).toEqual([...years].sort((a, b) => a - b));
    }
    expect(FIRST_YEAR).toBe(1956);
    expect(LAST_YEAR).toBe(2026);
  });

  it('links only to lessons that exist', () => {
    const slugs = PNP_PAGES.map((p) => p.slug);
    for (const e of TIMELINE) {
      if (e.lesson === undefined) continue;
      expect(e.lesson === CLAIMED_REFUTATION_PATH || slugs.includes(e.lesson), e.id).toBe(true);
      expect(lessonHref(e.lesson).startsWith('/')).toBe(true);
      expect(lessonTitle(e.lesson)).not.toBe(e.lesson);
    }
    expect(lessonHref('cook-levin')).toBe('/p-versus-np/cook-levin');
    expect(lessonHref(CLAIMED_REFUTATION_PATH)).toBe(CLAIMED_REFUTATION_PATH);
    expect(lessonTitle('cook-levin')).toBe('The Cook–Levin Theorem');
  });

  it('never marks an unreviewed or disputed result as proved', () => {
    const byId = (id: string) => TIMELINE.find((e) => e.id === id)!;
    expect(byId('eth-refuted').status).toBe('lean-checked');
    for (const id of ['vp-vnp', 'unique-games']) expect(byId(id).status, id).toBe('lean-checked');
    expect(byId('eth-refuted').lesson).toBe(CLAIMED_REFUTATION_PATH);
    expect(byId('deolalikar').status).toBe('not-accepted');
    expect(byId('xu-zhou').status).toBe('not-accepted');
    for (const id of ['ren-williams', 'four-n', 'three-sum']) expect(byId(id).status, id).toBe('preprint');
    // No entry of the timeline claims the question is settled.
    for (const e of TIMELINE) expect(/\bP (=|≠) NP (is|has been) (proved|settled|true)/.test(e.statement), e.id).toBe(false);
  });

  it('counts what was known by a year', () => {
    expect(knownBy(1955)).toHaveLength(0);
    expect(knownBy(2026)).toHaveLength(TIMELINE.length);
    const at1975 = countsByLane(1975);
    expect(at1975.question).toBe(5);
    expect(at1975.barriers).toBe(1);
    expect(at1975['lower-bounds'] + at1975.power + at1975.meta + at1975.claims).toBe(0);
    for (let year = 1950; year <= 2026; year++) {
      const counts = countsByLane(year);
      expect(Object.values(counts).reduce((a, b) => a + b, 0)).toBe(knownBy(year).length);
      if (year > 1950) {
        const before = countsByLane(year - 1);
        for (const lane of LANES) expect(counts[lane.id]).toBeGreaterThanOrEqual(before[lane.id]);
      }
    }
  });
});

describe('frontier and claim status', () => {
  it('gives every frontier result a status, a year, a statement and an https source', () => {
    expect(unique(FRONTIER.map((r) => r.id))).toBe(true);
    for (const r of FRONTIER) {
      expect(STATUSES, r.id).toContain(r.status);
      expect(r.year >= 1970 && r.year <= 2026, r.id).toBe(true);
      expect(r.statement.trim().length && r.bound.trim().length && r.people.trim().length, r.id).toBeGreaterThan(0);
      expect(isHttps(r.source), r.id).toBe(true);
    }
    for (const side of ['algorithms', 'lower-bounds', 'hypotheses'] as const) expect(FRONTIER.some((r) => r.side === side)).toBe(true);
    expect(FRONTIER.find((r) => r.id === '3sat-subexponential')!.status).toBe('lean-checked');
    expect(FRONTIER.find((r) => r.id === 'eth')!.status).toBe('lean-checked');
    expect(FRONTIER.find((r) => r.id === 'belief')!.status).toBe('belief');
  });

  it('dates and sources every statement about the 2026 refutations of ETH', () => {
    expect(VERIFIED_ON).toMatch(/2026$/);
    for (const fact of ETH_CLAIM_STATUS) {
      expect(fact.date).toMatch(/^\d{1,2} (October|November|December) 2026$/);
      expect(isHttps(fact.source)).toBe(true);
      expect(fact.text.length).toBeGreaterThan(40);
    }
    const day = (d: string) => Date.parse(d);
    const days = ETH_CLAIM_STATUS.map((f) => day(f.date));
    expect(days).toEqual([...days].sort((a, b) => a - b));
    expect(ETH_CLAIM_STATUS[ETH_CLAIM_STATUS.length - 1].date).toBe(VERIFIED_ON);
  });
});

describe('the implication graph', () => {
  const ids = STATEMENTS.map((s) => s.id);
  const lit = (id: StatementId, value: boolean): Literal => ({ id, value });

  it('has unique statements, and every implication joins two of them with a theorem and a source', () => {
    expect(unique(ids)).toBe(true);
    expect(unique(IMPLICATIONS.map((i) => i.id))).toBe(true);
    for (const imp of IMPLICATIONS) {
      expect(ids, imp.id).toContain(imp.from.id);
      expect(ids, imp.id).toContain(imp.to.id);
      expect(imp.from.id, imp.id).not.toBe(imp.to.id);
      expect(imp.theorem.length && imp.why.length && imp.people.length, imp.id).toBeGreaterThan(0);
      expect(imp.year >= 1970 && imp.year <= 2026, imp.id).toBe(true);
      expect(isHttps(imp.source), imp.id).toBe(true);
    }
    for (const id of ids) {
      expect(statementById(id).meaning.length).toBeGreaterThan(20);
      expect(literalText(lit(id, false))).not.toBe(literalText(lit(id, true)));
      // Every statement takes part in at least one implication.
      expect(IMPLICATIONS.some((i) => i.from.id === id || i.to.id === id), id).toBe(true);
    }
  });

  it('has no cycle among distinct statements other than the declared equivalences', () => {
    // Merge the literals that declared equivalences identify, then look for a cycle among the rest.
    const all: Literal[] = ids.flatMap((id) => [lit(id, true), lit(id, false)]);
    const root = new Map(all.map((l) => [literalKey(l), literalKey(l)]));
    const find = (k: string): string => (root.get(k) === k ? k : find(root.get(k)!));
    for (const imp of IMPLICATIONS.filter((i) => i.equivalence)) {
      root.set(find(literalKey(imp.from)), find(literalKey(imp.to)));
      root.set(find(literalKey(negate(imp.from))), find(literalKey(negate(imp.to))));
    }
    const edges = new Map<string, Set<string>>();
    for (const rule of inferences(IMPLICATIONS.filter((i) => !i.equivalence))) {
      const a = find(literalKey(rule.from));
      const b = find(literalKey(rule.to));
      expect(a, rule.implication.id).not.toBe(b);
      if (!edges.has(a)) edges.set(a, new Set());
      edges.get(a)!.add(b);
    }
    const state = new Map<string, 0 | 1 | 2>();
    const visit = (node: string): boolean => {
      if (state.get(node) === 1) return true;
      if (state.get(node) === 2) return false;
      state.set(node, 1);
      for (const next of edges.get(node) ?? []) if (visit(next)) return true;
      state.set(node, 2);
      return false;
    };
    for (const node of edges.keys()) expect(visit(node), node).toBe(false);
  });

  it('lets no single assumption refute itself', () => {
    for (const id of ids) {
      for (const value of [true, false]) {
        const result = closure([lit(id, value)]);
        expect(result.contradiction, `${id}=${value}`).toBeNull();
        expect(result.values.get(id)).toBe(value);
      }
    }
  });

  it('forces nothing from no assumptions', () => {
    const result = closure([]);
    expect(result.values.size).toBe(0);
    expect(result.open).toEqual(ids);
    expect(result.contradiction).toBeNull();
  });

  it('P = NP ends cryptography, ETH and SETH, and collapses the hierarchy', () => {
    const result = closure([lit('p-eq-np', true)]);
    expect(result.contradiction).toBeNull();
    const expected: [StatementId, boolean][] = [
      ['p-neq-np', false],
      ['sat-poly', true],
      ['owf', false],
      ['pkc', false],
      ['eth', false],
      ['seth', false],
      ['subexp-3sat', true],
      ['ph-collapses', true],
      ['np-eq-conp', true],
      ['np-in-ppoly', true],
      ['p-eq-bpp', true],
      ['np-not-in-bqp', false],
    ];
    for (const [id, value] of expected) expect(result.values.get(id), id).toBe(value);
    // Circuit lower bounds for E are the one statement P = NP does not reach here.
    expect(result.open).toEqual(['e-needs-circuits']);
  });

  it('“ETH is false” forces only “SETH is false”: P versus NP stays open', () => {
    const result = closure([lit('eth', false)]);
    expect(result.contradiction).toBeNull();
    expect(result.values.get('seth')).toBe(false);
    expect(result.values.get('subexp-3sat')).toBe(true);
    expect([...result.values.keys()].sort()).toEqual(['eth', 'seth', 'subexp-3sat']);
    for (const id of ['p-eq-np', 'p-neq-np', 'owf', 'p-eq-bpp', 'pkc', 'sat-poly', 'ph-collapses'] as const) {
      expect(result.values.has(id), id).toBe(false);
      expect(result.open).toContain(id);
    }
    // The same through the equivalent node, as the 2026 papers phrase it.
    expect(closure([lit('subexp-3sat', true)]).open).toEqual(result.open);
  });

  it('reports a contradiction, with both chains, for P = NP together with one-way functions', () => {
    const result = closure([lit('p-eq-np', true), lit('owf', true)]);
    const clash = result.contradiction;
    expect(clash).not.toBeNull();
    for (const [chain, value] of [
      [clash!.chainTrue, true],
      [clash!.chainFalse, false],
    ] as const) {
      expect(chain.length).toBeGreaterThanOrEqual(1);
      // Each chain starts at an assumption and ends at the clashing statement.
      expect(chain[0].via).toBeNull();
      expect(['p-eq-np', 'owf']).toContain(chain[0].literal.id);
      expect(chain[0].literal.value).toBe(true);
      const last = chain[chain.length - 1].literal;
      expect(last).toEqual({ id: clash!.statement, value });
      // Every later step follows from the one before by a listed implication.
      for (let i = 1; i < chain.length; i++) {
        const via = chain[i].via!;
        expect(via.from).toEqual(chain[i - 1].literal);
        expect(via.to).toEqual(chain[i].literal);
        expect(IMPLICATIONS).toContain(via.implication);
      }
    }
    expect(clash!.chainTrue.length + clash!.chainFalse.length).toBeGreaterThan(2);
    // Consistent pairs are not flagged.
    expect(closure([lit('owf', true), lit('eth', false)]).contradiction).toBeNull();
    expect(closure([lit('eth', true), lit('p-eq-np', true)]).contradiction).not.toBeNull();
    expect(closure([lit('seth', true), lit('subexp-3sat', true)]).contradiction).not.toBeNull();
  });

  it('gives every chain as a valid derivation', () => {
    const result = closure([lit('ph-collapses', false)]);
    expect(result.values.get('p-eq-np')).toBe(false);
    expect(result.values.get('np-eq-conp')).toBe(false);
    expect(result.values.get('np-in-ppoly')).toBe(false);
    expect(result.values.get('p-neq-np')).toBe(true);
    for (const [id, chain] of result.chains) {
      expect(chain[0].via).toBeNull();
      expect(chain[chain.length - 1].literal).toEqual({ id, value: result.values.get(id) });
      for (let i = 1; i < chain.length; i++) expect(chain[i].via!.from).toEqual(chain[i - 1].literal);
    }
  });

  it('has presets that are consistent and do what they say', () => {
    expect(unique(PRESETS.map((p) => p.id))).toBe(true);
    for (const preset of PRESETS) expect(closure(preset.assumptions).contradiction, preset.id).toBeNull();
    const owf = closure(PRESETS.find((p) => p.id === 'owf')!.assumptions);
    expect(owf.values.get('p-neq-np')).toBe(true);
    expect(owf.values.has('pkc')).toBe(false);
    expect(owf.values.has('eth')).toBe(false);
    expect(closure(PRESETS.find((p) => p.id === 'eth-false')!.assumptions).values.has('p-eq-np')).toBe(false);
  });

  it('agrees with a brute-force search over all truth assignments', () => {
    // A literal is forced by an assumption exactly when it holds in every assignment
    // that satisfies all the implications and the assumption.
    const models: boolean[][] = [];
    for (let mask = 0; mask < 2 ** ids.length; mask++) {
      const world = ids.map((_, i) => Math.floor(mask / 2 ** i) % 2 === 1);
      const holds = (l: Literal) => world[ids.indexOf(l.id)] === l.value;
      const ok = IMPLICATIONS.every((imp) => (imp.equivalence ? holds(imp.from) === holds(imp.to) : !holds(imp.from) || holds(imp.to)));
      if (ok) models.push(world);
    }
    expect(models.length).toBeGreaterThan(1);
    for (const id of ids) {
      for (const value of [true, false]) {
        const consistent = models.filter((w) => w[ids.indexOf(id)] === value);
        expect(consistent.length).toBeGreaterThan(0);
        const result = closure([lit(id, value)]);
        ids.forEach((other, j) => {
          const allTrue = consistent.every((w) => w[j]);
          const allFalse = consistent.every((w) => !w[j]);
          const forced = allTrue ? true : allFalse ? false : undefined;
          expect(result.values.get(other), `${id}=${value} ⇒ ${other}`).toBe(forced);
        });
      }
    }
  });
});

describe('2-SAT by strongly connected components', () => {
  it('agrees with brute force on 300 random 2-CNFs, within the stated operation bound', () => {
    const rng = mulberry32(2026);
    let satisfiable = 0;
    for (let trial = 0; trial < 300; trial++) {
      const n = 2 + Math.floor(rng() * 11);
      const m = 1 + Math.floor(rng() * 2.5 * n);
      const formula = randomKCnf(n, m, 2, rng);
      const result = solveTwoSat(formula);
      const brute = bruteForceSolve(formula);
      expect(result.satisfiable, `trial ${trial}`).toBe(brute.solution !== null);
      expect(result.operations).toBeLessThanOrEqual(twoSatOperationBound(n, m));
      if (result.satisfiable) {
        satisfiable++;
        expect(isSatisfied(formula, result.solution!)).toBe(true);
        expect(result.conflict).toBeNull();
      } else {
        expect(result.solution).toBeNull();
        expect(result.conflict).toBeGreaterThanOrEqual(1);
      }
    }
    // The sample exercises both answers.
    expect(satisfiable).toBeGreaterThan(50);
    expect(satisfiable).toBeLessThan(250);
  });

  it('uses a number of operations linear in the size of the formula', () => {
    const rng = mulberry32(7);
    for (const n of [100, 1000, 10000, 40000]) {
      const m = n;
      const result = solveTwoSat(randomKCnf(n, m, 2, rng));
      expect(result.operations).toBeLessThanOrEqual(twoSatOperationBound(n, m));
      expect(result.operations).toBeGreaterThanOrEqual(n + 2 * m);
      if (result.satisfiable) expect(result.solution).toHaveLength(n + 1);
    }
    expect(twoSatOperationBound(10, 20)).toBe(110);
  });

  it('handles unit clauses, forced chains and plain contradictions', () => {
    expect(solveTwoSat({ n: 1, clauses: [[1], [-1]] }).satisfiable).toBe(false);
    const chain = solveTwoSat({ n: 4, clauses: [[1], [-1, 2], [-2, 3], [-3, 4]] });
    expect(chain.solution).toEqual([false, true, true, true, true]);
    const square = { n: 2, clauses: [[1, 2], [1, -2], [-1, 2], [-1, -2]] };
    expect(solveTwoSat(square).satisfiable).toBe(false);
    expect(() => solveTwoSat({ n: 3, clauses: [[1, 2, 3]] })).toThrow();
  });
});

describe('width two against width three', () => {
  it('solves both formulas at every size the demo uses, and is reproducible', () => {
    for (const n of COMPARISON_SIZES) {
      for (let seed = 1; seed <= 3; seed++) {
        const run = compareWidths(n, seed);
        expect(run).toEqual(compareWidths(n, seed));
        expect(run.twoSatOperations).toBeLessThanOrEqual(run.twoSatBound);
        expect(run.twoSatBound).toBe(7 * n);
        expect(run.threeSatClauses).toBe(Math.round(4.26 * n));
        expect(run.threeSatDecisions).toBeGreaterThanOrEqual(1);
        expect(run.threeSatDecisions).toBeLessThanOrEqual(COMPARISON_NODE_CAP + 1);
        // Search never needs more decisions than there are assignments.
        expect(run.threeSatDecisions).toBeLessThan(2 ** n);
      }
    }
    expect(Math.max(...COMPARISON_SIZES)).toBeLessThanOrEqual(60);
  });

  it('solves a large 2-SAT formula within the linear bound', () => {
    const big = bigTwoSat(20000, 1);
    expect(big.operations).toBeLessThanOrEqual(big.bound);
    expect(big.bound).toBe(140000);
    expect(median([5, 1, 9])).toBe(5);
    expect(median([4, 1, 9, 7])).toBe(7);
    expect(median([])).toBe(0);
  });
});

describe('XOR-SAT by Gaussian elimination', () => {
  it('agrees with brute force on 300 random systems, within the stated operation bound', () => {
    const rng = mulberry32(99);
    let satisfiable = 0;
    for (let trial = 0; trial < 300; trial++) {
      const n = 2 + Math.floor(rng() * 9);
      const m = 1 + Math.floor(rng() * 1.6 * n);
      const system = randomXorSystem(n, m, 3, rng);
      const result = solveXorSat(system);
      let count = 0;
      for (let mask = 0; mask < 2 ** n; mask++) {
        const assignment = [false, ...Array.from({ length: n }, (_, i) => Math.floor(mask / 2 ** i) % 2 === 1)];
        if (xorSatisfied(system, assignment)) count++;
      }
      expect(result.satisfiable, `trial ${trial}`).toBe(count > 0);
      expect(result.operations).toBeLessThanOrEqual(xorOperationBound(n, m));
      if (result.satisfiable) {
        satisfiable++;
        expect(xorSatisfied(system, result.solution!)).toBe(true);
        expect(count).toBe(2 ** (n - result.rank));
      }
    }
    expect(satisfiable).toBeGreaterThan(50);
    expect(satisfiable).toBeLessThan(290);
  });

  it('works at the largest size the demo uses', () => {
    const rng = mulberry32(5);
    for (let trial = 0; trial < 20; trial++) {
      const system = randomXorSystem(30, 28, 3, rng);
      const result = solveXorSat(system);
      expect(result.operations).toBeLessThanOrEqual(xorOperationBound(30, 28));
      if (result.satisfiable) expect(xorSatisfied(system, result.solution!)).toBe(true);
    }
    expect(solveXorSat({ n: 2, equations: [{ variables: [1, 2], rhs: 1 }, { variables: [1, 2], rhs: 0 }] }).satisfiable).toBe(false);
    expect(() => solveXorSat({ n: 31, equations: [] })).toThrow();
  });
});

describe('the proof-claim inspector', () => {
  it('maps every feature to an obstacle with a theorem and a source', () => {
    expect(unique(FEATURES.map((f) => f.id))).toBe(true);
    expect(unique(OBSTACLES.map((o) => o.id))).toBe(true);
    expect(FEATURES).toHaveLength(8);
    const slugs = PNP_PAGES.map((p) => p.slug);
    for (const feature of FEATURES) {
      const obstacle = obstacleById(feature.obstacle);
      expect(obstacle.theorem.length && obstacle.verdict.length && obstacle.people.length, feature.id).toBeGreaterThan(0);
      expect(isHttps(obstacle.source), feature.id).toBe(true);
      expect(obstacle.year >= 1970 && obstacle.year <= 2026).toBe(true);
      if (obstacle.lesson) expect(slugs).toContain(obstacle.lesson);
    }
    // Every obstacle can be tripped, and the three barriers are all there.
    for (const obstacle of OBSTACLES) expect(FEATURES.some((f) => f.obstacle === obstacle.id), obstacle.id).toBe(true);
    expect(OBSTACLES.filter((o) => o.kind === 'barrier').map((o) => o.id)).toEqual(['relativisation', 'natural-proofs', 'algebrisation']);
  });

  it('reports the obstacles a description trips', () => {
    expect(inspect([])).toEqual([]);
    const hits = inspect(['covers-easy-problems', 'no-distinguishing-property', 'works-with-oracles']);
    expect(hits.map((h) => h.obstacle.id)).toEqual(['relativisation', 'proves-too-much']);
    expect(hits[1].features.map((f) => f.id)).toEqual(['covers-easy-problems', 'no-distinguishing-property']);
    expect(inspect(FEATURES.map((f) => f.id))).toHaveLength(OBSTACLES.length);
  });

  it('keeps the history panel’s numbers and sources straight', () => {
    expect(WOEGINGER_LIST.entries).toBe(116);
    // One entry carries both tags; two carry none.
    expect(WOEGINGER_LIST.equal + WOEGINGER_LIST.notEqual + WOEGINGER_LIST.undecidable).toBe(WOEGINGER_LIST.entries - 1);
    expect(WOEGINGER_LIST.equal).toBeGreaterThan(WOEGINGER_LIST.notEqual);
    expect(isHttps(WOEGINGER_LIST.source)).toBe(true);
    expect(EIGHT_SIGNS_PARAPHRASED).toHaveLength(8);
    for (const sign of EIGHT_SIGNS_PARAPHRASED) if (sign.feature) expect(FEATURES.map((f) => f.id)).toContain(sign.feature);
    expect(isHttps(EIGHT_SIGNS_SOURCE.source)).toBe(true);
    expect(LEAN_GUARANTEES.some((g) => g.holds) && LEAN_GUARANTEES.some((g) => !g.holds)).toBe(true);
  });
});
