import { describe, expect, it } from 'vitest';
import { isSatisfied, mulberry32, plantedKCnf } from '@/lib/complexity/cnf';
import { majorityTable, parityTable } from '@/lib/pnp/circuits';
import { runCensus } from '@/lib/pnp/lower-bounds';
import {
  AGE_OF_UNIVERSE_SECONDS,
  GASARCH_POLLS,
  MIU_AXIOM,
  MIU_MAX_PROOF,
  MIU_RULES,
  MIU_WIDTH,
  STRATEGIES,
  advanceProofSearch,
  advanceUniversalSearch,
  applyRule,
  checkProof,
  consistentCount,
  corruptProof,
  createProofSearch,
  createUniversalSearch,
  crossover,
  findProof,
  formatDuration,
  foundProof,
  iCount,
  isWellFormed,
  largestExponentialInput,
  largestPolynomialInput,
  learningTrial,
  log10AgesOfUniverse,
  log10Exponential,
  log10FunctionCount,
  log10Polynomial,
  log10Seconds,
  orderWith,
  powerOfTen,
  randomConsistent,
  randomSmallRule,
  ruleSize,
  searchDepthOf,
  searchPath,
  smallestConsistent,
  soloTime,
  strategyById,
  successors,
  universalBound,
  unseenScore,
} from '@/lib/pnp/if-equal';

const TARGETS = ['MIU', 'MII', 'MUIIU', 'MUII', 'MIUIUIUI', 'MUUI', 'MUUUUI', 'MUUIUUIU'];

/** Every line with a proof of at most `depth` steps, by plain exhaustive enumeration of all proofs. */
function derivableWithin(depth: number): Set<string> {
  let layer = new Set([MIU_AXIOM]);
  const all = new Set(layer);
  for (let d = 0; d < depth; d++) {
    const next = new Set<string>();
    for (const line of layer) for (const step of successors(line)) if (!all.has(step.line)) next.add(step.line);
    for (const line of next) all.add(line);
    layer = next;
  }
  return all;
}

describe('the MIU system', () => {
  it('applies the four rules', () => {
    expect(MIU_RULES).toHaveLength(4);
    expect(applyRule('MI', 0, 1)).toBe('MIU');
    expect(applyRule('MIU', 0, 2)).toBeNull();
    expect(applyRule('MIU', 1, 0)).toBe('MIUIU');
    expect(applyRule('MUIIIU', 2, 2)).toBe('MUUU');
    expect(applyRule('MUIIIU', 2, 1)).toBeNull();
    expect(applyRule('MIUUI', 3, 2)).toBe('MII');
    expect(applyRule('MUU', 3, 1)).toBeNull(); // a bare M is not a line
    expect(successors('MIIII').map((s) => s.line)).toEqual(['MIIIIU', 'MIIIIIIII', 'MUI', 'MIU']);
  });

  it('keeps lines within the page width', () => {
    const long = `M${'I'.repeat(MIU_WIDTH - 1)}`;
    expect(isWellFormed(long)).toBe(true);
    expect(applyRule(long, 0, long.length - 1)).toBeNull();
    expect(applyRule(long, 1, 0)).toBeNull();
    expect(isWellFormed('MIX')).toBe(false);
    expect(isWellFormed('IM')).toBe(false);
  });

  it('the checker accepts every proof the searcher returns', () => {
    for (const target of TARGETS) {
      const { proof } = findProof(target);
      expect(proof, target).not.toBeNull();
      const check = checkProof(target, proof!);
      expect(check.valid, target).toBe(true);
      expect(check.stepsChecked).toBe(proof!.length);
      // Linear work: each step reads two lines of at most the page width.
      expect(check.symbolsRead).toBeLessThanOrEqual(2 * MIU_WIDTH * proof!.length);
    }
  });

  it('the checker rejects every single-symbol corruption and every dropped step', () => {
    for (const target of TARGETS) {
      const proof = findProof(target).proof!;
      for (let i = 0; i < proof.length; i++) {
        for (let k = 1; k < proof[i].line.length; k++) {
          const check = checkProof(target, corruptProof(proof, i, k));
          expect(check.valid, `${target} step ${i} symbol ${k}`).toBe(false);
          // The checker stops at the corrupted line (or, on the last line, possibly at the conclusion).
          expect(check.failedAt).toBe(i);
        }
        expect(checkProof(target, proof.filter((_, j) => j !== i)).valid).toBe(false);
      }
      expect(checkProof(`${target}I`, proof).failedAt).toBe(proof.length);
    }
  });

  it('finds a shortest proof', () => {
    const lengths: Record<string, number> = { MIU: 1, MII: 1, MUIIU: 5, MUII: 7, MIUIUIUI: 9, MUUI: 10, MUUUUI: 11, MUUIUUIU: 12 };
    const within = Array.from({ length: 9 }, (_, d) => derivableWithin(d));
    for (const target of TARGETS) {
      const { proof, search } = findProof(target);
      expect(proof!.length, target).toBe(lengths[target]);
      expect(searchDepthOf(search, search.found)).toBe(proof!.length);
      expect(searchPath(search, search.found)).toHaveLength(proof!.length + 1);
      // No shorter proof exists: an independent enumeration of all shorter proofs never reaches the target.
      const shorter = Math.min(proof!.length - 1, within.length - 1);
      expect(within[shorter].has(target), target).toBe(false);
      if (proof!.length < within.length) expect(within[proof!.length].has(target)).toBe(true);
    }
  });

  it('agrees with exhaustive enumeration on every line with a short proof', () => {
    const within6 = derivableWithin(6);
    const within5 = derivableWithin(5);
    let checked = 0;
    for (const line of within6) {
      if (line.length > 9) continue;
      const { proof } = findProof(line, 6);
      expect(proof).not.toBeNull();
      expect(checkProof(line, proof!).valid).toBe(true);
      expect(proof!.length === 6).toBe(!within5.has(line));
      checked++;
    }
    expect(checked).toBeGreaterThan(20);
  });

  it('never proves MU, and the reason is an invariant', () => {
    const { proof, search } = findProof('MU');
    expect(proof).toBeNull();
    expect(search.layers).toHaveLength(MIU_MAX_PROOF + 1);
    for (const line of search.lines) expect(iCount(line) % 3).not.toBe(0);
    expect(iCount('MU') % 3).toBe(0);
  });

  it('tries candidates that grow at least geometrically with the length of proof', () => {
    const { search } = findProof('MU');
    const perLength = search.layers.slice(1).map((l) => l.candidates);
    expect(perLength).toEqual([2, 3, 6, 15, 55, 265, 938, 1903, 3819, 11959, 31141, 50273]);
    for (let d = 1; d < perLength.length; d++) expect(perLength[d] / perLength[d - 1]).toBeGreaterThanOrEqual(1.5);
    expect(search.candidates).toBe(perLength.reduce((a, b) => a + b, 0));
    expect(search.layers.reduce((a, l) => a + l.newLines, 0)).toBe(search.lines.length);
  });

  it('can be paused and resumed without changing the result', () => {
    const whole = findProof('MUUI');
    const s = createProofSearch('MUUI');
    while (advanceProofSearch(s, 37));
    expect(foundProof(s)).toEqual(whole.proof);
    expect(s.candidates).toBe(whole.search.candidates);
    expect(foundProof(createProofSearch(MIU_AXIOM))).toEqual([]);
  });
});

