import { describe, expect, it, vi } from 'vitest';
import { mulberry32, randomKCnf } from '@/lib/complexity/cnf';
import { findHamiltonianPath, isVertexCover, minVertexCover, randomGraph, cycleGraph, PETERSEN } from '@/lib/pnp/graphs';
import {
  THRESHOLDS,
  TSP_HARD_CASE,
  advanceHeldKarp,
  bruteForceTsp,
  christofidesTour,
  corruptCells,
  countSatisfied,
  createHeldKarp,
  derandomise,
  distanceMatrix,
  doubleTreeTour,
  edgesLength,
  eulerCircuit,
  expectedSatisfied,
  fourierCoefficients,
  gapSeparates,
  gapTspDecides,
  gapTspDistances,
  gapTspFloor,
  greedySetCover,
  greedyTrapSystem,
  harmonic,
  heldKarp,
  heldKarpTour,
  isSetCover,
  isTour,
  knapsackExact,
  knapsackScheme,
  largestSetSize,
  linearFunction,
  linearityTestAccepts,
  matchingVertexCover,
  maxSatisfiable,
  minSetCover,
  minWeightPerfectMatching,
  minimumSpanningTree,
  nearestLinear,
  oddDegreeVertices,
  randomAssignmentHistogram,
  randomKnapsack,
  randomSetSystem,
  rejectionFromFourier,
  rejectionProbability,
  sevenEighthsFormula,
  shortcut,
  survivalProbability,
  tourLength,
  type Point,
} from '@/lib/pnp/approximation';

const TRIALS = 200;
const EPS = 1e-9;

const randomPoints = (n: number, rng: () => number): Point[] => Array.from({ length: n }, () => [rng(), rng()] as Point);

// Exhaustive checks here take about a second locally and several on CI runners.
vi.setConfig({ testTimeout: 30_000 });

