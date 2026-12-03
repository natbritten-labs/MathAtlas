import { describe, expect, it, vi } from 'vitest';
import {
  CLAUSE_GROUPS, cellContents, cellRange, cellState, cellSymbol, colouringFromAssignment, colouringSizes, colouringToSat,
  compileTableau, createSolver, decodePartial, decodeTableau, describeVariable, evaluateWide, gateClauses, headCell,
  illegalWindows, isHeadCell, isValidComputation, legalWindows, runTableau, solve, splitClause, startsCorrectly,
  tableauAccepts, tableauChoices, tableauFormulaSize, tableauVariable, toThreeSat, transitionsOf, tseitin, windowAt,
  windowKey, type WideCircuit, type WideOp,
} from '@/lib/pnp/cook-levin';
import {
  EQUAL_BLOCKS, GUESS_PAIR, INCREMENT, PALINDROME, applyTransition, initialConfiguration, machine, options, run,
  runNondeterministic, type TuringMachine,
} from '@/lib/pnp/turing';
import { completeGraph, cycleGraph, findColouring, isProperColouring, makeGraph, randomGraph } from '@/lib/pnp/graphs';
import {
  assignmentFromIndex, bruteForceSolve, isSatisfied, mulberry32, randomKCnf, type Clause, type Formula,
} from '@/lib/complexity/cnf';
import { dpll } from '@/lib/complexity/dpll';

function words(alphabet: string[], maxLength: number): string[] {
  const out = [''];
  for (let i = 0; i < out.length; i++) {
    if (out[i].length < maxLength) for (const a of alphabet) out.push(out[i] + a);
  }
  return out;
}

// Exhaustive checks here take about a second locally and several on CI runners.
vi.setConfig({ testTimeout: 30_000 });

