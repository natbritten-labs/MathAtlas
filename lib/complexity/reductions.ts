/**
 * Three classic reductions, small enough to draw.
 *
 *  1. 3-SAT → Independent Set: a triangle per clause, conflict edges between
 *     complementary literals. Satisfiable iff there is an independent set of
 *     size m (one vertex per clause).
 *  2. 3-SAT → 3-Colouring: a palette triangle T, F, B; a literal pair per
 *     variable; a six-vertex OR gadget per clause whose output is forced to T.
 *     Satisfiable iff the graph is 3-colourable.
 *  3. Shidoku (4×4 Sudoku) → CNF: 64 variables x(r, c, d), "cell (r, c) holds d".
 *     Every grid puzzle is a SAT instance.
 */

import { type Assignment, type Clause, type Formula, literalValue } from './cnf';
import { dpll } from './dpll';

export type Edge = [number, number];

/* ------------------------------------------------------------------------ */
/* 1. Independent Set                                                        */
/* ------------------------------------------------------------------------ */

interface IsVertex {
  /** Index of the clause this vertex belongs to. */
  clause: number;
  /** Position of the literal within the clause. */
  pos: number;
  literal: number;
}

export interface IsGraph {
  vertices: IsVertex[];
  /** Edges inside a clause (the triangles): at most one vertex per clause. */
  clauseEdges: Edge[];
  /** Edges between x and ¬x in different clauses: no contradictory picks. */
  conflictEdges: Edge[];
  /** The independent-set size that certifies satisfiability: the number of clauses. */
  target: number;
}

export function formulaToIndependentSet(formula: Formula): IsGraph {
  const vertices: IsVertex[] = [];
  const clauseEdges: Edge[] = [];
  const conflictEdges: Edge[] = [];
  formula.clauses.forEach((clause, j) => {
    const start = vertices.length;
    clause.forEach((literal, pos) => vertices.push({ clause: j, pos, literal }));
    for (let a = start; a < vertices.length; a++)
      for (let b = a + 1; b < vertices.length; b++) clauseEdges.push([a, b]);
  });
  for (let a = 0; a < vertices.length; a++)
    for (let b = a + 1; b < vertices.length; b++)
      if (vertices[a].clause !== vertices[b].clause && vertices[a].literal === -vertices[b].literal)
        conflictEdges.push([a, b]);
  return { vertices, clauseEdges, conflictEdges, target: formula.clauses.length };
}

/** Edges of the graph with both endpoints in `set`. Empty iff the set is independent. */
export function violatedEdges(graph: IsGraph, set: Iterable<number>): Edge[] {
  const s = new Set(set);
  return [...graph.clauseEdges, ...graph.conflictEdges].filter(([a, b]) => s.has(a) && s.has(b));
}

export function isIndependent(graph: IsGraph, set: Iterable<number>): boolean {
  return violatedEdges(graph, set).length === 0;
}

/**
 * The forward direction of the proof: from a satisfying assignment, pick the
 * first true literal in each clause. Clauses with no true literal get no vertex.
 */
export function assignmentToIndependentSet(graph: IsGraph, assignment: Assignment): number[] {
  const chosen: number[] = [];
  const done = new Set<number>();
  graph.vertices.forEach((v, i) => {
    if (!done.has(v.clause) && literalValue(v.literal, assignment)) {
      chosen.push(i);
      done.add(v.clause);
    }
  });
  return chosen;
}

/**
 * The backward direction: each chosen vertex makes its literal true. Returns
 * values indexed 1..n: true, false, or null where the set says nothing (free).
 * For an independent set no variable is asked to be both.
 */
export function independentSetToAssignment(graph: IsGraph, set: Iterable<number>, n: number): (boolean | null)[] {
  const values: (boolean | null)[] = new Array(n + 1).fill(null);
  for (const i of set) {
    const lit = graph.vertices[i].literal;
    values[Math.abs(lit)] = lit > 0;
  }
  return values;
}

/** Size of a maximum independent set, by branch and bound on bitmasks (fine to ~30 vertices). */
export function maxIndependentSetSize(graph: IsGraph): number {
  const V = graph.vertices.length;
  if (V > 30) throw new Error('maxIndependentSetSize is brute force; keep the graph small');
  const nbr = new Array<number>(V).fill(0);
  for (const [a, b] of [...graph.clauseEdges, ...graph.conflictEdges]) {
    nbr[a] |= 1 << b;
    nbr[b] |= 1 << a;
  }
  const popcount = (x: number) => {
    let c = 0;
    while (x) {
      x &= x - 1;
      c++;
    }
    return c;
  };
  let best = 0;
  const go = (candidates: number, size: number) => {
    if (candidates === 0) {
      if (size > best) best = size;
      return;
    }
    if (size + popcount(candidates) <= best) return;
    const v = 31 - Math.clz32(candidates & -candidates); // lowest set bit
    const bit = 1 << v;
    go(candidates & ~bit & ~nbr[v], size + 1); // take v
    go(candidates & ~bit, size); // skip v
  };
  go(V === 0 ? 0 : V === 31 ? 0x7fffffff : (1 << V) - 1, 0);
  return best;
}