describe('travelling salesman', () => {
  it('Held–Karp equals brute force over permutations for n ≤ 8', () => {
    const rng = mulberry32(1);
    for (let trial = 0; trial < TRIALS; trial++) {
      const n = 1 + Math.floor(rng() * 8);
      const d = distanceMatrix(randomPoints(n, rng));
      const exact = heldKarp(d);
      const brute = bruteForceTsp(d);
      expect(isTour(n, exact.tour)).toBe(true);
      expect(exact.length).toBeCloseTo(brute.length, 9);
      expect(tourLength(d, exact.tour)).toBeCloseTo(exact.length, 9);
    }
  });

  it('gives the same answer when run in slices', () => {
    const d = distanceMatrix(randomPoints(11, mulberry32(2)));
    const state = createHeldKarp(d);
    let slices = 1;
    while (advanceHeldKarp(state, 37)) slices++;
    expect(slices).toBe(Math.ceil((state.total - 1) / 37));
    expect(heldKarpTour(state).length).toBeCloseTo(heldKarp(d).length, 9);
  });

  it('the tree-doubling tour is within 2 × optimal and Christofides within 1.5 ×', () => {
    const rng = mulberry32(3);
    let worstDouble = 1;
    let worstChristofides = 1;
    for (let trial = 0; trial < TRIALS; trial++) {
      const n = 3 + Math.floor(rng() * 8);
      const d = distanceMatrix(randomPoints(n, rng));
      const optimum = heldKarp(d).length;
      const tree = minimumSpanningTree(d);
      expect(tree).toHaveLength(n - 1);
      // The lower bound both proofs rest on: a tour minus an edge is a spanning tree.
      expect(edgesLength(d, tree)).toBeLessThanOrEqual(optimum + EPS);

      const doubled = doubleTreeTour(d);
      expect(isTour(n, doubled.tour)).toBe(true);
      expect(doubled.walk).toHaveLength(2 * (n - 1) + 1);
      expect(tourLength(d, doubled.tour)).toBeLessThanOrEqual(2 * optimum + EPS);
      expect(tourLength(d, doubled.tour)).toBeGreaterThanOrEqual(optimum - EPS);

      const christofides = christofidesTour(d);
      expect(isTour(n, christofides.tour)).toBe(true);
      expect(christofides.odd.length % 2).toBe(0);
      expect(christofides.matching).toHaveLength(christofides.odd.length / 2);
      // The second lower bound: the matching costs at most half the optimal tour.
      expect(edgesLength(d, christofides.matching)).toBeLessThanOrEqual(optimum / 2 + EPS);
      expect(christofides.walk).toHaveLength(n - 1 + christofides.matching.length + 1);
      expect(tourLength(d, christofides.tour)).toBeLessThanOrEqual(1.5 * optimum + EPS);
      worstDouble = Math.max(worstDouble, tourLength(d, doubled.tour) / optimum);
      worstChristofides = Math.max(worstChristofides, tourLength(d, christofides.tour) / optimum);
    }
    expect(worstDouble).toBeGreaterThan(1.2);
    expect(worstChristofides).toBeGreaterThan(1.05);
  });

  it('the matching is the cheapest perfect matching on the odd vertices', () => {
    const rng = mulberry32(4);
    for (let trial = 0; trial < 50; trial++) {
      const d = distanceMatrix(randomPoints(6, rng));
      const vertices = [0, 1, 2, 3, 4, 5];
      const cost = edgesLength(d, minWeightPerfectMatching(d, vertices));
      // All 15 perfect matchings of six points.
      let best = Infinity;
      const pair = (rest: number[], total: number) => {
        if (!rest.length) return void (best = Math.min(best, total));
        const [first, ...others] = rest;
        others.forEach((other) => pair(others.filter((v) => v !== other), total + d[first][other]));
      };
      pair(vertices, 0);
      expect(cost).toBeCloseTo(best, 9);
    }
  });

  it('Euler walks use every edge once and short-cuts keep first visits', () => {
    const edges: Array<[number, number]> = [[0, 1], [1, 2], [2, 0], [0, 3], [3, 4], [4, 0]];
    const walk = eulerCircuit(5, edges);
    expect(walk).toHaveLength(edges.length + 1);
    expect(walk[0]).toBe(0);
    expect(walk[walk.length - 1]).toBe(0);
    const used = new Set<string>();
    for (let i = 0; i + 1 < walk.length; i++) used.add([walk[i], walk[i + 1]].sort().join('-'));
    expect(used.size).toBe(edges.length);
    expect(oddDegreeVertices(5, edges)).toEqual([]);
    expect(shortcut([0, 1, 0, 2, 1, 3, 0])).toEqual([0, 1, 2, 3]);
  });

  it('the hard preset pushes both heuristics well above their typical ratios', () => {
    const d = distanceMatrix(TSP_HARD_CASE);
    const optimum = heldKarp(d).length;
    const doubled = tourLength(d, doubleTreeTour(d).tour) / optimum;
    const christofides = tourLength(d, christofidesTour(d).tour) / optimum;
    expect(doubled).toBeGreaterThan(1.5);
    expect(doubled).toBeLessThanOrEqual(2);
    expect(christofides).toBeGreaterThan(1.3);
    expect(christofides).toBeLessThanOrEqual(1.5);
  });
});

describe('vertex cover by maximal matching', () => {
  it('is a valid cover of size at most twice the optimum', () => {
    const rng = mulberry32(5);
    for (let trial = 0; trial < TRIALS; trial++) {
      const g = randomGraph(4 + Math.floor(rng() * 9), 0.15 + 0.5 * rng(), rng);
      const { matching, cover } = matchingVertexCover(g);
      const optimum = minVertexCover(g).length;
      expect(isVertexCover(g, cover)).toBe(true);
      expect(cover).toHaveLength(2 * matching.length);
      expect(new Set(matching.flat()).size).toBe(2 * matching.length);
      // The matching is the lower bound the algorithm can see.
      expect(matching.length).toBeLessThanOrEqual(optimum);
      expect(cover.length).toBeLessThanOrEqual(2 * optimum);
    }
  });

  it('hits the factor 2 exactly on disjoint edges', () => {
    const g = { n: 8, edges: [[0, 1], [2, 3], [4, 5], [6, 7]] as Array<[number, number]> };
    expect(matchingVertexCover(g).cover).toHaveLength(8);
    expect(minVertexCover(g)).toHaveLength(4);
  });
});