describe('universal search', () => {
  const instance = (seed: number, n = 40) => plantedKCnf(n, 4 * n, 3, mulberry32(seed)).formula;

  it('has a dozen strategies, most of them useless', () => {
    expect(STRATEGIES).toHaveLength(12);
    expect(STRATEGIES.filter((s) => s.real).map((s) => s.id)).toEqual(['dpll', 'walk-restart', 'dpll-false', 'walk']);
    expect(orderWith('dpll', 1)[0].id).toBe('dpll');
    expect(orderWith('dpll', 12)[11].id).toBe('dpll');
    expect(orderWith('dpll', 5).filter((s) => s.id !== 'dpll')).toEqual(STRATEGIES.filter((s) => s.id !== 'dpll'));
  });

  it('gives each program a share that halves with its place', () => {
    const u = createUniversalSearch(instance(1), orderWith('dpll', 12), 1);
    advanceUniversalSearch(u, 4095);
    if (u.winner < 0) expect(u.steps).toEqual([2048, 1024, 512, 256, 128, 64, 32, 16, 8, 4, 2, 1]);
  });

  it('returns a satisfying assignment on 100 random satisfiable formulas, within 2^i · T', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const formula = instance(seed, 30);
      const position = 1 + (seed % 9);
      const order = orderWith('dpll', position);
      const u = createUniversalSearch(formula, order, seed);
      while (advanceUniversalSearch(u, 50_000));
      expect(u.winner).toBeGreaterThanOrEqual(0);
      expect(isSatisfied(formula, u.solution!)).toBe(true);
      // The winner's own step count is its solo time, and the total obeys the guarantee.
      const solo = soloTime(order[u.winner], formula, seed)!;
      expect(u.steps[u.winner]).toBe(solo);
      expect(u.total).toBeLessThanOrEqual(universalBound(u.winner + 1, solo, order.length));
      expect(u.total).toBe(u.steps.reduce((a, b) => a + b, 0));
      expect(u.checks).toBe(u.outputs.reduce((a, b) => a + b, 0));
    }
  });

  it('costs about twice as much each time the winning solver moves one place later', () => {
    // A list in which backtracking is the only real solver, so the same program wins at every place.
    const fillers = STRATEGIES.filter((s) => !s.real);
    const dpll = strategyById('dpll');
    for (const seed of [2, 3, 5, 8]) {
      const formula = instance(seed);
      const solo = soloTime(dpll, formula, seed)!;
      let previous = 0;
      for (let position = 1; position <= fillers.length + 1; position++) {
        const order = orderWith('dpll', position, [...fillers, dpll]);
        const u = createUniversalSearch(formula, order, seed);
        while (advanceUniversalSearch(u, 1e6));
        expect(order[u.winner].id).toBe('dpll');
        expect(u.total).toBeLessThanOrEqual(universalBound(position, solo, order.length));
        if (previous > 0) {
          expect(u.total / previous).toBeGreaterThanOrEqual(1.5);
          expect(u.total).toBeLessThanOrEqual(2 * previous + order.length);
        }
        previous = u.total;
      }
    }
  });

  it('reports no solo time for a strategy that never succeeds', () => {
    expect(soloTime(strategyById('idle'), instance(1), 1, 5000)).toBeNull();
    expect(soloTime(strategyById('all-false'), { n: 3, clauses: [[-1, -2], [-3]] }, 1)).toBe(1);
    expect(soloTime(strategyById('count-up'), { n: 3, clauses: [[1], [2], [-3]] }, 1)).toBe(7);
    expect(soloTime(strategyById('count-down'), { n: 3, clauses: [[1], [2], [-3]] }, 1)).toBe(2);
    expect(soloTime(strategyById('majority'), { n: 2, clauses: [[1, 2], [1, -2], [-2]] }, 1)).toBe(1);
  });
});

