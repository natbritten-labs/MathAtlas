import { describe, expect, it } from 'vitest';
import {
  BARRIERS, QUERY_STRATEGIES, TABLE_PROPERTIES, TECHNIQUES, TOY_STATE_BITS, adversaryReveal, algebraicDegree,
  arithmetise, averageSensitivity, buildOracle, cubePoint, drawFromUrn, evaluateArithmetised, evaluatePolynomial,
  evaluateWireCircuit, formatClauseFactor, formatTerms, formulaAt, guessingMachine, imbalance,
  largestFourierCoefficient, oracleFromSet, oracleKey, randomFormulaFunction, randomFunction, restrictRows,
  restrictionSurvival, runStrategy, searchWithQuantifiedOracle, sumOverCube, survivalRestrictions,
  thresholdAdvantage, toyCircuitBound, toyPrf, toyPrfBit, toyPrfCircuit, type PropertyId, type QueryStrategy,
  type Urn,
} from '@/lib/pnp/barriers';
import { bruteForceSolve, countSolutions, isSatisfied, mulberry32, randomKCnf } from '@/lib/complexity/cnf';
import { parityRows, popcount, rowsOf, type Rows } from '@/lib/pnp/lower-bounds';

const NOTHING = () => false;

describe('the one-length game against the adversary', () => {
  it('defeats every listed strategy at every budget below 2ⁿ', () => {
    for (const strategy of QUERY_STRATEGIES) {
      for (let n = 3; n <= 7; n++) {
        for (let q = 0; q < 2 ** n; q += n === 7 ? 5 : 1) {
          const { queries, verdict } = runStrategy(strategy, n, NOTHING, q);
          expect(queries.length).toBeLessThanOrEqual(q);
          const opened = queries.filter((query) => query.length === n).map((query) => query.index);
          const reveal = adversaryReveal(n, opened, verdict)!;
          expect(reveal).not.toBeNull();
          // Consistent: nothing the strategy was told is "not in B" is in B.
          for (const index of opened) expect(reveal.members).not.toContain(index);
          for (const index of reveal.members) expect(index >= 0 && index < 2 ** n).toBe(true);
          expect(reveal.truth).toBe(reveal.members.length > 0);
          expect(reveal.truth).not.toBe(verdict);
        }
      }
    }
  });

  it('defeats 1,000 random query sequences, whichever verdict they reach', () => {
    const rng = mulberry32(11);
    for (let trial = 0; trial < 1000; trial++) {
      const n = 3 + Math.floor(rng() * 4);
      const q = Math.floor(rng() * 2 ** n);
      const opened = Array.from({ length: q }, () => Math.floor(rng() * 2 ** n));
      for (const verdict of [true, false]) {
        const reveal = adversaryReveal(n, opened, verdict)!;
        expect(reveal.members.some((index) => opened.includes(index))).toBe(false);
        expect(reveal.truth).toBe(!verdict);
        expect(reveal.members.length).toBe(verdict ? 0 : 1);
      }
    }
  });

  it('gives up only when every string was opened and the answer was no', () => {
    const all = Array.from({ length: 16 }, (_, i) => i);
    expect(adversaryReveal(4, all, false)).toBeNull();
    expect(adversaryReveal(4, all, true)).toEqual({ members: [], truth: false });
    expect(adversaryReveal(4, all.slice(1), false)).toEqual({ members: [0], truth: true });
  });

  it('the runner refuses a strategy that overspends', () => {
    const greedy: QueryStrategy = {
      ...QUERY_STRATEGIES[0],
      decide: (n, _budget, ask) => {
        for (let i = 0; i < 2 ** n; i++) ask(n, i);
        return false;
      },
    };
    expect(() => runStrategy(greedy, 4, NOTHING, 5)).toThrow();
  });
});

