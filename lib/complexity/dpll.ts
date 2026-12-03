import type { Assignment, Clause, Formula } from './cnf';

/**
 * A compact DPLL solver: unit propagation plus branching on the variable that
 * occurs most often in the shortest unsatisfied clauses. It is meant for the
 * demos (n up to a few hundred random 3-SAT variables), not for speed records.
 *
 * `nodes` counts branching decisions, the usual measure of search effort.
 */

export interface DpllResult {
  satisfiable: boolean;
  solution: Assignment | null;
  nodes: number;
  /** True if the node budget ran out before an answer. */
  aborted: boolean;
}

export interface DpllOptions {
  /** Unit propagation on (default) or off, to show what it saves. */
  unitPropagation?: boolean;
  /** Give up after this many branching nodes. */
  maxNodes?: number;
}

/** 0 = unassigned, 1 = true, −1 = false. */
type Values = Int8Array;

function litValue(lit: number, values: Values): number {
  const v = values[Math.abs(lit)];
  return lit > 0 ? v : -v;
}

/** Status of a clause: satisfied, falsified, or the list of open literals. */
function clauseState(clause: Clause, values: Values): 'sat' | number[] {
  const open: number[] = [];
  for (const lit of clause) {
    const v = litValue(lit, values);
    if (v === 1) return 'sat';
    if (v === 0) open.push(lit);
  }
  return open;
}

/**
 * Apply unit propagation to a fixed point. Returns false on a conflict.
 * Assigned variables are pushed onto `trail` so the caller can undo them.
 */
function propagate(clauses: Clause[], values: Values, trail: number[]): boolean {
  let changed = true;
  while (changed) {
    changed = false;
    for (const c of clauses) {
      const s = clauseState(c, values);
      if (s === 'sat') continue;
      if (s.length === 0) return false;
      if (s.length === 1) {
        const lit = s[0];
        values[Math.abs(lit)] = lit > 0 ? 1 : -1;
        trail.push(Math.abs(lit));
        changed = true;
      }
    }
  }
  return true;
}

/** Pick a branching literal; null if every clause is satisfied; 0 on a conflict. */
function chooseLiteral(clauses: Clause[], values: Values): number | null {
  let shortest = Infinity;
  const score = new Map<number, number>();
  let anyOpen = false;
  for (const c of clauses) {
    const s = clauseState(c, values);
    if (s === 'sat') continue;
    anyOpen = true;
    if (s.length === 0) return 0;
    if (s.length < shortest) {
      shortest = s.length;
      score.clear();
    }
    if (s.length === shortest) for (const lit of s) score.set(lit, (score.get(lit) ?? 0) + 1);
  }
  if (!anyOpen) return null;
  let best = 0;
  let bestScore = -1;
  for (const [lit, sc] of score) {
    if (sc > bestScore || (sc === bestScore && Math.abs(lit) < Math.abs(best))) {
      best = lit;
      bestScore = sc;
    }
  }
  return best;
}

export function dpll(formula: Formula, options: DpllOptions = {}): DpllResult {
  const { unitPropagation = true, maxNodes = Infinity } = options;
  const values: Values = new Int8Array(formula.n + 1);
  let nodes = 0;
  let aborted = false;

  const search = (): boolean => {
    const trail: number[] = [];
    const undo = () => {
      for (const v of trail) values[v] = 0;
    };
    if (unitPropagation && !propagate(formula.clauses, values, trail)) {
      undo();
      return false;
    }
    const lit = chooseLiteral(formula.clauses, values);
    if (lit === null) return true;
    if (lit === 0) {
      undo();
      return false;
    }
    for (const sign of [1, -1]) {
      if (nodes >= maxNodes) {
        aborted = true;
        undo();
        return false;
      }
      nodes++;
      const v = Math.abs(lit);
      values[v] = (lit > 0 ? 1 : -1) * sign;
      if (search()) return true;
      values[v] = 0;
      if (aborted) break;
    }
    undo();
    return false;
  };

  const satisfiable = search();
  let solution: Assignment | null = null;
  if (satisfiable) {
    solution = [false];
    // unassigned variables are free; set them false
    for (let v = 1; v <= formula.n; v++) solution.push(values[v] === 1);
  }
  return { satisfiable: satisfiable && !aborted, solution, nodes, aborted };
}
