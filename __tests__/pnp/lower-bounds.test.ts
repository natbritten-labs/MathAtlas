import { describe, expect, it, vi } from 'vitest';
import {
  EXACT_DEPTH_LIMIT, EXPLICIT_LOWER_BOUNDS, GOLF_TARGETS, advanceCensus, andRows, censusAtMost, censusFormula,
  censusMaxSize, countingCrossover, createCensus, decisionTreeDepth, dnfDecisionDepth, enumerateCircuits, evalDnf,
  findCircuit, formatFormula, formulaGates, formulaTable, gateChoices, golfCircuit, golfSolves, golfWireTables,
  log2CircuitCount, log2FunctionCount, majorityRows, minimalDnf, optimalCircuit, orRows, parityRows, popcount,
  primeImplicants, provedCoefficient, randomKDnf, randomRestriction, restrictDnf, restrictParity, restrictTerm,
  restrictionTrial, rowsOf, runCensus, switchingBound, tailFractions, termAccepts, variableName, type GolfBasis,
} from '@/lib/pnp/lower-bounds';
import {
  andTable, majorityTable, minimalFormulaSizes, orTable, parityTable, truthTable, variableTable,
} from '@/lib/pnp/circuits';
import { mulberry32 } from '@/lib/complexity/cnf';

// Exhaustive checks here take about a second locally and several on CI runners.
vi.setConfig({ testTimeout: 30_000 });

describe('the counting argument', () => {
  it('counts gate lists exactly, and bounds the functions they compute', () => {
    for (const [n, s] of [[2, 1], [2, 2], [3, 1], [3, 2]] as const) {
      const { circuits, functions } = enumerateCircuits(n, s);
      let expected = 1;
      for (let i = 0; i < s; i++) expected *= gateChoices(n, i);
      expect(circuits).toBe(expected);
      expect(Math.log2(circuits)).toBeCloseTo(log2CircuitCount(n, s), 9);
      expect(functions.size).toBeLessThanOrEqual(circuits);
      expect(functions.size).toBeLessThanOrEqual(2 ** log2FunctionCount(n));
    }
    // One gate already reaches all 16 functions of two inputs, but not all 256 of three.
    expect(enumerateCircuits(2, 1).functions.size).toBe(16);
    expect(enumerateCircuits(3, 1).functions.size).toBe(38);
    expect(enumerateCircuits(3, 2).functions.size).toBe(152);
  });

  it('circuits with exactly s gates cover everything smaller circuits compute', () => {
    const one = enumerateCircuits(3, 1).functions;
    const two = enumerateCircuits(3, 2).functions;
    for (const f of one) expect(two.has(f)).toBe(true);
    for (let i = 0; i < 3; i++) expect(one.has(variableTable(i, 3))).toBe(true);
    expect(one.has(0)).toBe(true);
  });

  it('the crossing point is where circuits stop being fewer than functions, near 2ⁿ/n', () => {
    for (let n = 2; n <= 12; n++) {
      const s = countingCrossover(n);
      if (s > 0) expect(log2CircuitCount(n, s)).toBeLessThan(log2FunctionCount(n));
      expect(log2CircuitCount(n, s + 1)).toBeGreaterThanOrEqual(log2FunctionCount(n));
    }
    for (let n = 4; n <= 12; n++) {
      const ratio = 2 ** n / n / countingCrossover(n);
      expect(ratio).toBeGreaterThan(1 / 3);
      expect(ratio).toBeLessThan(3);
    }
    // Consistent with enumeration: more than one gate is needed for some function of 3 inputs.
    expect(countingCrossover(3)).toBe(1);
  });
});