describe('polynomial against exponential', () => {
  it('finds the crossover of n² and 2ⁿ at 4', () => {
    expect(crossover(1, 2, 2)).toBeCloseTo(4, 9);
    expect(3 ** 2).toBeGreaterThan(2 ** 3);
    expect(5 ** 2).toBeLessThan(2 ** 5);
  });

  it('finds the crossover of n¹⁰⁰ and 2ⁿ near 996', () => {
    const n = crossover(1, 100, 2)!;
    expect(n).toBeCloseTo(996.0002, 3);
    expect(log10Polynomial(1, 100, 996)).toBeGreaterThan(log10Exponential(2, 996));
    expect(log10Polynomial(1, 100, 997)).toBeLessThan(log10Exponential(2, 997));
    // Direct evaluation with exact integers.
    const big = (base: number, e: number) => BigInt(base) ** BigInt(e);
    expect(big(996, 100) > big(2, 996)).toBe(true);
    expect(big(997, 100) < big(2, 997)).toBe(true);
  });

  it('agrees with direct evaluation across the sliders', () => {
    for (const base of [1.307, 2, 2 ** 0.1]) {
      for (const k of [1, 2, 3, 10, 37, 100]) {
        for (const c of [1, 1000, 1e12]) {
          const n = crossover(c, k, base);
          const gap = (x: number) => log10Polynomial(c, k, x) - log10Exponential(base, x);
          if (n === null) {
            for (let x = 1; x < 2000; x++) expect(gap(x)).toBeLessThanOrEqual(1e-9);
          } else {
            expect(Math.abs(gap(n))).toBeLessThan(1e-6);
            if (n > 1.5) expect(gap(n * 0.99)).toBeGreaterThan(0);
            for (const x of [n * 1.01, n * 2, n * 50]) expect(gap(x)).toBeLessThan(0);
          }
        }
      }
    }
    expect(crossover(1, 1, 2)).toBeNull();
  });

  it('turns operation counts into times', () => {
    expect(log10Seconds(9)).toBe(0);
    expect(formatDuration(0)).toBe('1.0 seconds');
    expect(formatDuration(-10)).toBe('under a nanosecond');
    expect(formatDuration(-4.5)).toBe('32 microseconds');
    expect(formatDuration(Math.log10(7200))).toBe('2.0 hours');
    expect(formatDuration(Math.log10(AGE_OF_UNIVERSE_SECONDS))).toBe('1.4 × 10¹⁰ years');
    expect(formatDuration(300)).toBe('10²⁹³ years');
    expect(powerOfTen(-12)).toBe('10⁻¹²');
    expect(log10AgesOfUniverse(Math.log10(AGE_OF_UNIVERSE_SECONDS))).toBeCloseTo(0, 12);
    // n¹⁰⁰ at its crossover with 2ⁿ: about 10³⁰⁰ operations.
    const n = crossover(1, 100, 2)!;
    expect(log10Polynomial(1, 100, n)).toBeCloseTo(299.83, 1);
  });

  it('finds the largest input each algorithm can finish in the age of the universe', () => {
    expect(largestPolynomialInput(1, 100, AGE_OF_UNIVERSE_SECONDS)).toBe(1);
    expect(largestExponentialInput(2, AGE_OF_UNIVERSE_SECONDS)).toBe(88);
    expect(largestPolynomialInput(1, 2, 1)).toBe(31622);
    expect(largestPolynomialInput(1e12, 100, 1e-6)).toBe(0);
    for (const k of [2, 3, 7]) {
      const n = largestPolynomialInput(5, k, 3600);
      expect(5 * n ** k).toBeLessThanOrEqual(3600e9);
      expect(5 * (n + 1) ** k).toBeGreaterThan(3600e9);
    }
    const m = largestExponentialInput(1.307, 3600);
    expect(1.307 ** m).toBeLessThanOrEqual(3600e9);
    expect(1.307 ** (m + 1)).toBeGreaterThan(3600e9);
  });
});

