/**
 * Formulas in conjunctive normal form, DIMACS style.
 *
 * Variables are 1..n. A literal is a nonzero integer: +v means x_v, −v means
 * ¬x_v. A clause is an array of literals (an OR); a formula is a list of
 * clauses (an AND). An assignment is a boolean array indexed 1..n; index 0 is
 * unused so that `assignment[v]` reads naturally.
 */

export type Literal = number;
export type Clause = Literal[];

export interface Formula {
  n: number;
  clauses: Clause[];
}

export type Assignment = boolean[];

/** A seeded PRNG (mulberry32), so random formulas are reproducible. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function literalValue(lit: Literal, assignment: Assignment): boolean {
  const v = assignment[Math.abs(lit)];
  return lit > 0 ? v : !v;
}

export function clauseSatisfied(clause: Clause, assignment: Assignment): boolean {
  return clause.some((lit) => literalValue(lit, assignment));
}

export function isSatisfied(formula: Formula, assignment: Assignment): boolean {
  return formula.clauses.every((c) => clauseSatisfied(c, assignment));
}

/** How many clauses the assignment satisfies. */
export function satisfiedCount(formula: Formula, assignment: Assignment): number {
  return formula.clauses.reduce((s, c) => s + (clauseSatisfied(c, assignment) ? 1 : 0), 0);
}

/**
 * The assignment numbered `index` in binary counting order: x_1 is the most
 * significant bit, so index 0 is all-false and 2ⁿ − 1 is all-true.
 */
export function assignmentFromIndex(n: number, index: number): Assignment {
  const a: Assignment = [false];
  for (let v = 1; v <= n; v++) a.push(Math.floor(index / 2 ** (n - v)) % 2 === 1);
  return a;
}

/** Visit all 2ⁿ assignments; stop early if the visitor returns true. Returns assignments visited. */
export function forEachAssignment(n: number, visit: (a: Assignment, index: number) => boolean | void): number {
  const a: Assignment = new Array(n + 1).fill(false);
  const total = 2 ** n;
  for (let i = 0; i < total; i++) {
    if (i > 0) {
      // increment the binary counter, x_n least significant
      let v = n;
      while (a[v]) a[v--] = false;
      a[v] = true;
    }
    if (visit(a, i)) return i + 1;
  }
  return total;
}

/** Brute-force model count. Fine up to n ≈ 22. */
export function countSolutions(formula: Formula): number {
  let count = 0;
  forEachAssignment(formula.n, (a) => {
    if (isSatisfied(formula, a)) count++;
  });
  return count;
}

/** Brute-force search in counting order; the first satisfying assignment, or null. */
export function bruteForceSolve(formula: Formula): { solution: Assignment | null; tried: number } {
  let solution: Assignment | null = null;
  const tried = forEachAssignment(formula.n, (a) => {
    if (isSatisfied(formula, a)) {
      solution = a.slice();
      return true;
    }
  });
  return { solution, tried };
}

/** A uniformly random k-clause on k distinct variables with random signs. */
function randomClause(n: number, k: number, rng: () => number): Clause {
  if (k > n) throw new Error(`cannot pick ${k} distinct variables from ${n}`);
  const vars = new Set<number>();
  while (vars.size < k) vars.add(1 + Math.floor(rng() * n));
  return [...vars].sort((a, b) => a - b).map((v) => (rng() < 0.5 ? -v : v));
}

/** The standard random k-SAT model: m independent random k-clauses on n variables. */
export function randomKCnf(n: number, m: number, k: number, rng: () => number): Formula {
  return { n, clauses: Array.from({ length: m }, () => randomClause(n, k, rng)) };
}

/**
 * A random k-CNF with a planted solution: clauses that the hidden assignment
 * falsifies are rejected and redrawn, so the formula is always satisfiable.
 */
export function plantedKCnf(
  n: number,
  m: number,
  k: number,
  rng: () => number
): { formula: Formula; planted: Assignment } {
  const planted: Assignment = [false, ...Array.from({ length: n }, () => rng() < 0.5)];
  const clauses: Clause[] = [];
  while (clauses.length < m) {
    const c = randomClause(n, k, rng);
    if (clauseSatisfied(c, planted)) clauses.push(c);
  }
  return { formula: { n, clauses }, planted };
}

const SUBSCRIPT = '₀₁₂₃₄₅₆₇₈₉';

export function subscript(i: number): string {
  return String(i)
    .split('')
    .map((d) => SUBSCRIPT[Number(d)])
    .join('');
}

/** x₃ or ¬x₃ (or with custom variable names). */
export function formatLiteral(lit: Literal, names?: string[]): string {
  const v = Math.abs(lit);
  const name = names?.[v] ?? `x${subscript(v)}`;
  return lit > 0 ? name : `¬${name}`;
}

export function formatClause(clause: Clause, names?: string[]): string {
  return `(${clause.map((l) => formatLiteral(l, names)).join(' ∨ ')})`;
}

export function formatFormula(formula: Formula, names?: string[]): string {
  return formula.clauses.map((c) => formatClause(c, names)).join(' ∧ ');
}