describe('the census of minimal formulas', () => {
  it('for three inputs equals the one-shot search, however it is sliced', () => {
    const reference = minimalFormulaSizes(3);
    for (const slice of [1, 7, 1000, 1e9]) {
      const c = createCensus(3);
      while (advanceCensus(c, slice));
      expect(c.done).toBe(true);
      expect(c.found).toBe(256);
      expect(c.histogram).toEqual(reference.histogram);
      for (const [table, size] of reference.size) expect(c.size[table]).toBe(size);
    }
    const withXor = minimalFormulaSizes(3, ['AND', 'OR', 'XOR'], true);
    const c = runCensus(3, true);
    expect(c.histogram).toEqual(withXor.histogram);
    for (const [table, size] of withXor.size) expect(c.size[table]).toBe(size);
  });

  it('parity is the hardest function of three inputs for AND/OR formulas', () => {
    const c = runCensus(3);
    expect(censusMaxSize(c)).toBe(9);
    expect(c.size[parityTable(3)]).toBe(9);
    expect(c.histogram[9]).toBe(2); // parity and its complement, and nothing else
    expect(c.size[majorityTable(3)]).toBe(4);
    expect(c.size[andTable(3)]).toBe(2);
    expect(c.size[orTable(3)]).toBe(2);
    expect(censusAtMost(c, 9)).toBe(256);
    expect(censusAtMost(c, 4)).toBe(8 + 24 + 64 + 30 + 80);
  });

  it('rebuilds a smallest formula for every function of three inputs', () => {
    for (const xor of [false, true]) {
      const c = runCensus(3, xor);
      for (let t = 0; t < 256; t++) {
        const f = censusFormula(c, t)!;
        expect(formulaTable(f, 3)).toBe(t);
        expect(formulaGates(f)).toBe(c.size[t]);
      }
    }
    const c = runCensus(2);
    expect(formatFormula(censusFormula(c, variableTable(0, 2) & variableTable(1, 2))!)).toBe('x₁ ∧ x₂');
    expect(formatFormula(censusFormula(c, 0)!)).toBe('0');
    expect(variableName(11)).toBe('x₁₂');
    const xor = formatFormula(censusFormula(c, parityTable(2))!);
    expect(xor).toMatch(/^\(.+\) [∧∨] \(.+\)$/);
  });

  it('for four inputs covers all 65,536 functions, with parity among the hardest', () => {
    const partial = createCensus(4);
    advanceCensus(partial, 3e7);
    expect(partial.done).toBe(false);
    expect(partial.found).toBeLessThan(65536);

    const c = runCensus(4);
    expect(c.done).toBe(true);
    expect(c.found).toBe(65536);
    expect(c.histogram.reduce((a, b) => a + b, 0)).toBe(65536);
    const max = censusMaxSize(c);
    expect(max).toBe(15);
    expect(c.size[parityTable(4)]).toBe(max);
    expect(c.histogram[max]).toBe(114);
    expect(c.size[andTable(4)]).toBe(3);
    expect(c.size[orTable(4)]).toBe(3);
    expect(c.size[majorityTable(4)]).toBe(7);

    // Discovery order is by size, and a search stopped early agrees with the finished one on all it reached.
    const order = c.bySize.flat();
    expect(order.length).toBe(65536);
    for (let i = 1; i < order.length; i++) expect(c.size[order[i]]).toBeGreaterThanOrEqual(c.size[order[i - 1]]);
    // Every level below the one in progress is final; the level in progress is still filling.
    for (let s = 0; s < partial.level; s++) expect(partial.histogram[s]).toBe(c.histogram[s]);
    for (let t = 0; t < 65536; t++) if (partial.size[t] !== 255) expect(partial.size[t]).toBe(c.size[t]);

    // A function of three inputs costs the same when a fourth, ignored input is added.
    const three = runCensus(3);
    for (let t = 0; t < 256; t++) expect(c.size[t | (t << 8)]).toBe(three.size[t]);

    // Most functions are near the top: about 5% need at most 4 gates, and over half need 8 or more.
    expect(censusAtMost(c, 4) / 65536).toBeLessThan(0.06);
    expect(1 - censusAtMost(c, 7) / 65536).toBeGreaterThan(0.5);

    const rng = mulberry32(3);
    for (let i = 0; i < 300; i++) {
      const t = Math.floor(rng() * 65536);
      const f = censusFormula(c, t)!;
      expect(formulaTable(f, 4)).toBe(t);
      expect(formulaGates(f)).toBe(c.size[t]);
    }
  });
});