describe('tableaux and legal windows', () => {
  it('cells carry a symbol and, under the head, a state', () => {
    const h = headCell('scan', '0');
    expect(isHeadCell(h)).toBe(true);
    expect(cellState(h)).toBe('scan');
    expect(cellSymbol(h)).toBe('0');
    expect(isHeadCell('_')).toBe(false);
    expect(cellState('1')).toBeNull();
    expect(cellSymbol('1')).toBe('1');
  });

  it('the tableau of a run has one row per step and the start configuration on top', () => {
    const tab = runTableau(PALINDROME, '0110');
    expect(tab.rows.length).toBe(run(PALINDROME, '0110').steps + 1);
    expect(tab.rows[0]).toEqual(['start:0', '1', '1', '0', '_']);
    expect(startsCorrectly(PALINDROME, '0110', tab)).toBe(true);
    expect(tableauAccepts(PALINDROME, tab)).toBe(true);
    expect(tableauAccepts(PALINDROME, runTableau(PALINDROME, '0111'))).toBe(false);
    // Every row has exactly one head.
    for (const row of tab.rows) expect(row.filter(isHeadCell).length).toBe(1);
  });

  it('a missing rule is a step to the rejecting state', () => {
    expect(transitionsOf(EQUAL_BLOCKS, 'findB', '_')).toEqual([{ write: '_', move: 'S', next: 'reject' }]);
    expect(transitionsOf(EQUAL_BLOCKS, 'accept', 'a')).toEqual([]);
    expect(transitionsOf(GUESS_PAIR, 'scan', '0').length).toBe(2);
  });

  it('every window of every real run is legal (inputs up to length 6)', () => {
    for (const m of [PALINDROME, INCREMENT, EQUAL_BLOCKS]) {
      const legal = legalWindows(m);
      let checked = 0;
      for (const input of words(m.inputAlphabet, 6)) {
        const tab = runTableau(m, input);
        expect(illegalWindows(legal, tab)).toEqual([]);
        expect(isValidComputation(m, input, tab, legal)).toBe(true);
        checked += (tab.rows.length - 1) * tab.rows[0].length;
      }
      expect(checked).toBeGreaterThan(1000);
    }
  });

  it('every branch of a nondeterministic machine uses only legal windows', () => {
    const legal = legalWindows(GUESS_PAIR);
    const rng = mulberry32(5);
    for (const input of words(['0', '1'], 5)) {
      const choices = Array.from({ length: 8 }, () => (rng() < 0.5 ? 0 : 1));
      const tab = runTableau(GUESS_PAIR, input, { choices, steps: 8 });
      expect(tab.rows.length).toBe(9);
      expect(illegalWindows(legal, tab)).toEqual([]);
    }
  });

  it('counts the legal windows of the ready-made machines', () => {
    // No head on top: 27 tops × (unchanged, or a head stepping in from either side); head on top: 3 places × heads × 9.
    expect(legalWindows(INCREMENT).size).toBe(27 * 3 + 3 * 12 * 9);
    expect(legalWindows(PALINDROME).size).toBe(27 * 7 + 3 * 24 * 9);
  });

  it('corrupting any one cell of a deterministic run creates an illegal window or a wrong first row', () => {
    for (const [m, input] of [[PALINDROME, '0110'], [INCREMENT, '1011'], [EQUAL_BLOCKS, 'aabb']] as const) {
      const legal = legalWindows(m);
      const contents = cellContents(m);
      const tab = runTableau(m, input);
      const rng = mulberry32(11);
      for (let t = 0; t < tab.rows.length; t++) {
        for (let c = 0; c < tab.rows[t].length; c++) {
          const original = tab.rows[t][c];
          let other = original;
          while (other === original) other = contents[Math.floor(rng() * contents.length)];
          tab.rows[t][c] = other;
          expect(isValidComputation(m, input, tab, legal)).toBe(false);
          if (t > 0) {
            const bad = illegalWindows(legal, tab);
            expect(bad.length).toBeGreaterThan(0);
            // The damage is local: every illegal window touches the edited cell.
            for (const [bt, bc] of bad) {
              expect(bt === t || bt === t - 1).toBe(true);
              expect(Math.abs(bc - c)).toBeLessThanOrEqual(1);
            }
          }
          tab.rows[t][c] = original;
        }
      }
    }
  });

  it('windows read blank outside the grid', () => {
    const tab = runTableau(INCREMENT, '1');
    expect(windowAt(tab, 0, 0).length).toBe(6);
    expect(windowKey(windowAt({ lo: 0, rows: [['a'], ['b']] }, 0, 0))).toBe('_ a _ _ b _');
  });

  it('a tableau reads back as the choices that produce it', () => {
    const r = runNondeterministic(GUESS_PAIR, '0100');
    const tab = runTableau(GUESS_PAIR, '0100', { choices: r.acceptingChoices!, steps: 6 });
    expect(tableauAccepts(GUESS_PAIR, tab)).toBe(true);
    expect(tableauChoices(GUESS_PAIR, '0100', tab)).toEqual(r.acceptingChoices);
    tab.rows[2][1] = '0';
    expect(tableauChoices(GUESS_PAIR, '0100', tab)).toBeNull();
  });
});

