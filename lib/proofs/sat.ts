/**
 * A small SAT solver and the colouring problems it is run on in the Proofs and Computers lesson.
 *
 * The solver is DPLL (Davis–Putnam–Logemann–Loveland, 1962): choose a variable, try a value,
 * propagate forced values (unit propagation, with two watched literals per clause), and on a
 * conflict undo the most recent choice that has not yet been tried both ways. It is resumable, so
 * a demo can run it in chunks between frames, and it counts its work so it can stop at a cap.
 * Real solvers add clause learning, restarts and much better heuristics; this one is meant to be
 * read.
 *
 * Problems:
 *  - Boolean Pythagorean triples: colour 1 … n red and blue so that no a² + b² = c² has a, b, c
 *    all one colour. Heule, Kullmann and Marek (SAT 2016) proved this possible for n = 7824 and
 *    impossible for n = 7825.
 *  - Schur triples: colour 1 … n with k colours so that no x + y = z (x = y allowed) is
 *    monochromatic. The largest such n is the Schur number S(k): S(1) = 1, S(2) = 4, S(3) = 13,
 *    S(4) = 44 (Baumert 1965, by computer), S(5) = 160 (Heule 2017, by SAT solver).
 */

export interface Cnf {
  numVars: number;
  /** Clauses as lists of non-zero literals: v means variable v is true, −v that it is false. */
  clauses: number[][];
}

type SolverStatus = 'running' | 'sat' | 'unsat' | 'capped';

export interface SolverState {
  status: SolverStatus;
  numVars: number;
  clauses: Int32Array[];
  /** 1 true, −1 false, 0 unassigned; index by variable. */
  assign: Int8Array;
  trail: number[];
  /** Next trail position to propagate from. */
  qhead: number;
  /** Clause indices watching each literal; index lit2idx(lit). */
  watches: number[][];
  /** Choice points: where on the trail the choice was made, which literal, and whether its other value has been tried. */
  decisions: { at: number; lit: number; flipped: boolean }[];
  order: number[];
  stats: { decisions: number; propagations: number; conflicts: number; work: number };
  maxWork: number;
}

const lit2idx = (lit: number) => (lit > 0 ? 2 * lit : 2 * -lit + 1);
const value = (s: SolverState, lit: number) => {
  const v = s.assign[Math.abs(lit)];
  return lit > 0 ? v : -v;
};

function enqueue(s: SolverState, lit: number) {
  s.assign[Math.abs(lit)] = lit > 0 ? 1 : -1;
  s.trail.push(lit);
}

/**
 * The work cap the Proofs and Computers demo uses. Proving 1 … 45 has no 4-colouring (so
 * S(4) = 44) takes about 148 million units, so the cap leaves room for that proof.
 */
export const DEMO_MAX_WORK = 250_000_000;

/**
 * Set up a solver on a formula. `maxWork` caps the total clause visits before giving up. Choices
 * go to the variables in most clauses first, or in numerical order if `natural` is set.
 */
export function createSolver(cnf: Cnf, maxWork = 50_000_000, natural = false): SolverState {
  const s: SolverState = {
    status: 'running',
    numVars: cnf.numVars,
    clauses: [],
    assign: new Int8Array(cnf.numVars + 1),
    trail: [],
    qhead: 0,
    watches: Array.from({ length: 2 * cnf.numVars + 2 }, () => []),
    decisions: [],
    order: [],
    stats: { decisions: 0, propagations: 0, conflicts: 0, work: 0 },
    maxWork,
  };
  const occurrences = new Array(cnf.numVars + 1).fill(0);
  const units: number[] = [];
  for (const raw of cnf.clauses) {
    const clause = [...new Set(raw)];
    if (clause.some((l) => clause.includes(-l))) continue; // always true
    if (clause.length === 0) {
      s.status = 'unsat';
      return s;
    }
    for (const l of clause) occurrences[Math.abs(l)]++;
    if (clause.length === 1) {
      units.push(clause[0]);
      continue;
    }
    const idx = s.clauses.length;
    s.clauses.push(Int32Array.from(clause));
    s.watches[lit2idx(clause[0])].push(idx);
    s.watches[lit2idx(clause[1])].push(idx);
  }
  s.order = Array.from({ length: cnf.numVars }, (_, i) => i + 1)
    .filter((v) => occurrences[v] > 0)
    .sort((a, b) => (natural ? a - b : occurrences[b] - occurrences[a] || a - b));
  for (const u of units) {
    const val = value(s, u);
    if (val === -1) {
      s.status = 'unsat';
      return s;
    }
    if (val === 0) enqueue(s, u);
  }
  return s;
}

/** Unit propagation from qhead; returns false on a conflict. */
function propagate(s: SolverState): boolean {
  while (s.qhead < s.trail.length) {
    const falseLit = -s.trail[s.qhead++];
    const list = s.watches[lit2idx(falseLit)];
    let keep = 0;
    let conflict = false;
    for (let i = 0; i < list.length; i++) {
      const ci = list[i];
      if (conflict) {
        list[keep++] = ci;
        continue;
      }
      s.stats.work++;
      const c = s.clauses[ci];
      if (c[0] === falseLit) {
        c[0] = c[1];
        c[1] = falseLit;
      }
      if (value(s, c[0]) === 1) {
        list[keep++] = ci;
        continue;
      }
      let moved = false;
      for (let k = 2; k < c.length; k++) {
        if (value(s, c[k]) !== -1) {
          c[1] = c[k];
          c[k] = falseLit;
          s.watches[lit2idx(c[1])].push(ci);
          moved = true;
          break;
        }
      }
      if (moved) continue;
      list[keep++] = ci;
      const other = value(s, c[0]);
      if (other === -1) conflict = true;
      else if (other === 0) {
        enqueue(s, c[0]);
        s.stats.propagations++;
      }
    }
    list.length = keep;
    if (conflict) return false;
  }
  return true;
}

