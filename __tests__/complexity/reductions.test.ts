import { describe, expect, it } from 'vitest';
import { countSolutions, isSatisfied, mulberry32, randomKCnf, forEachAssignment, type Formula } from '@/lib/complexity/cnf';
import {
  B,
  F,
  GADGET_EDGES,
  T,
  type Colour,
  assignmentToIndependentSet,
  colourGadget,
  colouringToAssignment,
  decodeShidoku,
  encodeShidoku,
  enumerateSolutions,
  formulaToColouring,
  formulaToIndependentSet,
  independentSetToAssignment,
  isIndependent,
  isProperColouring,
  isValidShidoku,
  maxIndependentSetSize,
  shidokuToAssignment,
  shidokuVar,
  shidokuVarInfo,
  threeColour,
} from '@/lib/complexity/reductions';

describe('3-SAT → Independent Set', () => {
  it('has 3m vertices, 3m triangle edges, and conflict edges only between x and ¬x', () => {
    const f = randomKCnf(5, 6, 3, mulberry32(1));
    const g = formulaToIndependentSet(f);
    expect(g.vertices).toHaveLength(18);
    expect(g.clauseEdges).toHaveLength(18);
    for (const [a, b] of g.conflictEdges) {
      expect(g.vertices[a].literal).toBe(-g.vertices[b].literal);
      expect(g.vertices[a].clause).not.toBe(g.vertices[b].clause);
    }
  });

  it('max independent set = m iff satisfiable, on 300 random formulas', () => {
    const rng = mulberry32(42);
    let sat = 0;
    for (let t = 0; t < 300; t++) {
      const n = 3 + (t % 4);
      const m = 2 + (t % 6); // m ≤ 7, so ≤ 21 vertices
      const f = randomKCnf(n, m, 3, rng);
      const g = formulaToIndependentSet(f);
      const alpha = maxIndependentSetSize(g);
      expect(alpha).toBeLessThanOrEqual(m);
      const satisfiable = countSolutions(f) > 0;
      if (satisfiable) sat++;
      expect(alpha === m).toBe(satisfiable);
    }
    expect(sat).toBeGreaterThan(50);
  });

  it('maps satisfying assignments to independent sets of size m and back', () => {
    const rng = mulberry32(7);
    for (let t = 0; t < 100; t++) {
      const f = randomKCnf(5, 6, 3, rng);
      const g = formulaToIndependentSet(f);
      forEachAssignment(f.n, (a) => {
        if (!isSatisfied(f, a)) return;
        const set = assignmentToIndependentSet(g, a);
        expect(set).toHaveLength(f.clauses.length);
        expect(isIndependent(g, set)).toBe(true);
        const partial = independentSetToAssignment(g, set, f.n);
        const completed = partial.map((v) => v ?? false);
        expect(isSatisfied(f, completed)).toBe(true);
      });
    }
  });

  it('catches contradictions as conflict edges', () => {
    const f: Formula = { n: 2, clauses: [[1, 2, 2], [-1, 2, 2]] };
    const g = formulaToIndependentSet(f);
    expect(isIndependent(g, [0, 3])).toBe(false); // x1 and ¬x1
    expect(isIndependent(g, [0, 4])).toBe(true);
  });
});