describe('the staged oracle', () => {
  const orders = [
    QUERY_STRATEGIES,
    [...QUERY_STRATEGIES].reverse(),
    [...QUERY_STRATEGIES.slice(2), ...QUERY_STRATEGIES.slice(0, 2)],
    [...QUERY_STRATEGIES, ...QUERY_STRATEGIES],
  ];

  it('defeats every listed machine on its own fresh length', () => {
    for (const order of orders) {
      const { stages, members } = buildOracle(order);
      const oracle = oracleFromSet(members);
      expect(stages.length).toBe(order.length);
      let touched = 1;
      stages.forEach((stage, i) => {
        expect(stage.strategy).toBe(order[i]);
        expect(stage.n).toBeGreaterThan(touched);
        expect(stage.budget).toBe(stage.strategy.budget(stage.n));
        expect(stage.budget).toBeLessThan(2 ** stage.n);
        // The machine's verdict is wrong about the finished oracle.
        const truth = guessingMachine(oracle, stage.n).accepts;
        expect(stage.truth).toBe(truth);
        expect(stage.verdict).not.toBe(truth);
        if (stage.planted !== null) {
          expect(members.has(oracleKey(stage.n, stage.planted))).toBe(true);
          expect(stage.queries.some((q) => q.length === stage.n && q.index === stage.planted)).toBe(false);
        }
        touched = Math.max(stage.n, ...stage.queries.map((q) => q.length));
      });
      expect(members.size).toBe(stages.filter((s) => s.planted !== null).length);
    }
  });

  it('later stages never change an answer an earlier machine received', () => {
    for (const order of orders) {
      const { stages, members } = buildOracle(order);
      const oracle = oracleFromSet(members);
      for (const stage of stages) {
        const again = runStrategy(stage.strategy, stage.n, oracle);
        expect(again.queries).toEqual(stage.queries);
        expect(again.verdict).toBe(stage.verdict);
      }
    }
  });

  it('includes both ways of losing, and a machine that hears a yes about a shorter string', () => {
    const { stages } = buildOracle(QUERY_STRATEGIES);
    expect(stages.some((s) => s.verdict && s.planted === null)).toBe(true);
    expect(stages.some((s) => !s.verdict && s.planted !== null)).toBe(true);
    expect(stages.some((s) => s.queries.some((q) => q.answer && q.length < s.n))).toBe(true);
    expect(stages.some((s) => s.queries.some((q) => q.length > s.n))).toBe(true);
    expect(stages.map((s) => s.n)).toEqual([5, 6, 10, 11, 12]);
  });

  it('the guessing machine is right on every length', () => {
    const { members } = buildOracle(QUERY_STRATEGIES);
    const oracle = oracleFromSet(members);
    for (let n = 1; n <= 14; n++) {
      const truth = [...members].some((key) => key.startsWith(`${n}:`));
      const { accepts, witness } = guessingMachine(oracle, n);
      expect(accepts).toBe(truth);
      if (accepts) expect(members.has(oracleKey(n, witness!))).toBe(true);
      else expect(witness).toBeNull();
    }
  });
});

describe('search with an oracle for quantified formulas', () => {
  it('finds a satisfying assignment with at most n + 1 calls, or reports none with one', () => {
    const rng = mulberry32(5);
    let satisfiable = 0;
    for (let trial = 0; trial < 120; trial++) {
      const n = 4 + (trial % 3);
      const formula = randomKCnf(n, 3 + Math.floor(rng() * 10 * n), 3, rng);
      const { calls, witness } = searchWithQuantifiedOracle(formula);
      const brute = bruteForceSolve(formula).solution;
      expect(witness !== null).toBe(brute !== null);
      expect(calls[0].fixed).toEqual([]);
      if (witness) {
        satisfiable++;
        expect(isSatisfied(formula, witness)).toBe(true);
        expect(calls.length).toBe(n + 1);
      } else expect(calls.length).toBe(1);
    }
    expect(satisfiable).toBeGreaterThan(20);
    expect(satisfiable).toBeLessThan(100);
  });
});

// Brute-force definitions, written independently of the library's transforms.
function bruteFourier(rows: Rows): number {
  let best = 0;
  for (let s = 0; s < rows.length; s++) {
    let sum = 0;
    for (let x = 0; x < rows.length; x++) sum += (rows[x] + popcount(x & s)) % 2 === 0 ? 1 : -1;
    best = Math.max(best, Math.abs(sum) / rows.length);
  }
  return best;
}

function bruteDegree(rows: Rows): number {
  let degree = 0;
  for (let s = 0; s < rows.length; s++) {
    let coefficient = 0;
    for (let x = 0; x < rows.length; x++) if ((x & ~s) === 0) coefficient ^= rows[x];
    if (coefficient) degree = Math.max(degree, popcount(s));
  }
  return degree;
}

function bruteSensitivity(rows: Rows, n: number): number {
  let edges = 0;
  for (let x = 0; x < rows.length; x++) {
    for (let i = 0; i < n; i++) if (!((x >> i) & 1) && rows[x] !== rows[x | (1 << i)]) edges++;
  }
  return (2 * edges) / rows.length;
}

