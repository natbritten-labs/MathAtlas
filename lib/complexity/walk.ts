import type { Assignment, Formula } from './cnf';

/**
 * Schöning’s random walk for k-SAT (1999), with a step-by-step API.
 *
 * Start from a uniformly random assignment. Repeat up to 3n times: pick an
 * unsatisfied clause and flip one of its variables chosen uniformly at
 * random. If every clause is satisfied, stop. After 3n flips without success,
 * restart from a fresh random assignment.
 *
 * Bookkeeping is incremental (a count of true literals per clause and the set
 * of unsatisfied clauses), so a flip costs time proportional to the number of
 * clauses containing the flipped variable.
 */

export interface WalkOptions {
  rng: () => number;
  /** A fixed solution to measure Hamming distance against (e.g. a planted one). */
  reference?: Assignment;
  /** Flips before a restart; Schöning uses 3n. */
  flipsPerTry?: number;
  /** Which unsatisfied clause to repair: a random one, or the lowest-numbered. */
  clauseChoice?: 'random' | 'first';
}

export type WalkEvent =
  | {
      kind: 'flip';
      clause: number;
      variable: number;
      /** Distance to the reference before and after, if there is one. */
      distanceBefore: number | null;
      distanceAfter: number | null;
      /** The flip satisfied the formula. */
      solved: boolean;
    }
  | { kind: 'restart'; distanceAfter: number | null; solved: boolean }
  | { kind: 'solved' };

export class SchoeningWalk {
  readonly formula: Formula;
  readonly flipsPerTry: number;
  readonly assignment: Assignment;
  /** Flips in the current try. */
  flipsThisTry = 0;
  /** Tries started so far (restarts + 1). */
  tries = 1;
  totalFlips = 0;
  solved = false;

  private readonly rng: () => number;
  private readonly reference: Assignment | null;
  private readonly clauseChoice: 'random' | 'first';
  private readonly trueCount: Int32Array;
  /** occ[v] lists clause indices with x_v (positive) or ¬x_v (negative, stored as ~index). */
  private readonly occ: number[][];
  private readonly unsat: number[] = [];
  private readonly unsatPos: Int32Array;
  private dist = 0;

  constructor(formula: Formula, options: WalkOptions) {
    this.formula = formula;
    this.rng = options.rng;
    this.reference = options.reference ?? null;
    this.flipsPerTry = options.flipsPerTry ?? 3 * formula.n;
    this.clauseChoice = options.clauseChoice ?? 'random';
    this.assignment = new Array(formula.n + 1).fill(false);
    this.trueCount = new Int32Array(formula.clauses.length);
    this.unsatPos = new Int32Array(formula.clauses.length).fill(-1);
    this.occ = Array.from({ length: formula.n + 1 }, () => []);
    formula.clauses.forEach((c, i) => {
      for (const lit of c) this.occ[Math.abs(lit)].push(lit > 0 ? i : ~i);
    });
    this.randomise();
  }

  /** Hamming distance to the reference solution, or null if none was given. */
  get distance(): number | null {
    return this.reference ? this.dist : null;
  }

  get unsatisfiedCount(): number {
    return this.unsat.length;
  }

  /** Indices of the currently unsatisfied clauses (a copy). */
  unsatisfiedClauses(): number[] {
    return this.unsat.slice();
  }

  private randomise() {
    const { formula, assignment } = this;
    for (let v = 1; v <= formula.n; v++) assignment[v] = this.rng() < 0.5;
    this.unsat.length = 0;
    this.unsatPos.fill(-1);
    formula.clauses.forEach((c, i) => {
      let t = 0;
      for (const lit of c) if ((lit > 0) === assignment[Math.abs(lit)]) t++;
      this.trueCount[i] = t;
      if (t === 0) this.addUnsat(i);
    });
    if (this.reference) {
      let d = 0;
      for (let v = 1; v <= formula.n; v++) if (assignment[v] !== this.reference[v]) d++;
      this.dist = d;
    }
    this.flipsThisTry = 0;
    if (this.unsat.length === 0) this.solved = true;
  }

  private addUnsat(i: number) {
    this.unsatPos[i] = this.unsat.length;
    this.unsat.push(i);
  }

  private removeUnsat(i: number) {
    const p = this.unsatPos[i];
    const last = this.unsat.pop()!;
    if (last !== i) {
      this.unsat[p] = last;
      this.unsatPos[last] = p;
    }
    this.unsatPos[i] = -1;
  }

  private flip(v: number) {
    const value = !this.assignment[v];
    this.assignment[v] = value;
    for (const code of this.occ[v]) {
      const positive = code >= 0;
      const i = positive ? code : ~code;
      // the literal became true iff its sign matches the new value
      if (positive === value) {
        if (this.trueCount[i]++ === 0) this.removeUnsat(i);
      } else if (--this.trueCount[i] === 0) this.addUnsat(i);
    }
    if (this.reference) this.dist += value === this.reference[v] ? -1 : 1;
  }

  private pickClause(): number {
    if (this.clauseChoice === 'first') return Math.min(...this.unsat);
    return this.unsat[Math.floor(this.rng() * this.unsat.length)];
  }

  /** Advance one move: a flip, a restart, or (if already done) nothing. */
  step(): WalkEvent {
    if (this.solved) return { kind: 'solved' };
    if (this.flipsThisTry >= this.flipsPerTry) {
      this.tries++;
      this.randomise();
      return { kind: 'restart', distanceAfter: this.distance, solved: this.solved };
    }
    const clause = this.pickClause();
    const lits = this.formula.clauses[clause];
    const variable = Math.abs(lits[Math.floor(this.rng() * lits.length)]);
    const distanceBefore = this.distance;
    this.flip(variable);
    this.flipsThisTry++;
    this.totalFlips++;
    if (this.unsat.length === 0) this.solved = true;
    return { kind: 'flip', clause, variable, distanceBefore, distanceAfter: this.distance, solved: this.solved };
  }

  /** Step until solved or `maxFlips` total flips have been made; returns whether solved. */
  run(maxFlips: number): boolean {
    while (!this.solved && this.totalFlips < maxFlips) this.step();
    return this.solved;
  }
}

/** Run Schöning’s algorithm to completion (or a flip budget). */
export function runSchoening(
  formula: Formula,
  rng: () => number,
  maxFlips = Infinity
): { solved: boolean; tries: number; flips: number; solution: Assignment | null } {
  const walk = new SchoeningWalk(formula, { rng });
  const solved = walk.run(maxFlips);
  return { solved, tries: walk.tries, flips: walk.totalFlips, solution: solved ? walk.assignment.slice() : null };
}