describe('circuit golf', () => {
  const bases: GolfBasis[] = ['and-or', 'and-or-xor'];

  it('every par is the exhaustive optimum, and the stored circuit achieves it', () => {
    for (const target of GOLF_TARGETS) {
      const n = target.inputs.length;
      const tables = target.outputs.map((o) => o.table);
      for (const basis of bases) {
        const stored = target.best[basis];
        expect(stored.gates.length).toBe(stored.par);
        expect(golfSolves(n, stored, tables)).toBe(true);
        if (basis === 'and-or') expect(stored.gates.every((gate) => gate.op !== 'XOR')).toBe(true);
        expect(findCircuit(n, tables, basis, stored.par - 1)).toBeNull();
        const found = optimalCircuit(n, tables, basis)!;
        expect(found.par).toBe(stored.par);
        expect(golfSolves(n, found, tables)).toBe(true);
        expect(found.gates).toEqual(stored.gates);
      }
    }
  });

  it('the targets are what their names say', () => {
    const byId = Object.fromEntries(GOLF_TARGETS.map((t) => [t.id, t]));
    expect(byId.xor.outputs[0].table).toBe(parityTable(2));
    expect(byId.majority.outputs[0].table).toBe(majorityTable(3));
    expect(byId.parity.outputs[0].table).toBe(parityTable(3));
    expect(byId.adder.outputs.map((o) => o.table)).toEqual([parityTable(3), majorityTable(3)]);
    // Sum and carry really add: a + b + c = sum + 2·carry on every row.
    for (let x = 0; x < 8; x++) {
      const [s, c] = byId.adder.outputs.map((o) => (o.table >> x) & 1);
      expect(popcount(x)).toBe(s + 2 * c);
      expect((byId.one.outputs[0].table >> x) & 1).toBe(popcount(x) === 1 ? 1 : 0);
      const [a, b, sel] = [x & 1, (x >> 1) & 1, (x >> 2) & 1];
      expect((byId.mux.outputs[0].table >> x) & 1).toBe(sel ? b : a);
    }
  });

  it('reuse never hurts: circuits are no larger than formulas, and equal for functions of two inputs', () => {
    const two = runCensus(2);
    // Constants and single literals need no gate, so they are not targets for a circuit search.
    for (let t = 0; t < 16; t++) {
      if (two.size[t] > 0) expect(optimalCircuit(2, [t], 'and-or')!.par).toBe(two.size[t]);
    }
    const three = runCensus(3);
    const threeXor = runCensus(3, true);
    const rng = mulberry32(11);
    for (let i = 0; i < 25; i++) {
      const t = Math.floor(rng() * 256);
      if (three.size[t] === 0) continue;
      const plain = optimalCircuit(3, [t], 'and-or', 9)!;
      const xor = optimalCircuit(3, [t], 'and-or-xor', 9)!;
      expect(plain.par).toBeLessThanOrEqual(three.size[t]);
      expect(xor.par).toBeLessThanOrEqual(Math.min(plain.par, threeXor.size[t]));
      expect(golfSolves(3, plain, [t])).toBe(true);
      expect(golfSolves(3, xor, [t])).toBe(true);
      if (three.size[t] <= 2) expect(plain.par).toBe(three.size[t]);
    }
    // Parity of three bits: 9 gates as a formula, 6 as a circuit.
    expect(three.size[parityTable(3)]).toBe(9);
    expect(optimalCircuit(3, [parityTable(3)], 'and-or')!.par).toBe(6);
  });

  it('expands negated inputs into NOT gates', () => {
    const gates = GOLF_TARGETS[0].best['and-or'].gates;
    const { circuit, wireOf } = golfCircuit(2, gates);
    expect(circuit.gates.filter((gate) => gate.op === 'NOT').length).toBe(1);
    expect(circuit.gates.length).toBe(4);
    expect(truthTable(circuit)).toBe(parityTable(2));
    expect(golfWireTables(2, gates)[4]).toBe(parityTable(2));
    expect(wireOf.slice(0, 2)).toEqual([0, 1]);
  });

  it('the proved bounds climb slowly', () => {
    for (let i = 1; i < EXPLICIT_LOWER_BOUNDS.length; i++) {
      expect(EXPLICIT_LOWER_BOUNDS[i].year).toBeGreaterThan(EXPLICIT_LOWER_BOUNDS[i - 1].year);
      expect(EXPLICIT_LOWER_BOUNDS[i].coefficient).toBeGreaterThan(EXPLICIT_LOWER_BOUNDS[i - 1].coefficient);
    }
    expect(provedCoefficient(1970)).toBe(0);
    expect(provedCoefficient(2000)).toBe(3);
    expect(provedCoefficient(2020)).toBeCloseTo(3 + 1 / 86, 12);
    expect(provedCoefficient(2026)).toBe(3.1);
  });
});

