import type { Assignment, Clause, Formula } from './cnf';

/**
 * A DPLL search that records its whole search tree, for drawing.
 *
 * The branching rule is deliberately plain — the lowest-numbered unassigned
 * variable, True first — so that switching unit propagation on and off is
 * the only difference between the two trees. Each node is one decision
 * (x_v = True or False) followed, if unit propagation is on, by every literal
 * that the decision forces. A node ends as a branch (it has children), a
 * conflict (some clause has every literal false), a solution (every clause is
 * satisfied), or a cut (the node budget ran out).
 */

interface Propagation {
  /** The literal made true. */
  lit: number;
  /** Index of the unit clause that forced it. */
  reason: number;
}

type NodeStatus = 'branch' | 'conflict' | 'sat' | 'cut';

export interface TraceNode {
  id: number;
  parent: number | null;
  depth: number;
  /** The decision literal made at this node; null at the root. */
  decision: number | null;
  /** Literals forced by unit propagation after the decision, in order. */
  propagated: Propagation[];
  status: NodeStatus;
  /** For a conflict: the index of the clause that became all-false. */
  conflict: number | null;
  children: number[];
}

export interface DpllTrace {
  /** Nodes in the order the search visits them (id = index). */
  nodes: TraceNode[];
  /** True or false, or null if the budget ran out first. */
  satisfiable: boolean | null;
  solution: Assignment | null;
  solutionNode: number | null;
  aborted: boolean;
  /** Decision nodes, i.e. every node except the root. */
  decisions: number;
  propagations: number;
  conflicts: number;
}

export interface TraceOptions {
  unitPropagation?: boolean;
  /** Stop after this many tree nodes (the root counts). */
  maxNodes?: number;
}

/** 0 = unassigned, 1 = true, −1 = false. */
type Values = Int8Array;

function litValue(lit: number, values: Values): number {
  const v = values[Math.abs(lit)];
  return lit > 0 ? v : -v;
}

/** 'sat', or the open literals (empty: the clause is falsified). */
function clauseState(clause: Clause, values: Values): 'sat' | number[] {
  const open: number[] = [];
  for (const lit of clause) {
    const v = litValue(lit, values);
    if (v === 1) return 'sat';
    if (v === 0) open.push(lit);
  }
  return open;
}

function setLit(lit: number, values: Values) {
  values[Math.abs(lit)] = lit > 0 ? 1 : -1;
}

/**
 * Unit propagation to a fixed point. Forced literals are appended to `out`
 * and their variables to `trail`. Returns the index of a falsified clause, or −1.
 */
function propagate(clauses: Clause[], values: Values, trail: number[], out: Propagation[] | null): number {
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < clauses.length; i++) {
      const s = clauseState(clauses[i], values);
      if (s === 'sat') continue;
      if (s.length === 0) return i;
      if (s.length === 1) {
        setLit(s[0], values);
        trail.push(Math.abs(s[0]));
        out?.push({ lit: s[0], reason: i });
        changed = true;
      }
    }
  }
  return -1;
}

function falsifiedClause(clauses: Clause[], values: Values): number {
  for (let i = 0; i < clauses.length; i++) {
    const s = clauseState(clauses[i], values);
    if (s !== 'sat' && s.length === 0) return i;
  }
  return -1;
}

function allSatisfied(clauses: Clause[], values: Values): boolean {
  return clauses.every((c) => clauseState(c, values) === 'sat');
}

function lowestUnassigned(n: number, values: Values): number {
  for (let v = 1; v <= n; v++) if (values[v] === 0) return v;
  return 0;
}