/* ------------------------------------------------------------------------ */
/* 2. 3-Colouring                                                            */
/* ------------------------------------------------------------------------ */

/** Colour names: 0 = T (true), 1 = F (false), 2 = B (base). */
export const T = 0;
export const F = 1;
export const B = 2;
export type Colour = 0 | 1 | 2;

/** Palette vertex indices. */
const PALETTE = { T: 0, F: 1, B: 2 } as const;

/**
 * The OR gadget, as local edges. Endpoints are gadget vertices 0–5 or the
 * external names 'a', 'b', 'c' (the three input literals) and 'F', 'B'
 * (palette vertices). Vertices: 0 = p₁, 1 = q₁, 2 = u (output of or(a, b)),
 * 3 = p₂, 4 = q₂, 5 = o (output of or(u, c), joined to F and B so it must be T).
 */
export type GadgetEnd = number | 'a' | 'b' | 'c' | 'F' | 'B';
export const GADGET_EDGES: [GadgetEnd, GadgetEnd][] = [
  ['a', 0],
  ['b', 1],
  [0, 1],
  [0, 2],
  [1, 2],
  [2, 3],
  ['c', 4],
  [3, 4],
  [3, 5],
  [4, 5],
  [5, 'F'],
  [5, 'B'],
];
export const GADGET_SIZE = 6;

export interface ColouringGraph {
  /** Number of vertices: 3 + 2n + 6m. */
  size: number;
  edges: Edge[];
  /** Vertex of x_v (index v) and ¬x_v; index 0 unused. */
  posVertex: number[];
  negVertex: number[];
  /** First vertex of each clause's gadget. */
  gadgetStart: number[];
  /** Graph vertex of each clause's three inputs (literal vertices). */
  gadgetInputs: [number, number, number][];
  /** For each edge, the clause whose gadget it belongs to, or −1 (palette / variable edges). */
  edgeClause: number[];
}

function literalVertex(graph: ColouringGraph, lit: number): number {
  return lit > 0 ? graph.posVertex[lit] : graph.negVertex[-lit];
}

/** Pad clauses shorter than 3 by repeating a literal (same truth value, same answer). */
function threeLiterals(clause: Clause): [number, number, number] {
  if (clause.length === 0 || clause.length > 3) throw new Error('clauses must have 1–3 literals');
  return [clause[0], clause[1] ?? clause[0], clause[2] ?? clause[1] ?? clause[0]];
}

export function formulaToColouring(formula: Formula): ColouringGraph {
  const edges: Edge[] = [];
  const edgeClause: number[] = [];
  const add = (a: number, b: number, clause = -1) => {
    edges.push([a, b]);
    edgeClause.push(clause);
  };
  add(PALETTE.T, PALETTE.F);
  add(PALETTE.F, PALETTE.B);
  add(PALETTE.T, PALETTE.B);
  const posVertex = [-1];
  const negVertex = [-1];
  for (let v = 1; v <= formula.n; v++) {
    const p = 3 + 2 * (v - 1);
    posVertex.push(p);
    negVertex.push(p + 1);
    add(p, p + 1);
    add(p, PALETTE.B);
    add(p + 1, PALETTE.B);
  }
  const graph: ColouringGraph = {
    size: 3 + 2 * formula.n + GADGET_SIZE * formula.clauses.length,
    edges,
    posVertex,
    negVertex,
    gadgetStart: [],
    gadgetInputs: [],
    edgeClause,
  };
  formula.clauses.forEach((clause, j) => {
    const start = 3 + 2 * formula.n + GADGET_SIZE * j;
    const lits = threeLiterals(clause);
    const inputs = lits.map((l) => literalVertex(graph, l)) as [number, number, number];
    graph.gadgetStart.push(start);
    graph.gadgetInputs.push(inputs);
    const resolve = (e: GadgetEnd): number =>
      typeof e === 'number'
        ? start + e
        : e === 'a'
          ? inputs[0]
          : e === 'b'
            ? inputs[1]
            : e === 'c'
              ? inputs[2]
              : e === 'F'
                ? PALETTE.F
                : PALETTE.B;
    for (const [x, y] of GADGET_EDGES) add(resolve(x), resolve(y), j);
  });
  return graph;
}