describe('minimal DNFs', () => {
  it('parity needs 2ⁿ⁻¹ terms, each naming every variable', () => {
    for (let n = 2; n <= 6; n++) {
      const dnf = minimalDnf(n, parityRows(n));
      expect(dnf.terms.length).toBe(2 ** (n - 1));
      for (const term of dnf.terms) expect(popcount(term.pos | term.neg)).toBe(n);
    }
  });

  it('AND needs one term, OR needs n, majority needs one per smallest majority', () => {
    for (let n = 2; n <= 6; n++) {
      expect(minimalDnf(n, andRows(n)).terms.length).toBe(1);
      expect(minimalDnf(n, orRows(n)).terms.length).toBe(n);
    }
    expect([2, 3, 4, 5, 6].map((n) => minimalDnf(n, majorityRows(n)).terms.length)).toEqual([1, 3, 4, 10, 15]);
  });

  it('computes the function it was given, and drops primes that are not needed', () => {
    const rng = mulberry32(5);
    for (let i = 0; i < 40; i++) {
      const n = 3 + (i % 3);
      const rows = rowsOf(n, () => rng() < 0.5);
      const dnf = minimalDnf(n, rows);
      for (let x = 0; x < 1 << n; x++) expect(evalDnf(dnf, x)).toBe(rows[x] === 1);
      const primes = primeImplicants(n, rows);
      expect(dnf.terms.length).toBeLessThanOrEqual(primes.length);
      for (const term of primes) {
        for (let x = 0; x < 1 << n; x++) if (termAccepts(term, x)) expect(rows[x]).toBe(1);
      }
    }
    // The multiplexer s ? b : a has three prime implicants (¬s a, s b, a b) but needs only two.
    const mux = rowsOf(3, (x) => ((x >> 2) & 1 ? (x >> 1) & 1 : x & 1));
    expect(primeImplicants(3, mux).length).toBe(3);
    expect(minimalDnf(3, mux).terms.length).toBe(2);
    expect(minimalDnf(3, rowsOf(3, () => false)).terms.length).toBe(0);
  });
});