describe('MAX-3SAT', () => {
  it('conditional expectations guarantee 7/8 and never let the expectation drop', () => {
    const rng = mulberry32(6);
    for (let trial = 0; trial < TRIALS; trial++) {
      const n = 4 + Math.floor(rng() * 9);
      const formula = randomKCnf(n, 10 + Math.floor(rng() * 40), 3, rng);
      const m = formula.clauses.length;
      const { bits, start, steps } = derandomise(formula);
      expect(start).toBeCloseTo((7 / 8) * m, 9);
      let previous = start;
      for (const step of steps) {
        expect((step.ifTrue + step.ifFalse) / 2).toBeCloseTo(previous, 9);
        expect(step.expected).toBeGreaterThanOrEqual(previous - EPS);
        previous = step.expected;
      }
      const achieved = countSatisfied(formula, bits);
      expect(achieved).toBeCloseTo(previous, 9);
      expect(achieved).toBeGreaterThanOrEqual((7 / 8) * m);
      expect(achieved).toBeLessThanOrEqual(maxSatisfiable(formula).best);
    }
  });

  it('the conditional expectation is the true average over the undecided variables', () => {
    const rng = mulberry32(7);
    const formula = randomKCnf(8, 30, 3, rng);
    const fixed = [true, null, false, null, null, true, null, null];
    let total = 0;
    let count = 0;
    for (let bits = 0; bits < 256; bits++) {
      if (fixed.some((value, v) => value !== null && value !== (((bits >> v) & 1) === 1))) continue;
      total += countSatisfied(formula, bits);
      count++;
    }
    expect(expectedSatisfied(formula, fixed)).toBeCloseTo(total / count, 9);
    // A clause holding a variable and its negation is always satisfied.
    expect(expectedSatisfied({ n: 2, clauses: [[1, -1, 2]] }, [null, null])).toBe(1);
  });

  it('random assignments average 7/8 of the clauses', () => {
    const rng = mulberry32(8);
    const formula = randomKCnf(12, 40, 3, rng);
    const histogram = randomAssignmentHistogram(formula, 20000, rng);
    expect(histogram.reduce((a, b) => a + b, 0)).toBe(20000);
    const mean = histogram.reduce((total, count, satisfied) => total + count * satisfied, 0) / 20000;
    // Standard deviation of one sample is under 2.1 clauses, so the mean is within 0.1 with overwhelming probability.
    expect(Math.abs(mean - 35)).toBeLessThan(0.1);
  });

  it('the eight-pattern formula cannot beat 7/8', () => {
    const formula = sevenEighthsFormula(4);
    expect(formula.n).toBe(12);
    expect(formula.clauses).toHaveLength(32);
    expect(maxSatisfiable(formula).best).toBe(28);
    expect(countSatisfied(formula, derandomise(formula).bits)).toBe(28);
    expect(randomAssignmentHistogram(formula, 500, mulberry32(9))[28]).toBe(500);
  });
});

describe('set cover', () => {
  it('greedy is a cover within H(largest set) of the optimum', () => {
    const rng = mulberry32(10);
    for (let trial = 0; trial < TRIALS; trial++) {
      const system = randomSetSystem(6 + Math.floor(rng() * 15), 3 + Math.floor(rng() * 8), 0.15 + 0.3 * rng(), rng);
      const greedy = greedySetCover(system);
      const optimum = minSetCover(system);
      expect(optimum).not.toBeNull();
      expect(isSetCover(system, greedy)).toBe(true);
      expect(isSetCover(system, optimum!)).toBe(true);
      expect(greedy.length).toBeGreaterThanOrEqual(optimum!.length);
      expect(greedy.length).toBeLessThanOrEqual(harmonic(largestSetSize(system)) * optimum!.length + EPS);
    }
  });

  it('the trap makes greedy take k sets where two would do', () => {
    for (const k of [2, 3, 4]) {
      const system = greedyTrapSystem(k);
      expect(system.universe).toBe(2 * (2 ** k - 1));
      expect(greedySetCover(system)).toEqual(Array.from({ length: k }, (_, i) => i));
      // With k = 2 the two blocks are themselves an optimal cover; from k = 3 on only the two rows are.
      expect(minSetCover(system)).toEqual(k === 2 ? [0, 1] : [k, k + 1]);
      expect(isSetCover(system, [k, k + 1])).toBe(true);
    }
    expect(minSetCover({ universe: 3, sets: [0b011] })).toBeNull();
    expect(harmonic(4)).toBeCloseTo(25 / 12, 12);
  });
});