/** Decision-tree depth by plain recursion over partial assignments. */
function bruteDepth(m: number, f: (y: number) => number, fixed = 0, values = 0): number {
  let constant = true;
  let first = -1;
  for (let y = 0; y < 1 << m; y++) {
    if ((y & fixed) !== values) continue;
    if (first < 0) first = f(y);
    else if (f(y) !== first) constant = false;
  }
  if (constant) return 0;
  let best = Infinity;
  for (let i = 0; i < m; i++) {
    if ((fixed >> i) & 1) continue;
    const bit = 1 << i;
    best = Math.min(best, 1 + Math.max(bruteDepth(m, f, fixed | bit, values), bruteDepth(m, f, fixed | bit, values | bit)));
  }
  return best;
}

function bruteSurvival(rows: Rows, n: number): number {
  let total = 0;
  for (const r of survivalRestrictions(n)) {
    const free: number[] = [];
    for (let i = 0; i < n; i++) if ((r.free >> i) & 1) free.push(i);
    total += bruteDepth(free.length, (y) => {
      let x = 0;
      for (let i = 0; i < n; i++) {
        const j = free.indexOf(i);
        if (j >= 0 ? (y >> j) & 1 : (r.values >> i) & 1) x |= 1 << i;
      }
      return rows[x];
    });
  }
  return total / survivalRestrictions(n).length;
}

describe('properties of truth tables', () => {
  it('match brute-force definitions on random tables of 4 and 5 inputs', () => {
    const rng = mulberry32(3);
    for (const n of [4, 5]) {
      for (let trial = 0; trial < 40; trial++) {
        const rows = trial % 2 ? randomFunction(n, rng) : randomFormulaFunction(n, 2 + (trial % 9), rng);
        const ones = rows.reduce((a, b) => a + b, 0);
        expect(imbalance(rows)).toBeCloseTo(Math.abs(ones / rows.length - 0.5), 12);
        expect(averageSensitivity(rows)).toBeCloseTo(bruteSensitivity(rows, n), 12);
        expect(largestFourierCoefficient(rows)).toBeCloseTo(bruteFourier(rows), 12);
        expect(algebraicDegree(rows)).toBe(bruteDegree(rows));
        expect(restrictionSurvival(rows)).toBeCloseTo(bruteSurvival(rows, n), 12);
      }
    }
  });

  it('give the textbook values for parity, AND and a constant', () => {
    const parity = parityRows(8);
    expect(imbalance(parity)).toBe(0);
    expect(averageSensitivity(parity)).toBe(8);
    expect(largestFourierCoefficient(parity)).toBe(1);
    expect(algebraicDegree(parity)).toBe(1);
    expect(restrictionSurvival(parity)).toBe(4);
    const and = rowsOf(8, (x) => x === 255);
    expect(algebraicDegree(and)).toBe(8);
    expect(averageSensitivity(and)).toBeCloseTo(16 / 256, 12);
    expect(restrictionSurvival(and)).toBeLessThan(1);
    const zero = rowsOf(8, () => 0);
    expect([imbalance(zero), averageSensitivity(zero), algebraicDegree(zero), restrictionSurvival(zero)]).toEqual([0.5, 0, 0, 0]);
    expect(largestFourierCoefficient(zero)).toBe(1);
  });

  it('stay within the stated maximum, and the fixed restrictions free half the inputs', () => {
    const rng = mulberry32(9);
    for (const n of [4, 5, 8]) {
      for (const r of survivalRestrictions(n)) {
        expect(popcount(r.free)).toBe(Math.floor(n / 2));
        expect(r.values & r.free).toBe(0);
        expect(restrictRows(parityRows(n), r).length).toBe(1 << Math.floor(n / 2));
      }
      for (let trial = 0; trial < 20; trial++) {
        const rows = randomFunction(n, rng);
        for (const property of TABLE_PROPERTIES) {
          const value = property.compute(rows);
          expect(value).toBeGreaterThanOrEqual(0);
          expect(value).toBeLessThanOrEqual(property.max(n));
          if (property.integer) expect(Number.isInteger(value)).toBe(true);
        }
      }
    }
  });

  it('the threshold advantage is the best single-threshold test', () => {
    const rng = mulberry32(21);
    for (let trial = 0; trial < 50; trial++) {
      const a = Array.from({ length: 1 + Math.floor(rng() * 12) }, () => Math.floor(rng() * 8));
      const b = Array.from({ length: 1 + Math.floor(rng() * 12) }, () => Math.floor(rng() * 8) + (trial % 3));
      let best = 0;
      for (let t = -1; t <= 12; t++) {
        const share = (list: number[]) => list.filter((v) => v <= t).length / list.length;
        best = Math.max(best, Math.abs(share(a) - share(b)));
      }
      expect(thresholdAdvantage(a, b)).toBeCloseTo(best, 12);
      expect(thresholdAdvantage(b, a)).toBeCloseTo(best, 12);
    }
    expect(thresholdAdvantage([1, 2, 3], [1, 2, 3])).toBe(0);
    expect(thresholdAdvantage([1, 2, 3], [4, 5])).toBe(1);
    expect(thresholdAdvantage([], [4, 5])).toBe(0);
  });
});