describe('3-SAT → 3-Colouring', () => {
  it('the OR gadget is colourable iff some input is T (all 8 inputs from {T,F}³)', () => {
    for (const a of [T, F] as Colour[])
      for (const b of [T, F] as Colour[])
        for (const c of [T, F] as Colour[]) {
          const r = colourGadget([a, b, c]);
          const anyTrue = a === T || b === T || c === T;
          expect(r.clashes.length === 0).toBe(anyTrue);
          if (anyTrue) expect(r.colours[5]).toBe(T);
        }
  });

  it('the gadget output can be any colour only as forced: with all inputs F the best colouring clashes once', () => {
    expect(colourGadget([F, F, F]).clashes).toHaveLength(1);
  });

  it('has 3 + 2n + 6m vertices and 3 + 3n + 12m edges', () => {
    const f = randomKCnf(4, 5, 3, mulberry32(3));
    const g = formulaToColouring(f);
    expect(g.size).toBe(3 + 8 + 30);
    expect(g.edges).toHaveLength(3 + 12 + 12 * 5);
    expect(GADGET_EDGES).toHaveLength(12);
  });

  it('is 3-colourable iff the formula is satisfiable, on 300 random formulas', () => {
    const rng = mulberry32(99);
    for (let t = 0; t < 300; t++) {
      const n = 3 + (t % 2);
      const m = 1 + (t % 9); // up to 9 clauses on 3–4 variables: many unsatisfiable
      const f = randomKCnf(n, m, 3, rng);
      const g = formulaToColouring(f);
      const r = threeColour(g);
      expect(r.aborted).toBe(false);
      const satisfiable = countSolutions(f) > 0;
      expect(r.colours !== null).toBe(satisfiable);
      if (r.colours) {
        expect(isProperColouring(g, r.colours)).toBe(true);
        expect([r.colours[0], r.colours[1], r.colours[2]]).toEqual([T, F, B]);
        expect(isSatisfied(f, colouringToAssignment(g, r.colours, n))).toBe(true);
      }
    }
  });

  it('stays fast on the largest demo size (6 variables, 12 clauses)', () => {
    const rng = mulberry32(5);
    for (let t = 0; t < 20; t++) {
      const f = randomKCnf(6, 12 + (t % 20), 3, rng);
      const r = threeColour(formulaToColouring(f));
      expect(r.aborted).toBe(false);
      expect(r.colours !== null).toBe(countSolutions(f) > 0);
      expect(r.nodes).toBeLessThan(200_000);
    }
  });
});

/** Count completions of a Shidoku puzzle by direct backtracking, independent of the CNF. */
function bruteCount(puzzle: number[][]): number {
  const g = puzzle.map((row) => row.slice());
  const ok = (r: number, c: number, d: number) => {
    for (let i = 0; i < 4; i++) {
      if (i !== c && g[r][i] === d) return false;
      if (i !== r && g[i][c] === d) return false;
    }
    const br = r - (r % 2);
    const bc = c - (c % 2);
    for (let i = br; i < br + 2; i++) for (let j = bc; j < bc + 2; j++) if ((i !== r || j !== c) && g[i][j] === d) return false;
    return true;
  };
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (g[r][c] && !ok(r, c, g[r][c])) return 0;
  const go = (k: number): number => {
    if (k === 16) return 1;
    const r = Math.floor(k / 4);
    const c = k % 4;
    if (g[r][c]) return go(k + 1);
    let total = 0;
    for (let d = 1; d <= 4; d++)
      if (ok(r, c, d)) {
        g[r][c] = d;
        total += go(k + 1);
        g[r][c] = 0;
      }
    return total;
  };
  return go(0);
}