describe('knapsack scheme', () => {
  const bruteForce = (items: { value: number; weight: number }[], capacity: number) => {
    let best = 0;
    for (let mask = 0; mask < 1 << items.length; mask++) {
      let value = 0;
      let weight = 0;
      items.forEach((item, i) => {
        if (mask & (1 << i)) {
          value += item.value;
          weight += item.weight;
        }
      });
      if (weight <= capacity) best = Math.max(best, value);
    }
    return best;
  };

  it('the exact dynamic programme matches brute force', () => {
    const rng = mulberry32(11);
    for (let trial = 0; trial < 60; trial++) {
      const { items, capacity } = randomKnapsack(3 + Math.floor(rng() * 8), 200, rng);
      const exact = knapsackExact(items, capacity);
      expect(exact.value).toBe(bruteForce(items, capacity));
      expect(exact.weight).toBeLessThanOrEqual(capacity);
    }
  });

  it('returns at least (1 − ε) × optimum, with a table that grows as 1/ε', () => {
    const rng = mulberry32(12);
    for (let trial = 0; trial < TRIALS; trial++) {
      const n = 4 + Math.floor(rng() * 11);
      const { items, capacity } = randomKnapsack(n, 1000, rng);
      const optimum = knapsackExact(items, capacity).value;
      let previousCells = 0;
      for (const epsilon of [0.5, 0.2, 0.05]) {
        const approx = knapsackScheme(items, capacity, epsilon);
        expect(approx.weight).toBeLessThanOrEqual(capacity);
        expect(approx.value).toBe(approx.chosen.reduce((total, i) => total + items[i].value, 0));
        expect(approx.value).toBeLessThanOrEqual(optimum);
        expect(approx.value).toBeGreaterThanOrEqual((1 - epsilon) * optimum - EPS);
        expect(approx.cells).toBeLessThanOrEqual(n * ((n * n) / epsilon + 1));
        expect(approx.cells).toBeGreaterThan(previousCells);
        previousCells = approx.cells;
      }
    }
  });

  it('ignores items that cannot fit', () => {
    const items = [{ value: 1000, weight: 50 }, { value: 10, weight: 2 }, { value: 9, weight: 2 }];
    expect(knapsackScheme(items, 4, 0.1).value).toBe(19);
    expect(knapsackScheme(items, 1, 0.1).chosen).toEqual([]);
  });
});

describe('the gap construction for general TSP', () => {
  it('the optimal tour costs n exactly when a Hamiltonian cycle exists, and at least n − 1 + M otherwise', () => {
    const rng = mulberry32(13);
    let withCycle = 0;
    for (let trial = 0; trial < TRIALS; trial++) {
      const n = 4 + Math.floor(rng() * 6);
      const g = randomGraph(n, 0.25 + 0.4 * rng(), rng);
      const M = 2 + Math.floor(rng() * 50);
      const optimum = heldKarp(gapTspDistances(g, M)).length;
      if (findHamiltonianPath(g, true)) {
        withCycle++;
        expect(optimum).toBe(n);
      } else {
        expect(optimum).toBeGreaterThanOrEqual(gapTspFloor(n, M));
      }
    }
    expect(withCycle).toBeGreaterThan(20);
    expect(withCycle).toBeLessThan(TRIALS - 20);
  });

  it('the Petersen graph has no cycle and the 10-cycle has one', () => {
    expect(heldKarp(gapTspDistances(PETERSEN, 30)).length).toBe(gapTspFloor(10, 30));
    expect(heldKarp(gapTspDistances(cycleGraph(10), 30)).length).toBe(10);
  });

  it('a ratio decides Hamiltonian cycle exactly when ratio · n falls below the floor', () => {
    expect(gapTspDecides(10, 30, 3)).toBe(true);
    expect(gapTspDecides(10, 30, 3.9)).toBe(false);
    expect(gapTspDecides(10, 2, 1.05)).toBe(true);
    // Whatever constant ratio is claimed, a large enough M defeats it.
    for (const ratio of [2, 10, 1000]) expect(gapTspDecides(10, ratio * 10, ratio)).toBe(true);
  });
});