describe('three urns of functions of 8 inputs', () => {
  const rng = mulberry32(2026);
  const sample = (urn: Urn) => {
    const values = Object.fromEntries(TABLE_PROPERTIES.map((p) => [p.id, [] as number[]])) as Record<PropertyId, number[]>;
    for (let i = 0; i < 400; i++) {
      const rows = drawFromUrn(urn, 8, 16, rng);
      for (const property of TABLE_PROPERTIES) values[property.id].push(property.compute(rows));
    }
    return values;
  };
  const random = sample('random');
  const formula = sample('formula');
  const toy = sample('toy');
  const again = sample('random');
  const advantage = (a: Record<PropertyId, number[]>, b: Record<PropertyId, number[]>, id: PropertyId) =>
    thresholdAdvantage(a[id], b[id]);

  it('random functions and small formulas are separated cleanly', () => {
    // Measured: sensitivity, best parity and restriction 1.00; balance 0.88; degree 0.86.
    expect(advantage(random, formula, 'sensitivity')).toBeGreaterThan(0.95);
    expect(advantage(random, formula, 'fourier')).toBeGreaterThan(0.95);
    expect(advantage(random, formula, 'survival')).toBeGreaterThan(0.95);
    expect(advantage(random, formula, 'balance')).toBeGreaterThan(0.8);
  });

  it('the simple properties do not tell the toy family from random', () => {
    // Measured: sensitivity 0.04, restriction 0.19, balance 0.18, best parity 0.26. Balance and
    // best parity carry a floor of their own: a function of degree below 8 has an even number of 1s.
    expect(advantage(random, toy, 'sensitivity')).toBeLessThan(0.15);
    expect(advantage(random, toy, 'balance')).toBeLessThan(0.25);
    expect(advantage(random, toy, 'survival')).toBeLessThan(0.3);
    expect(advantage(random, toy, 'fourier')).toBeLessThan(0.4);
    // Two samples from the same urn, for scale.
    for (const property of TABLE_PROPERTIES) expect(advantage(random, again, property.id)).toBeLessThan(0.15);
  });

  it('the low-degree test cracks the toy family', () => {
    expect(advantage(random, toy, 'degree')).toBeGreaterThan(0.99);
    expect(Math.max(...toy.degree)).toBeLessThanOrEqual(4);
    expect(Math.min(...random.degree)).toBeGreaterThanOrEqual(6);
  });
});

describe('the toy keyed family', () => {
  it('the fast table agrees with the tree walk', () => {
    const rng = mulberry32(8);
    for (const n of [5, 8]) {
      for (let trial = 0; trial < 20; trial++) {
        const key = Math.floor(rng() * 2 ** TOY_STATE_BITS);
        const rows = toyPrf(key, n);
        for (let x = 0; x < rows.length; x++) expect(rows[x]).toBe(toyPrfBit(key, x, n));
      }
    }
  });

  it('is computed by an XOR/AND/NOT circuit within the stated size', () => {
    const rng = mulberry32(13);
    for (const n of [5, 8]) {
      for (let trial = 0; trial < 40; trial++) {
        const key = Math.floor(rng() * 2 ** TOY_STATE_BITS);
        const circuit = toyPrfCircuit(key, n);
        expect(circuit.gates.length).toBeLessThanOrEqual(toyCircuitBound(n));
        circuit.gates.forEach((g, k) => {
          expect(['XOR', 'AND', 'NOT']).toContain(g.op);
          expect(Math.max(g.a, g.b)).toBeLessThan(n + k);
        });
        const rows = toyPrf(key, n);
        for (let x = 0; x < rows.length; x++) expect(evaluateWireCircuit(circuit, x)).toBe(rows[x]);
      }
    }
    expect(toyCircuitBound(8)).toBe(480);
    expect(toyCircuitBound(16) - toyCircuitBound(8)).toBe(8 * TOY_STATE_BITS);
  });

  it('different keys give different functions', () => {
    const tables = new Set<string>();
    for (let key = 1; key <= 200; key++) tables.add(toyPrf(key * 2654435761, 8).join(''));
    expect(tables.size).toBeGreaterThan(195);
  });
});