function undoTo(s: SolverState, at: number) {
  while (s.trail.length > at) s.assign[Math.abs(s.trail.pop()!)] = 0;
  s.qhead = Math.min(s.qhead, at);
}

/** Run the solver until it finishes, it hits its cap, or `budget` more units of work are done. */
export function runSolver(s: SolverState, budget: number): SolverState {
  if (s.status !== 'running') return s;
  const stop = s.stats.work + budget;
  while (s.stats.work < stop) {
    if (s.stats.work >= s.maxWork) {
      s.status = 'capped';
      return s;
    }
    if (!propagate(s)) {
      s.stats.conflicts++;
      // Undo to the latest choice not yet tried both ways, and try its other value.
      let d = s.decisions[s.decisions.length - 1];
      while (d && d.flipped) {
        s.decisions.pop();
        undoTo(s, d.at);
        d = s.decisions[s.decisions.length - 1];
      }
      if (!d) {
        s.status = 'unsat';
        return s;
      }
      undoTo(s, d.at);
      d.flipped = true;
      enqueue(s, -d.lit);
      continue;
    }
    const v = s.order.find((x) => s.assign[x] === 0);
    if (v === undefined) {
      s.status = 'sat';
      return s;
    }
    s.stats.decisions++;
    s.stats.work++;
    s.decisions.push({ at: s.trail.length, lit: v, flipped: false });
    enqueue(s, v);
  }
  return s;
}

/* ------------------------------------------------------------------------------------------ */
/* The colouring problems                                                                      */
/* ------------------------------------------------------------------------------------------ */

/** All a < b < c ≤ n with a² + b² = c². */
export function pythagoreanTriples(n: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let a = 1; a <= n; a++) {
    for (let b = a + 1; a * a + b * b <= n * n; b++) {
      const c = Math.round(Math.sqrt(a * a + b * b));
      if (c * c === a * a + b * b) out.push([a, b, c]);
    }
  }
  return out;
}

/** All x ≤ y with x + y = z ≤ n. */
export function schurTriples(n: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let x = 1; 2 * x <= n; x++) for (let y = x; x + y <= n; y++) out.push([x, y, x + y]);
  return out;
}

export interface ColouringProblem {
  kind: 'pythagorean' | 'schur';
  n: number;
  colours: number;
  triples: [number, number, number][];
  cnf: Cnf;
}

/**
 * Two colours, one variable per number (true = colour 0). Every triple gets "not all colour 0"
 * and "not all colour 1". Swapping the colours maps solutions to solutions, so the number in the
 * most triples is fixed to colour 0.
 */
export function pythagoreanProblem(n: number): ColouringProblem {
  const triples = pythagoreanTriples(n);
  const clauses: number[][] = [];
  const count = new Array(n + 1).fill(0);
  for (const [a, b, c] of triples) {
    clauses.push([a, b, c], [-a, -b, -c]);
    count[a]++;
    count[b]++;
    count[c]++;
  }
  let busiest = 0;
  for (let i = 1; i <= n; i++) if (count[i] > count[busiest]) busiest = i;
  if (busiest > 0) clauses.push([busiest]);
  return { kind: 'pythagorean', n, colours: 2, triples, cnf: { numVars: n, clauses } };
}

/** k colours: variable (i − 1)k + c + 1 says number i has colour c. */
export function schurProblem(n: number, k: number): ColouringProblem {
  const triples = schurTriples(n);
  const v = (i: number, c: number) => (i - 1) * k + c + 1;
  const clauses: number[][] = [];
  for (let i = 1; i <= n; i++) {
    clauses.push(Array.from({ length: k }, (_, c) => v(i, c)));
    // At most one colour each, so choosing a colour rules the others out at once.
    for (let c = 0; c < k; c++) for (let d = c + 1; d < k; d++) clauses.push([-v(i, c), -v(i, d)]);
  }
  for (const [x, y, z] of triples) {
    for (let c = 0; c < k; c++) clauses.push(x === y ? [-v(x, c), -v(z, c)] : [-v(x, c), -v(y, c), -v(z, c)]);
  }
  // The colours are interchangeable: put 1 in colour 0 and, since 1 + 1 = 2, 2 in colour 1.
  if (n >= 1) clauses.push([v(1, 0)]);
  if (n >= 2 && k >= 2) clauses.push([v(2, 1)]);
  return { kind: 'schur', n, colours: k, triples, cnf: { numVars: n * k, clauses } };
}

/** Read the colouring of 1 … n off a satisfying assignment (index 0 unused). */
export function colouringFrom(problem: ColouringProblem, s: SolverState): number[] {
  const out = [-1];
  for (let i = 1; i <= problem.n; i++) {
    if (problem.kind === 'pythagorean') out.push(s.assign[i] === -1 ? 1 : 0);
    else {
      let colour = 0;
      for (let c = 0; c < problem.colours; c++) {
        if (s.assign[(i - 1) * problem.colours + c + 1] === 1) {
          colour = c;
          break;
        }
      }
      out.push(colour);
    }
  }
  return out;
}

/** Check a colouring independently of the solver: the first monochromatic triple, or null. */
export function monochromaticTriple(triples: [number, number, number][], colouring: number[]): [number, number, number] | null {
  return triples.find(([a, b, c]) => colouring[a] === colouring[b] && colouring[b] === colouring[c]) ?? null;
}