describe('the smallest explanation', () => {
  const census = runCensus(4);
  const FULL = 0xffff;

  it('needs a finished census', () => {
    expect(census.done).toBe(true);
    expect(smallestConsistent({ ...census, done: false }, 0, 0)).toBeNull();
    expect(ruleSize(census, majorityTable(4))).toBe(census.size[majorityTable(4)]);
  });

  it('returns a consistent function of minimal size, checked by brute force', () => {
    const rng = mulberry32(11);
    for (let trial = 0; trial < 60; trial++) {
      const labelled = Math.floor(rng() * 65536);
      const values = Math.floor(rng() * 65536);
      const best = smallestConsistent(census, labelled, values)!;
      expect(best.table & labelled).toBe(values & labelled);
      expect(census.size[best.table]).toBe(best.size);
      let min = Infinity;
      let ties = 0;
      let consistent = 0;
      for (let t = 0; t < 65536; t++) {
        if ((t & labelled) !== (values & labelled)) continue;
        consistent++;
        if (census.size[t] < min) {
          min = census.size[t];
          ties = 1;
        } else if (census.size[t] === min) ties++;
      }
      expect(best.size).toBe(min);
      expect(best.ties).toBe(ties);
      expect(consistentCount(labelled)).toBe(consistent);
    }
  });

  it('returns the target itself once all 16 examples are labelled', () => {
    const rng = mulberry32(5);
    for (const target of [majorityTable(4), parityTable(4), 0, FULL, ...Array.from({ length: 40 }, () => Math.floor(rng() * 65536))]) {
      expect(smallestConsistent(census, FULL, target)).toEqual({ table: target, size: census.size[target], ties: 1 });
    }
    expect(smallestConsistent(census, 0, 0)!.size).toBe(0);
  });

  it('scores guesses on the unseen rows only', () => {
    expect(unseenScore(0b1010, 0b1001, 0b0011)).toEqual({ correct: 14, unseen: 14 });
    expect(unseenScore(0xff00, 0x0f00, 0x00ff)).toEqual({ correct: 4, unseen: 8 });
    const rng = mulberry32(3);
    for (let i = 0; i < 50; i++) {
      const labelled = Math.floor(rng() * 65536);
      const values = Math.floor(rng() * 65536);
      expect(randomConsistent(labelled, values, rng) & labelled).toBe(values & labelled);
    }
  });

  it('beats an arbitrary consistent function on simple targets after 8 examples', () => {
    const rng = mulberry32(2026);
    let occam = 0;
    let arbitrary = 0;
    const trials = 400;
    for (let i = 0; i < trials; i++) {
      const target = randomSmallRule(census, 3, rng);
      expect(census.size[target]).toBeGreaterThanOrEqual(2);
      expect(census.size[target]).toBeLessThanOrEqual(3);
      const trial = learningTrial(census, target, rng);
      expect(trial.occam).toHaveLength(16);
      occam += trial.occam[8];
      arbitrary += trial.arbitrary[8];
    }
    // Measured: about 0.76 against 0.50.
    expect(arbitrary / trials).toBeGreaterThan(0.45);
    expect(arbitrary / trials).toBeLessThan(0.55);
    expect(occam / trials - arbitrary / trials).toBeGreaterThan(0.2);
  });

  it('does worse than chance on parity, whose smallest formula is the largest of all', () => {
    const rng = mulberry32(7);
    let occam = 0;
    for (let i = 0; i < 40; i++) occam += learningTrial(census, parityTable(4), rng).occam[8];
    // Measured: about 0.21.
    expect(occam / 40).toBeLessThan(0.35);
  });

  it('counts functions and reports the polls', () => {
    expect(log10FunctionCount(4)).toBeCloseTo(Math.log10(65536), 12);
    expect(GASARCH_POLLS.map((p) => p.percent)).toEqual([61, 83, 88]);
    expect(GASARCH_POLLS.map((p) => p.year)).toEqual([2002, 2012, 2019]);
  });
});