export interface GadgetColouring {
  /** Colours of the six gadget vertices. */
  colours: Colour[];
  /** Indices into GADGET_EDGES whose endpoints share a colour (empty if proper). */
  clashes: number[];
}

/**
 * Colour one OR gadget given its input colours, by trying all 3⁶ = 729
 * colourings. Returns a proper colouring if one exists, otherwise one with the
 * fewest clashing edges (so the picture can show where it breaks).
 */
export function colourGadget(inputs: [Colour, Colour, Colour]): GadgetColouring {
  const ext: Record<string, Colour> = { a: inputs[0], b: inputs[1], c: inputs[2], F, B };
  let best: GadgetColouring | null = null;
  const cols: Colour[] = new Array(GADGET_SIZE).fill(0);
  for (let code = 0; code < 3 ** GADGET_SIZE; code++) {
    let x = code;
    for (let i = 0; i < GADGET_SIZE; i++) {
      cols[i] = (x % 3) as Colour;
      x = Math.floor(x / 3);
    }
    const clashes: number[] = [];
    GADGET_EDGES.forEach(([p, q], k) => {
      const cp = typeof p === 'number' ? cols[p] : ext[p];
      const cq = typeof q === 'number' ? cols[q] : ext[q];
      if (cp === cq) clashes.push(k);
    });
    if (!best || clashes.length < best.clashes.length) {
      best = { colours: cols.slice(), clashes };
      if (clashes.length === 0) break;
    }
  }
  return best!;
}

export interface ColouringResult {
  colours: Colour[] | null;
  /** Number of colour choices tried. */
  nodes: number;
  aborted: boolean;
}

/**
 * Backtracking 3-colourer: forward checking, smallest domain first, and —
 * crucially for gadget graphs — when the uncoloured vertices fall apart into
 * independent pieces, each piece is solved on its own. The palette triangle is
 * fixed to T, F, B (any proper colouring can be renamed so).
 */
export function threeColour(graph: ColouringGraph, maxNodes = 1_000_000): ColouringResult {
  const N = graph.size;
  const adj: number[][] = Array.from({ length: N }, () => []);
  for (const [a, b] of graph.edges) {
    adj[a].push(b);
    adj[b].push(a);
  }
  const colour = new Int8Array(N).fill(-1);
  const domain = new Uint8Array(N).fill(7); // bitmask over 3 colours
  let nodes = 0;
  let aborted = false;

  const popcount3 = (m: number) => (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1);

  /** Colour v with c; prune neighbours. Returns the list of pruned vertices, or null on a wipe-out. */
  const assign = (v: number, c: number, pruned: number[]): boolean => {
    colour[v] = c;
    for (const w of adj[v]) {
      if (colour[w] === -1 && domain[w] & (1 << c)) {
        domain[w] &= ~(1 << c);
        pruned.push(w);
        if (domain[w] === 0) return false;
      } else if (colour[w] === c) return false;
    }
    return true;
  };
  const unassign = (v: number, c: number, pruned: number[]) => {
    colour[v] = -1;
    for (const w of pruned) domain[w] |= 1 << c;
  };

  const components = (verts: number[]): number[][] => {
    const inSet = new Set(verts);
    const seen = new Set<number>();
    const out: number[][] = [];
    for (const s of verts) {
      if (seen.has(s)) continue;
      const comp: number[] = [];
      const stack = [s];
      seen.add(s);
      while (stack.length) {
        const v = stack.pop()!;
        comp.push(v);
        for (const w of adj[v])
          if (inSet.has(w) && !seen.has(w)) {
            seen.add(w);
            stack.push(w);
          }
      }
      out.push(comp);
    }
    return out;
  };

  const solve = (verts: number[]): boolean => {
    if (verts.length === 0) return true;
    const comps = components(verts);
    if (comps.length === 1) return solveComponent(comps[0]);
    // Each component is independent once its boundary is coloured. If a later
    // one fails, wipe the colours the earlier ones chose before backtracking.
    const savedColour = colour.slice();
    const savedDomain = domain.slice();
    for (const comp of comps) {
      if (!solveComponent(comp)) {
        colour.set(savedColour);
        domain.set(savedDomain);
        return false;
      }
    }
    return true;
  };

  const solveComponent = (comp: number[]): boolean => {
    // smallest domain, then lowest index
    let v = comp[0];
    for (const w of comp) {
      const dw = popcount3(domain[w]);
      const dv = popcount3(domain[v]);
      if (dw < dv || (dw === dv && w < v)) v = w;
    }
    const rest = comp.filter((w) => w !== v);
    for (let c = 0; c < 3; c++) {
      if (!(domain[v] & (1 << c))) continue;
      if (nodes >= maxNodes) {
        aborted = true;
        return false;
      }
      nodes++;
      const pruned: number[] = [];
      const ok = assign(v, c, pruned);
      if (ok && solve(rest)) return true;
      unassign(v, c, pruned);
      if (aborted) return false;
    }
    return false;
  };

  const prunedPalette: number[] = [];
  if (
    !assign(PALETTE.T, T, prunedPalette) ||
    !assign(PALETTE.F, F, prunedPalette) ||
    !assign(PALETTE.B, B, prunedPalette)
  )
    return { colours: null, nodes, aborted };
  const rest = Array.from({ length: N - 3 }, (_, i) => i + 3);
  const ok = solve(rest);
  return { colours: ok ? (Array.from(colour) as Colour[]) : null, nodes, aborted };
}