export function traceDpll(formula: Formula, options: TraceOptions = {}): DpllTrace {
  const { unitPropagation = true, maxNodes = 3000 } = options;
  const { n, clauses } = formula;
  const values: Values = new Int8Array(n + 1);
  const nodes: TraceNode[] = [];
  let aborted = false;
  let solution: Assignment | null = null;
  let solutionNode: number | null = null;
  let propagations = 0;
  let conflicts = 0;

  const visit = (parent: number | null, decision: number | null, depth: number): boolean => {
    const node: TraceNode = {
      id: nodes.length,
      parent,
      depth,
      decision,
      propagated: [],
      status: 'branch',
      conflict: null,
      children: [],
    };
    nodes.push(node);
    if (parent !== null) nodes[parent].children.push(node.id);

    const trail: number[] = [];
    const undo = () => {
      for (const v of trail) values[v] = 0;
    };
    if (decision !== null) {
      setLit(decision, values);
      trail.push(Math.abs(decision));
    }
    const bad = unitPropagation
      ? propagate(clauses, values, trail, node.propagated)
      : falsifiedClause(clauses, values);
    propagations += node.propagated.length;
    if (bad >= 0) {
      node.status = 'conflict';
      node.conflict = bad;
      conflicts++;
      undo();
      return false;
    }
    if (allSatisfied(clauses, values)) {
      node.status = 'sat';
      solutionNode = node.id;
      solution = [false];
      for (let v = 1; v <= n; v++) solution.push(values[v] === 1);
      return true;
    }
    const v = lowestUnassigned(n, values);
    if (nodes.length >= maxNodes || v === 0) {
      node.status = 'cut';
      aborted = true;
      undo();
      return false;
    }
    for (const lit of [v, -v]) {
      if (visit(node.id, lit, depth + 1)) return true;
      if (aborted) break;
    }
    undo();
    return false;
  };

  const found = visit(null, null, 0);
  return {
    nodes,
    satisfiable: found ? true : aborted ? null : false,
    solution,
    solutionNode,
    aborted: !found && aborted,
    decisions: nodes.length - 1,
    propagations,
    conflicts,
  };
}

/** The literals true at a node: its own and all its ancestors’ decisions and propagations. */
export function literalsAt(trace: DpllTrace, nodeId: number): number[] {
  const lits: number[] = [];
  for (let id: number | null = nodeId; id !== null; id = trace.nodes[id].parent) {
    const node: TraceNode = trace.nodes[id];
    for (let i = node.propagated.length - 1; i >= 0; i--) lits.push(node.propagated[i].lit);
    if (node.decision !== null) lits.push(node.decision);
  }
  return lits.reverse();
}

/** The partial assignment at a node: 1 true, −1 false, 0 unassigned (index 0 unused). */
export function valuesAt(trace: DpllTrace, n: number, nodeId: number): Int8Array {
  const values = new Int8Array(n + 1);
  for (const lit of literalsAt(trace, nodeId)) setLit(lit, values);
  return values;
}

export type ClauseStatus = 'sat' | 'falsified' | 'unit' | 'open';

/** How a clause looks under a partial assignment. */
export function clauseStatus(clause: Clause, values: Int8Array): ClauseStatus {
  const s = clauseState(clause, values);
  if (s === 'sat') return 'sat';
  if (s.length === 0) return 'falsified';
  return s.length === 1 ? 'unit' : 'open';
}

/**
 * The work brute force does on a formula: the number of assignments it tries,
 * in binary counting order (x₁ most significant, as in `forEachAssignment`),
 * before it reaches the first solution — or 2ⁿ if there is none.
 *
 * Computed without trying them all: a search that branches on the lowest
 * unassigned variable, False first, meets solutions in exactly counting
 * order, and unit propagation does not change which one is first (a forced
 * literal holds in every solution below that node). The result is a float,
 * exact up to 2⁵³.
 */
export function bruteForceWork(formula: Formula, maxNodes = 1e6): { tried: number; nodes: number; aborted: boolean } {
  const { n, clauses } = formula;
  const values: Values = new Int8Array(n + 1);
  let nodes = 0;
  let aborted = false;

  const search = (): boolean => {
    const trail: number[] = [];
    const undo = () => {
      for (const v of trail) values[v] = 0;
    };
    if (propagate(clauses, values, trail, null) >= 0) {
      undo();
      return false;
    }
    if (allSatisfied(clauses, values)) return true;
    const v = lowestUnassigned(n, values);
    for (const lit of [-v, v]) {
      if (++nodes > maxNodes) {
        aborted = true;
        break;
      }
      values[v] = lit > 0 ? 1 : -1;
      if (search()) return true;
      values[v] = 0;
      if (aborted) break;
    }
    undo();
    return false;
  };

  if (!search()) return { tried: 2 ** n, nodes, aborted };
  // index of the first solution; unassigned variables complete it as False
  let index = 0;
  for (let v = 1; v <= n; v++) if (values[v] === 1) index += 2 ** (n - v);
  return { tried: index + 1, nodes, aborted };
}