describe('the solver', () => {
  it('agrees with brute force and with the reference DPLL on random 3-CNF', () => {
    const rng = mulberry32(2024);
    let sat = 0;
    for (let i = 0; i < 150; i++) {
      const n = 6 + Math.floor(rng() * 9);
      const f = randomKCnf(n, Math.round(n * (3 + rng() * 2.5)), 3, rng);
      const mine = solve(f);
      expect(mine.satisfiable).toBe(bruteForceSolve(f).solution !== null);
      expect(mine.satisfiable).toBe(dpll(f).satisfiable);
      if (mine.satisfiable) {
        sat++;
        expect(isSatisfied(f, mine.solution!)).toBe(true);
      } else expect(mine.solution).toBeNull();
    }
    expect(sat).toBeGreaterThan(30);
    expect(sat).toBeLessThan(120);
  });

  it('handles unit, empty, repeated and tautological clauses', () => {
    expect(solve({ n: 2, clauses: [[1], [-1, 2]] }).solution).toEqual([false, true, true]);
    expect(solve({ n: 2, clauses: [[1], [-1]] }).satisfiable).toBe(false);
    expect(solve({ n: 1, clauses: [[]] }).satisfiable).toBe(false);
    expect(solve({ n: 2, clauses: [[1, -1], [2, 2], [-1, -1]] }).solution).toEqual([false, false, true]);
    expect(solve({ n: 3, clauses: [] }).satisfiable).toBe(true);
  });

  it('can be paused and resumed without changing the answer', () => {
    const rng = mulberry32(7);
    for (let i = 0; i < 30; i++) {
      const f = randomKCnf(30, 126, 3, rng);
      const whole = solve(f);
      const solver = createSolver(f);
      let pauses = 0;
      while (solver.run(5) === 'running') pauses++;
      expect(pauses).toBeGreaterThan(0);
      expect(solver.status() === 'sat').toBe(whole.satisfiable);
      expect(solver.stats().decisions).toBe(whole.decisions);
      expect(solver.stats().propagations).toBe(whole.propagations);
      if (whole.satisfiable) expect(solver.model()).toEqual(whole.solution);
    }
  });
});