describe('Shidoku → CNF', () => {
  const solved = [
    [1, 2, 3, 4],
    [3, 4, 1, 2],
    [2, 1, 4, 3],
    [4, 3, 2, 1],
  ];
  const empty = Array.from({ length: 4 }, () => [0, 0, 0, 0]);

  it('direct search finds the known total of 288 Shidoku grids', () => {
    expect(bruteCount(empty)).toBe(288);
  });

  it('numbers the 64 variables bijectively', () => {
    const seen = new Set<number>();
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 4; c++)
        for (let d = 1; d <= 4; d++) {
          const v = shidokuVar(r, c, d);
          expect(shidokuVarInfo(v)).toEqual([r, c, d]);
          seen.add(v);
        }
    expect([...seen].sort((a, b) => a - b)).toEqual(Array.from({ length: 64 }, (_, i) => i + 1));
  });

  it('has 16 + 96 + 3 × 96 clauses plus one per clue', () => {
    const { formula, kinds } = encodeShidoku(empty);
    expect(formula.clauses).toHaveLength(400);
    expect(kinds.filter((k) => k === 'cell-some')).toHaveLength(16);
    expect(kinds.filter((k) => k === 'row')).toHaveLength(96);
    const withClues = encodeShidoku([[1, 0, 0, 0], [0, 0, 0, 2], empty[2], empty[3]]);
    expect(withClues.formula.clauses).toHaveLength(402);
  });

  it('a valid grid satisfies the encoding; breaking it violates the encoding', () => {
    const { formula } = encodeShidoku(empty);
    expect(isValidShidoku(solved)).toBe(true);
    expect(isSatisfied(formula, shidokuToAssignment(solved))).toBe(true);
    const broken = solved.map((row) => row.slice());
    [broken[0][0], broken[0][1]] = [broken[0][1], broken[0][0]]; // swap in a row: columns now clash
    expect(isValidShidoku(broken)).toBe(false);
    expect(isSatisfied(formula, shidokuToAssignment(broken))).toBe(false);
  });

  it('solves a puzzle into a valid grid that respects the clues', () => {
    const puzzle = [
      [1, 0, 0, 0],
      [0, 0, 1, 0],
      [0, 1, 0, 0],
      [0, 0, 0, 1],
    ];
    const { formula } = encodeShidoku(puzzle);
    const { solutions } = enumerateSolutions(formula, 50);
    expect(solutions.length).toBeGreaterThan(0);
    for (const s of solutions) {
      const grid = decodeShidoku(s);
      expect(isValidShidoku(grid)).toBe(true);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (puzzle[r][c]) expect(grid[r][c]).toBe(puzzle[r][c]);
    }
  });

  it('a fixed first row 1 2 3 4 leaves exactly 288 / 4! = 12 grids, all distinct and valid', () => {
    // Relabelling digits permutes the 288 Shidoku grids freely, so each first row occurs 12 times.
    const puzzle = [[1, 2, 3, 4], empty[1], empty[2], empty[3]];
    const { solutions, complete } = enumerateSolutions(encodeShidoku(puzzle).formula, 1000, true);
    expect(complete).toBe(true);
    expect(solutions).toHaveLength(12);
    const keys = new Set(solutions.map((s) => decodeShidoku(s).flat().join('')));
    expect(keys.size).toBe(12);
    for (const s of solutions) expect(isValidShidoku(decodeShidoku(s))).toBe(true);
    expect(bruteCount(puzzle)).toBe(12);
  });

  it('conflicting clues give an unsatisfiable formula, including indirect conflicts', () => {
    const direct = [[1, 0, 0, 1], empty[1], empty[2], empty[3]];
    expect(enumerateSolutions(encodeShidoku(direct).formula, 1).solutions).toHaveLength(0);
    // No two clues repeat a digit in any row, column or box, yet the top-left cell can hold
    // nothing: its row already has 1 and 2, its column 3 and 4.
    const indirect = [
      [0, 2, 0, 1],
      [3, 0, 0, 0],
      [0, 0, 0, 0],
      [4, 0, 0, 0],
    ];
    expect(enumerateSolutions(encodeShidoku(indirect).formula, 1).solutions).toHaveLength(0);
  });

  it('full and positive-only blocking clauses count the same solutions as direct search', () => {
    const puzzles = [
      [
        [0, 0, 0, 4],
        [0, 0, 1, 0],
        [0, 3, 0, 0],
        [2, 0, 0, 0],
      ],
      [
        [1, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 2],
      ],
    ];
    for (const puzzle of puzzles) {
      const { formula } = encodeShidoku(puzzle);
      const full = enumerateSolutions(formula, 100);
      const pos = enumerateSolutions(formula, 100, true);
      expect(full.complete && pos.complete).toBe(true);
      expect(pos.solutions).toHaveLength(full.solutions.length);
      expect(full.solutions).toHaveLength(bruteCount(puzzle));
    }
  });
});