describe('the table of thresholds', () => {
  it('has no entry whose algorithmic ratio is beyond its hardness threshold', () => {
    expect(THRESHOLDS).toHaveLength(9);
    expect(new Set(THRESHOLDS.map((entry) => entry.id)).size).toBe(9);
    for (const entry of THRESHOLDS) {
      expect(entry.algorithm.quality).toBeGreaterThanOrEqual(0);
      expect(entry.hardness.quality).toBeLessThanOrEqual(1);
      expect(entry.algorithm.quality).toBeLessThanOrEqual(entry.hardness.quality);
      if (entry.conditional) {
        // A conditional result is stronger than the unconditional one, and still consistent with the algorithm.
        expect(entry.conditional.quality).toBeLessThanOrEqual(entry.hardness.quality);
        expect(entry.conditional.quality).toBeGreaterThanOrEqual(entry.algorithm.quality);
        expect(entry.conditional.source).toContain('Unique Games');
      }
    }
  });

  it('records the ratios that are numbers', () => {
    const byId = Object.fromEntries(THRESHOLDS.map((entry) => [entry.id, entry]));
    expect(byId['max-3sat'].algorithm.quality).toBe(7 / 8);
    expect(byId['max-3sat'].hardness.quality).toBe(7 / 8);
    expect(1 / byId['vertex-cover'].algorithm.quality).toBe(2);
    expect(1 / byId['vertex-cover'].hardness.quality).toBeCloseTo(Math.SQRT2, 12);
    expect(1 / byId['metric-tsp'].algorithm.quality).toBeCloseTo(1.5, 12);
    expect(1 / byId['metric-tsp'].hardness.quality).toBeCloseTo(123 / 122, 12);
    expect(byId['max-cut'].hardness.quality).toBeCloseTo(16 / 17, 12);
  });
});

describe('linearity testing', () => {
  const N = 6;

  it('linear functions pass for all (x, y)', () => {
    for (let subset = 0; subset < 1 << N; subset++) {
      const f = linearFunction(N, subset);
      for (let x = 0; x < f.length; x++) for (let y = 0; y < f.length; y++) expect(linearityTestAccepts(f, x, y)).toBe(true);
      expect(rejectionProbability(f)).toBe(0);
      expect(nearestLinear(f)).toEqual({ subset, distance: 0 });
    }
  });

  it('Fourier coefficients measure distance to each linear function', () => {
    const rng = mulberry32(14);
    const f = Uint8Array.from({ length: 64 }, () => (rng() < 0.5 ? 1 : 0));
    const coefficients = fourierCoefficients(f);
    expect(coefficients.reduce((total, c) => total + c * c, 0)).toBeCloseTo(1, 12);
    for (let subset = 0; subset < 64; subset++) {
      const linear = linearFunction(N, subset);
      const differ = f.reduce((total, bit, x) => total + (bit ^ linear[x]), 0);
      expect(coefficients[subset]).toBeCloseTo(1 - (2 * differ) / 64, 12);
    }
  });

  it('rejects with probability at least the distance to the nearest linear function', () => {
    const rng = mulberry32(15);
    let checked = 0;
    while (checked < 500) {
      // A mixture: lightly corrupted linear functions, heavily corrupted ones, and uniformly random tables.
      const kind = checked % 3;
      const f =
        kind === 2
          ? Uint8Array.from({ length: 64 }, () => (rng() < 0.5 ? 1 : 0))
          : corruptCells(linearFunction(N, Math.floor(rng() * 64)), kind === 0 ? Math.floor(rng() * 8) : Math.floor(rng() * 33), rng);
      const { distance } = nearestLinear(f);
      if (distance > 0.5) continue;
      const rejection = rejectionProbability(f);
      expect(rejection).toBeGreaterThanOrEqual(distance - EPS);
      expect(rejection).toBeCloseTo(rejectionFromFourier(f), 12);
      checked++;
    }
  });

  it('corruption flips exactly the requested number of cells, and a few flips stay nearest to the original', () => {
    const rng = mulberry32(16);
    const original = linearFunction(N, 0b101101);
    for (const count of [0, 1, 5, 12]) {
      const f = corruptCells(original, count, rng);
      expect(f.reduce((total, bit, x) => total + (bit ^ original[x]), 0)).toBe(count);
      // Two different linear functions differ on half the cells, so under a quarter the nearest one is unique.
      expect(nearestLinear(f)).toEqual({ subset: 0b101101, distance: count / 64 });
    }
  });

  it('repeating the test drives the survival probability down geometrically', () => {
    expect(survivalProbability(0.25, 1)).toBe(0.75);
    expect(survivalProbability(0.25, 10)).toBeCloseTo(0.75 ** 10, 12);
    expect(survivalProbability(0, 50)).toBe(1);
  });

  it('an approximation ratio decides the gap problem only above the soundness', () => {
    expect(gapSeparates(0.9, 7 / 8)).toBe(true);
    expect(gapSeparates(7 / 8, 7 / 8)).toBe(false);
    expect(gapSeparates(0.8, 7 / 8)).toBe(false);
  });
});