describe('the compiler from machine to formula', () => {
  it('GUESS_PAIR: satisfiable exactly when some branch accepts (all inputs up to length 7)', () => {
    let yes = 0;
    let no = 0;
    for (const input of words(['0', '1'], 7)) {
      const time = input.length + 2;
      const compiled = compileTableau(GUESS_PAIR, input, time);
      const result = solve(compiled.formula);
      const truth = runNondeterministic(GUESS_PAIR, input, time);
      expect(truth.truncated).toBe(false);
      expect(result.satisfiable).toBe(truth.accepted);
      if (!result.satisfiable) {
        no++;
        continue;
      }
      yes++;
      // The assignment decodes to a valid accepting computation…
      expect(isSatisfied(compiled.formula, result.solution!)).toBe(true);
      const tab = decodeTableau(compiled, result.solution!);
      expect(tab.rows.length).toBe(time + 1);
      expect(isValidComputation(GUESS_PAIR, input, tab)).toBe(true);
      expect(tableauAccepts(GUESS_PAIR, tab)).toBe(true);
      // …and to guesses that replay to accept on the real machine.
      const choices = tableauChoices(GUESS_PAIR, input, tab);
      expect(choices).not.toBeNull();
      let config = initialConfiguration(GUESS_PAIR, input);
      for (const choice of choices!) config = applyTransition(config, options(GUESS_PAIR, config)[choice]);
      expect(config.state).toBe('accept');
    }
    expect(yes).toBeGreaterThan(100);
    expect(no).toBeGreaterThan(30);
  });

  it('the time bound matters: too few rows and a yes-instance becomes unsatisfiable', () => {
    // 0000 accepts in exactly 4 steps (guess at once, three steps right, compare).
    expect(solve(compileTableau(GUESS_PAIR, '0000', 3).formula).satisfiable).toBe(false);
    expect(solve(compileTableau(GUESS_PAIR, '0000', 4).formula).satisfiable).toBe(true);
    // 10000 has to scan one cell first.
    expect(solve(compileTableau(GUESS_PAIR, '10000', 4).formula).satisfiable).toBe(false);
    expect(solve(compileTableau(GUESS_PAIR, '10000', 5).formula).satisfiable).toBe(true);
  });

  it('deterministic machines that move both ways compile correctly too', () => {
    for (const [m, input] of [[PALINDROME, '010'], [PALINDROME, '011'], [INCREMENT, '11'], [EQUAL_BLOCKS, 'ab'], [EQUAL_BLOCKS, 'aab']] as const) {
      const truth = run(m, input);
      const compiled = compileTableau(m, input, truth.steps);
      const result = solve(compiled.formula);
      expect(result.satisfiable).toBe(truth.accepted);
      if (result.satisfiable) {
        const tab = decodeTableau(compiled, result.solution!);
        // The decoded tableau is the machine's own run, on a wider strip of tape.
        const { lo, hi } = cellRange(m, input.length, truth.steps);
        expect(tab).toEqual(runTableau(m, input, { steps: truth.steps, lo, hi }));
      }
    }
  });

  it('random nondeterministic machines: satisfiable exactly when a branch accepts in time', () => {
    const rng = mulberry32(99);
    const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rng() * xs.length)];
    const states = ['p', 'q', 'r'];
    const symbols = ['0', '1', '_'];
    let yes = 0;
    let no = 0;
    for (let trial = 0; trial < 40; trial++) {
      const spec: Record<string, Record<string, string[]>> = {};
      for (const state of states) {
        spec[state] = {};
        for (const symbol of symbols) {
          if (rng() < 0.15) continue; // a missing rule rejects
          const count = rng() < 0.5 ? 1 : rng() < 0.7 ? 2 : 3;
          spec[state][symbol] = Array.from(
            { length: count },
            () => `${pick(symbols)} ${pick(['L', 'R', 'S'])} ${rng() < 0.12 ? 'accept' : pick(states)}`,
          );
        }
      }
      const m: TuringMachine = machine('random', '', ['0', '1'], 'p', spec);
      const legal = legalWindows(m);
      for (const input of ['', '0', '10', '011']) {
        const time = 2 + Math.floor(rng() * 3);
        const compiled = compileTableau(m, input, time);
        expect(compiled.formula.n).toBe(tableauFormulaSize(m, input.length, time).variables);
        expect(compiled.formula.clauses.length).toBe(tableauFormulaSize(m, input.length, time).total);
        const result = solve(compiled.formula);
        const truth = runNondeterministic(m, input, time);
        expect(result.satisfiable).toBe(truth.accepted);
        if (result.satisfiable) {
          yes++;
          const tab = decodeTableau(compiled, result.solution!);
          expect(isValidComputation(m, input, tab, legal)).toBe(true);
          expect(tableauAccepts(m, tab)).toBe(true);
          expect(tableauChoices(m, input, tab)).not.toBeNull();
        } else no++;
      }
    }
    expect(yes).toBeGreaterThan(15);
    expect(no).toBeGreaterThan(15);
  });

  it('variable and clause counts match the closed forms', () => {
    for (const [m, n, time] of [[GUESS_PAIR, 4, 6], [GUESS_PAIR, 8, 10], [GUESS_PAIR, 0, 1], [PALINDROME, 2, 5], [INCREMENT, 3, 4], [EQUAL_BLOCKS, 2, 3]] as const) {
      const input = m.inputAlphabet[0].repeat(n);
      const compiled = compileTableau(m, input, time);
      const size = tableauFormulaSize(m, n, time);
      expect(compiled.formula.n).toBe(size.variables);
      expect(compiled.formula.clauses.length).toBe(size.total);
      for (const g of CLAUSE_GROUPS) expect(compiled.groups[g].to - compiled.groups[g].from).toBe(size.clauses[g]);
      expect(compiled.width).toBe(size.width);
      expect(compiled.contents.length).toBe(size.contents);
    }
    // GUESS_PAIR never moves left, so the tableau is (T + 1) × (T + 1) with 30 contents per cell.
    const size = tableauFormulaSize(GUESS_PAIR, 6, 8);
    expect(size.contents).toBe(30);
    expect(size.variables).toBe(9 * 9 * 30);
    expect(size.clauses.start).toBe(9);
    expect(size.clauses.cell).toBe(81 * (1 + (30 * 29) / 2));
    expect(size.clauses.accept).toBe(1);
  });

  it('variables number (time, cell, content) triples and decode back', () => {
    const compiled = compileTableau(GUESS_PAIR, '01', 3);
    const k = compiled.contents.indexOf('scan:1');
    const v = tableauVariable(compiled, 2, 1, k);
    expect(describeVariable(compiled, v)).toEqual({ t: 2, col: 1, content: 'scan:1' });
    expect(describeVariable(compiled, compiled.formula.n)).toEqual({ t: 3, col: 3, content: compiled.contents[29] });
    // The start group pins row 0 and nothing else.
    const start = compiled.formula.clauses.slice(compiled.groups.start.from, compiled.groups.start.to);
    expect(start.map(([lit]) => describeVariable(compiled, lit))).toEqual([
      { t: 0, col: 0, content: 'scan:0' },
      { t: 0, col: 1, content: '1' },
      { t: 0, col: 2, content: '_' },
      { t: 0, col: 3, content: '_' },
    ]);
    // A partial assignment decodes to a partly filled tableau.
    const partial = decodePartial(compiled, (x) => x === v);
    expect(partial[2][1]).toBe('scan:1');
    expect(partial[0][0]).toBeNull();
    expect(() => decodeTableau(compiled, new Array(compiled.formula.n + 1).fill(false))).toThrow();
  });
});