describe('random restrictions and decision trees', () => {
  it('exact decision-tree depth on functions checked by hand', () => {
    for (let n = 1; n <= 8; n++) {
      expect(decisionTreeDepth(n, parityRows(n))).toBe(n);
      expect(decisionTreeDepth(n, andRows(n))).toBe(n);
      expect(decisionTreeDepth(n, orRows(n))).toBe(n);
    }
    expect(decisionTreeDepth(3, rowsOf(3, () => false))).toBe(0);
    expect(decisionTreeDepth(5, rowsOf(5, (x) => (x >> 3) & 1))).toBe(1);
    // Multiplexer: read s, then whichever of a and b it points at.
    expect(decisionTreeDepth(3, rowsOf(3, (x) => ((x >> 2) & 1 ? (x >> 1) & 1 : x & 1)))).toBe(2);
    expect(decisionTreeDepth(3, majorityRows(3))).toBe(3);
    // x₁ ∨ (x₂ ∧ x₃): if x₁ = 0 both of the others may be needed.
    expect(decisionTreeDepth(3, rowsOf(3, (x) => (x & 1) | (((x >> 1) & 1) & ((x >> 2) & 1))))).toBe(3);
    // A 4-way multiplexer on 6 inputs: two address bits, then one data bit.
    expect(decisionTreeDepth(6, rowsOf(6, (x) => (x >> (2 + (x & 3))) & 1))).toBe(3);
    expect(() => decisionTreeDepth(EXACT_DEPTH_LIMIT + 1, new Uint8Array(1 << (EXACT_DEPTH_LIMIT + 1)))).toThrow();
  });

  it('a restriction of parity is parity or its complement on the free variables', () => {
    const rng = mulberry32(9);
    const n = 10;
    for (let i = 0; i < 60; i++) {
      const r = randomRestriction(n, 0.4, rng);
      const { free, flipped } = restrictParity(r);
      expect(free).toBe(popcount(r.free));
      for (let sub = r.free; ; sub = (sub - 1) & r.free) {
        const x = (r.values & ~r.free) | sub;
        expect(popcount(x) & 1).toBe((popcount(sub) & 1) ^ (flipped ? 1 : 0));
        if (sub === 0) break;
      }
    }
  });

  it('restricting a DNF agrees with evaluating it', () => {
    const rng = mulberry32(21);
    for (let i = 0; i < 40; i++) {
      const dnf = randomKDnf(10, 8, 3, rng);
      for (const term of dnf.terms) {
        expect(popcount(term.pos | term.neg)).toBe(3);
        expect(term.pos & term.neg).toBe(0);
      }
      const r = randomRestriction(10, 0.3, rng);
      const restricted = restrictDnf(dnf, r);
      for (let sub = r.free; ; sub = (sub - 1) & r.free) {
        const x = (r.values & ~r.free) | sub;
        const want = evalDnf(dnf, x);
        expect(restricted.constant ?? evalDnf(restricted.dnf, sub)).toBe(want);
        if (sub === 0) break;
      }
      // Depth from the surviving terms equals depth from the full truth table of the restricted function.
      const viaTerms = restricted.constant === null ? dnfDecisionDepth(restricted.dnf).depth : 0;
      const freeVars = Array.from({ length: 10 }, (_, v) => v).filter((v) => (r.free >> v) & 1);
      const spread = (y: number) => freeVars.reduce((acc, v, j) => acc | (((y >> j) & 1) << v), 0);
      const rows = rowsOf(freeVars.length, (y) => evalDnf(dnf, (r.values & ~r.free) | spread(y)));
      expect(viaTerms).toBe(decisionTreeDepth(freeVars.length, rows));
    }
    const term = { pos: 0b0011, neg: 0b0100 };
    expect(restrictTerm(term, { n: 4, free: 0b1110, values: 0b0001 })).toEqual({ fate: 'alive', term: { pos: 0b0010, neg: 0b0100 } });
    expect(restrictTerm(term, { n: 4, free: 0b1110, values: 0b0000 }).fate).toBe('dead');
    expect(restrictTerm(term, { n: 4, free: 0b1000, values: 0b0011 }).fate).toBe('true');
    expect(dnfDecisionDepth(randomKDnf(16, 40, 4, mulberry32(1))).exact).toBe(false);
  });

  it('2,000 restrictions: a narrow DNF collapses, parity does not', () => {
    const rng = mulberry32(7);
    const n = 14;
    const dnf = randomKDnf(n, 20, 3, rng);
    const histogram = new Array<number>(n + 1).fill(0);
    let freeTotal = 0;
    for (let i = 0; i < 2000; i++) {
      const trial = restrictionTrial(dnf, 0.1, rng);
      expect(trial.exact).toBe(true);
      expect(trial.dnfDepth).toBeLessThanOrEqual(trial.free);
      histogram[trial.dnfDepth]++;
      freeTotal += trial.free;
    }
    const mean = histogram.reduce((acc, count, depth) => acc + count * depth, 0) / 2000;
    // Measured: mean depth 0.21 for the DNF against 1.41 free variables (parity's depth) on average.
    expect(mean).toBeLessThan(0.5);
    expect(freeTotal / 2000).toBeGreaterThan(1.2);
    expect(freeTotal / 2000).toBeLessThan(1.6);
    const tail = tailFractions(histogram);
    expect(tail[0]).toBe(1);
    expect(tail[1]).toBeLessThan(0.2);
    // Measured tail: 0.122, 0.058, 0.022, 0.007. Each step at least a factor 0.6 down.
    for (let t = 1; t <= 3; t++) expect(tail[t + 1]).toBeLessThanOrEqual(0.6 * tail[t]);
  });

  it('where the switching lemma says something, the measured tail is under its bound', () => {
    expect(switchingBound(0.1, 3, 2)).toBe(1);
    expect(switchingBound(0.05, 3, 2)).toBeCloseTo(0.5625, 12);
    const rng = mulberry32(13);
    for (const k of [2, 3]) {
      const dnf = randomKDnf(16, 24, k, rng);
      const histogram = new Array<number>(17).fill(0);
      for (let i = 0; i < 2000; i++) histogram[restrictionTrial(dnf, 0.05, rng).dnfDepth]++;
      const tail = tailFractions(histogram);
      for (let t = 1; t <= 6; t++) expect(tail[t]).toBeLessThanOrEqual(switchingBound(0.05, k, t));
    }
  });
});