/** Read the assignment off a proper colouring: x_v is true iff its vertex has the T colour. */
export function colouringToAssignment(graph: ColouringGraph, colours: Colour[], n: number): Assignment {
  const a: Assignment = [false];
  for (let v = 1; v <= n; v++) a.push(colours[graph.posVertex[v]] === colours[PALETTE.T]);
  return a;
}

/** True if no edge joins two vertices of the same colour. */
export function isProperColouring(graph: ColouringGraph, colours: Colour[]): boolean {
  return graph.edges.every(([a, b]) => colours[a] !== colours[b]);
}

/* ------------------------------------------------------------------------ */
/* 3. Shidoku → CNF                                                          */
/* ------------------------------------------------------------------------ */

/** A 4×4 grid, row-major; 0 = empty, 1–4 = digit. */
export type ShidokuGrid = number[][];

export type ShidokuClauseKind = 'cell-some' | 'cell-one' | 'row' | 'column' | 'box' | 'clue';

export const SHIDOKU_KIND_LABEL: Record<ShidokuClauseKind, string> = {
  'cell-some': 'each cell holds a digit',
  'cell-one': 'no cell holds two digits',
  row: 'no digit twice in a row',
  column: 'no digit twice in a column',
  box: 'no digit twice in a box',
  clue: 'clues',
};

/** Variable number of x(r, c, d), with r, c in 0..3 and d in 1..4: 1..64. */
export function shidokuVar(r: number, c: number, d: number): number {
  return 16 * r + 4 * c + d;
}

/** Inverse of shidokuVar: [r, c, d]. */
export function shidokuVarInfo(v: number): [number, number, number] {
  const k = v - 1;
  return [Math.floor(k / 16), Math.floor(k / 4) % 4, (k % 4) + 1];
}

/** Human-readable literal with 1-based row and column: ¬x(1,2,3). */
function formatShidokuLiteral(lit: number): string {
  const [r, c, d] = shidokuVarInfo(Math.abs(lit));
  return `${lit < 0 ? '¬' : ''}x(${r + 1},${c + 1},${d})`;
}

export function formatShidokuClause(clause: Clause): string {
  return clause.map(formatShidokuLiteral).join(' ∨ ');
}

/** The four cells of each row, column and 2×2 box, as [r, c] pairs. */
function shidokuUnits(): { kind: 'row' | 'column' | 'box'; cells: [number, number][] }[] {
  const units: { kind: 'row' | 'column' | 'box'; cells: [number, number][] }[] = [];
  for (let i = 0; i < 4; i++) {
    units.push({ kind: 'row', cells: [0, 1, 2, 3].map((c) => [i, c] as [number, number]) });
  }
  for (let i = 0; i < 4; i++) {
    units.push({ kind: 'column', cells: [0, 1, 2, 3].map((r) => [r, i] as [number, number]) });
  }
  for (let br = 0; br < 2; br++)
    for (let bc = 0; bc < 2; bc++) {
      const cells: [number, number][] = [];
      for (let dr = 0; dr < 2; dr++) for (let dc = 0; dc < 2; dc++) cells.push([2 * br + dr, 2 * bc + dc]);
      units.push({ kind: 'box', cells });
    }
  return units;
}

export interface ShidokuEncoding {
  formula: Formula;
  /** The category of each clause, parallel to formula.clauses. */
  kinds: ShidokuClauseKind[];
}