describe('arithmetisation', () => {
  it('agrees with the formula on every Boolean point, and sums to the number of solutions', () => {
    const rng = mulberry32(17);
    for (let trial = 0; trial < 200; trial++) {
      const n = 3 + (trial % 2);
      const p = [7, 17, 31, 101][trial % 4];
      const formula = randomKCnf(n, 2 + (trial % 3), 3, rng);
      // Some clauses repeat a variable, which raises the degree but must not change the values.
      if (trial % 5 === 0) formula.clauses[0] = [1, 1, -2];
      const poly = arithmetise(formula, p);
      let count = 0;
      for (let index = 0; index < 2 ** n; index++) {
        const point = cubePoint(n, index);
        const truth = formulaAt(formula, point) ? 1 : 0;
        count += truth;
        expect(evaluateArithmetised(formula, point, p)).toBe(truth);
        expect(evaluatePolynomial(poly, point)).toBe(truth);
      }
      expect(count).toBe(countSolutions(formula));
      expect(sumOverCube(formula, p)).toBe(countSolutions(formula) % p);
      // Away from the cube, the expanded polynomial and the product of clause factors still agree.
      for (let k = 0; k < 10; k++) {
        const point = Array.from({ length: n }, () => Math.floor(rng() * p));
        expect(evaluatePolynomial(poly, point)).toBe(evaluateArithmetised(formula, point, p));
      }
    }
  });

  it('takes values off the cube that no truth table lists', () => {
    const formula = { n: 3, clauses: [[1, 2, 3], [-1, -2, 3]] };
    const values = new Set<number>();
    for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) values.add(evaluateArithmetised(formula, [a, b, 3], 7));
    expect(values.size).toBeGreaterThan(2);
  });

  it('prints clause factors and expanded terms', () => {
    expect(formatClauseFactor([1, -2, 3])).toBe('1 − (1 − x₁)·x₂·(1 − x₃)');
    expect(formatTerms(arithmetise({ n: 2, clauses: [[1, 2]] }, 7))).toEqual(['x₁', 'x₂', '6x₁x₂']);
    expect(formatTerms(arithmetise({ n: 2, clauses: [[1, 1]] }, 7))).toEqual(['2x₁', '6x₁²']);
    expect(formatTerms(arithmetise({ n: 1, clauses: [[1], [-1]] }, 7))).toEqual(['x₁', '6x₁²']);
    expect(formatTerms(arithmetise({ n: 1, clauses: [] }, 7))).toEqual(['1']);
  });
});

describe('the table of techniques and barriers', () => {
  it('has an entry for every cell', () => {
    expect(BARRIERS.map((b) => [b.id, b.year])).toEqual([['relativisation', 1975], ['natural', 1994], ['algebrisation', 2008]]);
    expect(TECHNIQUES.length).toBe(5);
    expect(new Set(TECHNIQUES.map((t) => t.id)).size).toBe(5);
    for (const technique of TECHNIQUES) {
      expect(technique.achieved.length).toBeGreaterThan(10);
      expect(Object.keys(technique.cells).sort()).toEqual(BARRIERS.map((b) => b.id).sort());
      for (const barrier of BARRIERS) {
        const cell = technique.cells[barrier.id];
        expect(['blocked', 'passes', 'unknown']).toContain(cell.status);
        expect(cell.note.length).toBeGreaterThan(20);
      }
    }
  });

  it('records the facts the lesson relies on', () => {
    const cell = (t: string, b: 'relativisation' | 'natural' | 'algebrisation') => TECHNIQUES.find((x) => x.id === t)!.cells[b].status;
    expect(cell('diagonalisation', 'relativisation')).toBe('blocked');
    expect(cell('combinatorial', 'natural')).toBe('blocked');
    expect(cell('arithmetisation', 'relativisation')).toBe('passes');
    expect(cell('arithmetisation', 'algebrisation')).toBe('blocked');
    expect(BARRIERS.map((b) => cell('ironic', b.id))).toEqual(['passes', 'passes', 'passes']);
    // Only the natural proofs barrier is conditional.
    expect(BARRIERS.filter((b) => b.conditional).map((b) => b.id)).toEqual(['natural']);
  });
});