describe('circuits to clauses', () => {
  const randomCircuit = (rng: () => number): WideCircuit => {
    const inputs = 2 + Math.floor(rng() * 4);
    const gates: WideCircuit['gates'] = [];
    const count = 2 + Math.floor(rng() * 7);
    for (let g = 0; g < count; g++) {
      const op = (['AND', 'OR', 'NAND', 'XOR', 'NOT'] as WideOp[])[Math.floor(rng() * 5)];
      const arity = op === 'NOT' ? 1 : op === 'XOR' ? 2 : 1 + Math.floor(rng() * 4);
      gates.push({ op, inputs: Array.from({ length: arity }, () => Math.floor(rng() * (inputs + g))) });
    }
    return { inputs, gates };
  };

  it('z = a ∧ b becomes the three textbook clauses', () => {
    expect(gateClauses({ op: 'AND', inputs: [0, 1] }, 2)).toEqual([[-3, 1], [-3, 2], [3, -1, -2]]);
  });

  it('Tseitin: the formula has exactly the accepting inputs of the circuit, each with one extension', () => {
    const rng = mulberry32(31);
    for (let trial = 0; trial < 120; trial++) {
      const c = randomCircuit(rng);
      const { formula, ranges } = tseitin(c);
      expect(formula.n).toBe(c.inputs + c.gates.length);
      expect(ranges.length).toBe(c.gates.length);
      expect(ranges[ranges.length - 1][1]).toBe(formula.clauses.length - 1);
      // Count satisfying assignments by their input part.
      const models = new Map<number, number>();
      for (let x = 0; x < 2 ** formula.n; x++) {
        const a = assignmentFromIndex(formula.n, x);
        if (isSatisfied(formula, a)) {
          const key = Math.floor(x / 2 ** c.gates.length);
          models.set(key, (models.get(key) ?? 0) + 1);
        }
      }
      for (let x = 0; x < 2 ** c.inputs; x++) {
        const bits = assignmentFromIndex(c.inputs, x).slice(1);
        const wires = evaluateWide(c, bits);
        expect(models.get(x) ?? 0).toBe(wires[wires.length - 1] ? 1 : 0);
        // The one extension is the circuit's own wire values.
        if (wires[wires.length - 1]) expect(isSatisfied(formula, [false, ...wires])).toBe(true);
      }
    }
  });

  it('clause splitting keeps exactly the same satisfying assignments of the original variables', () => {
    const rng = mulberry32(8);
    for (let trial = 0; trial < 60; trial++) {
      const n = 4 + Math.floor(rng() * 5);
      const clauses: Clause[] = Array.from({ length: 1 + Math.floor(rng() * 3) }, () => {
        const length = 1 + Math.floor(rng() * n);
        const vars = Array.from({ length: n }, (_, i) => i + 1).sort(() => rng() - 0.5).slice(0, length);
        return vars.map((v) => (rng() < 0.5 ? v : -v));
      });
      const original: Formula = { n, clauses };
      const { formula, chains } = toThreeSat(original);
      expect(formula.clauses.every((c) => c.length <= 3)).toBe(true);
      const long = clauses.filter((c) => c.length > 3);
      expect(chains.length).toBe(long.length);
      expect(formula.n).toBe(n + long.reduce((s, c) => s + c.length - 3, 0));
      expect(formula.clauses.length).toBe(clauses.length + long.reduce((s, c) => s + c.length - 3, 0));
      const extra = formula.n - n;
      for (let x = 0; x < 2 ** n; x++) {
        const a = assignmentFromIndex(n, x);
        let extends_ = false;
        for (let y = 0; y < 2 ** extra && !extends_; y++) {
          extends_ = isSatisfied(formula, [...a, ...assignmentFromIndex(extra, y).slice(1)]);
        }
        expect(extends_).toBe(isSatisfied(original, a));
      }
    }
  });

  it('splits a five-literal clause into a chain of three', () => {
    expect(splitClause([1, -2, 3, 4, -5], 6)).toEqual({ pieces: [[1, -2, 6], [-6, 3, 7], [-7, 4, -5]], fresh: [6, 7] });
    expect(splitClause([1, 2, 3], 9)).toEqual({ pieces: [[1, 2, 3]], fresh: [] });
  });

  it('the colouring verifier accepts exactly the proper 3-colourings', () => {
    const g = makeGraph(4, [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]]);
    const { circuit } = colouringToSat(g).verifier;
    for (let x = 0; x < 256; x++) {
      const bits = assignmentFromIndex(8, x).slice(1);
      const colours = [0, 1, 2, 3].map((v) => (bits[2 * v] ? 2 : 0) + (bits[2 * v + 1] ? 1 : 0));
      const wires = evaluateWide(circuit, bits);
      expect(wires[wires.length - 1]).toBe(colours.every((c) => c < 3) && isProperColouring(g, colours));
    }
  });

  it('3-colouring pipeline: satisfiable exactly when the graph is 3-colourable (40 random graphs)', () => {
    const rng = mulberry32(404);
    let yes = 0;
    let no = 0;
    for (let trial = 0; trial < 40; trial++) {
      const g = randomGraph(6 + (trial % 2), 0.35 + 0.4 * rng(), rng);
      const { verifier, cnf, threeSat } = colouringToSat(g);
      const sizes = colouringSizes(g.n, g.edges.length);
      expect(verifier.circuit.gates.length).toBe(sizes.gates);
      expect(cnf.formula.n).toBe(sizes.variables);
      expect(cnf.formula.clauses.length).toBe(sizes.clauses);
      expect(threeSat.formula.n).toBe(sizes.threeSatVariables);
      expect(threeSat.formula.clauses.length).toBe(sizes.threeSatClauses);
      expect(threeSat.formula.clauses.every((c) => c.length <= 3)).toBe(true);
      const colourable = findColouring(g, 3) !== null;
      for (const formula of [cnf.formula, threeSat.formula]) {
        const result = solve(formula);
        expect(result.satisfiable).toBe(colourable);
        expect(dpll(formula).satisfiable).toBe(colourable);
        if (result.satisfiable) {
          const colours = colouringFromAssignment(g, result.solution!);
          expect(colours.every((c) => c >= 0 && c <= 2)).toBe(true);
          expect(isProperColouring(g, colours)).toBe(true);
        }
      }
      if (colourable) yes++;
      else no++;
    }
    expect(yes).toBeGreaterThan(8);
    expect(no).toBeGreaterThan(8);
  });

  it('K₄ is where three colours stop being enough', () => {
    expect(solve(colouringToSat(completeGraph(3)).threeSat.formula).satisfiable).toBe(true);
    expect(solve(colouringToSat(completeGraph(4)).threeSat.formula).satisfiable).toBe(false);
    expect(solve(colouringToSat(cycleGraph(5)).threeSat.formula).satisfiable).toBe(true);
  });
});