/** Encode a Shidoku puzzle (0 = blank) as CNF over the 64 variables x(r, c, d). */
export function encodeShidoku(grid: ShidokuGrid): ShidokuEncoding {
  const clauses: Clause[] = [];
  const kinds: ShidokuClauseKind[] = [];
  const push = (c: Clause, k: ShidokuClauseKind) => {
    clauses.push(c);
    kinds.push(k);
  };
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++) push([1, 2, 3, 4].map((d) => shidokuVar(r, c, d)), 'cell-some');
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++)
      for (let d = 1; d <= 4; d++)
        for (let e = d + 1; e <= 4; e++) push([-shidokuVar(r, c, d), -shidokuVar(r, c, e)], 'cell-one');
  for (const unit of shidokuUnits())
    for (let d = 1; d <= 4; d++)
      for (let i = 0; i < 4; i++)
        for (let j = i + 1; j < 4; j++) {
          const [r1, c1] = unit.cells[i];
          const [r2, c2] = unit.cells[j];
          push([-shidokuVar(r1, c1, d), -shidokuVar(r2, c2, d)], unit.kind);
        }
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++) if (grid[r][c]) push([shidokuVar(r, c, grid[r][c])], 'clue');
  return { formula: { n: 64, clauses }, kinds };
}

/** Read the grid off an assignment: the digit d with x(r, c, d) true (0 if none). */
export function decodeShidoku(assignment: Assignment): ShidokuGrid {
  const grid: ShidokuGrid = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++)
      for (let d = 1; d <= 4; d++) if (assignment[shidokuVar(r, c, d)]) grid[r][c] = d;
  return grid;
}

/** The assignment that a completely filled grid describes. */
export function shidokuToAssignment(grid: ShidokuGrid): Assignment {
  const a: Assignment = new Array(65).fill(false);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (grid[r][c]) a[shidokuVar(r, c, grid[r][c])] = true;
  return a;
}

/** A completed grid with every row, column and box a permutation of 1–4. */
export function isValidShidoku(grid: ShidokuGrid): boolean {
  return shidokuUnits().every((u) => {
    const digits = u.cells.map(([r, c]) => grid[r][c]).sort();
    return digits.join('') === '1234';
  });
}

/** Pairs of clue cells that clash directly (same digit in a shared row, column or box). */
export function clueClashes(grid: ShidokuGrid): [number, number][][] {
  const out: [number, number][][] = [];
  for (const u of shidokuUnits())
    for (let i = 0; i < 4; i++)
      for (let j = i + 1; j < 4; j++) {
        const [r1, c1] = u.cells[i];
        const [r2, c2] = u.cells[j];
        if (grid[r1][c1] && grid[r1][c1] === grid[r2][c2]) out.push([u.cells[i], u.cells[j]]);
      }
  return out;
}

export interface EnumerationStep {
  solution: Assignment | null;
  nodes: number;
}

/**
 * One step of model enumeration: solve, and if a solution is found return it
 * together with its blocking clause, which the caller adds before the next
 * step. Each step is one DPLL call, so a UI can run steps in separate slices.
 *
 * The blocking clause negates the whole assignment, or with `positiveOnly`
 * just its true variables — shorter, and still exact when every solution makes
 * the same number of variables true (as in Shidoku: exactly 16).
 */
export function nextSolution(
  formula: Formula,
  positiveOnly = false
): EnumerationStep & { blocking: Clause | null } {
  const r = dpll(formula);
  if (!r.satisfiable || !r.solution) return { solution: null, nodes: r.nodes, blocking: null };
  const blocking: Clause = [];
  for (let v = 1; v <= formula.n; v++) {
    if (r.solution[v]) blocking.push(-v);
    else if (!positiveOnly) blocking.push(v);
  }
  return { solution: r.solution, nodes: r.nodes, blocking };
}

/** Enumerate up to `limit` solutions by repeated solving with blocking clauses. */
export function enumerateSolutions(
  formula: Formula,
  limit: number,
  positiveOnly = false
): { solutions: Assignment[]; nodes: number; complete: boolean } {
  const work: Formula = { n: formula.n, clauses: formula.clauses.slice() };
  const solutions: Assignment[] = [];
  let nodes = 0;
  while (solutions.length < limit) {
    const step = nextSolution(work, positiveOnly);
    nodes += step.nodes;
    if (!step.solution || !step.blocking) return { solutions, nodes, complete: true };
    solutions.push(step.solution);
    work.clauses.push(step.blocking);
  }
  // one more call to learn whether we have found them all
  const last = nextSolution(work, positiveOnly);
  nodes += last.nodes;
  return { solutions, nodes, complete: !last.solution };
}
