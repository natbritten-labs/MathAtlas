/**
 * Systems of linear equations, Ax = b, for the "Solving Systems" lesson.
 *
 *  - Reading a typed equation such as "2x − y + 3z = 4" into exact coefficients.
 *  - Writing equations and solutions back out in ordinary algebra.
 *  - The verdict (one solution, none, infinitely many) with its geometric meaning.
 *  - Forward elimination followed by back-substitution in exact fractions, with free variables as
 *    parameters, so a demo can show every step as it would be written by hand.
 *  - Floating-point elimination in a chosen precision (every operation rounded to k significant
 *    digits), with and without partial pivoting.
 *  - The Hilbert matrix, its exact inverse and its condition number.
 *  - Small 3D helpers: a plane or a line clipped to a cube, for drawing the row picture.
 *
 * Exact work builds on `rref` and `solveExact` in ./elimination.
 */

import { F_ONE, F_ZERO, fAdd, fDiv, fFormat, fIsZero, fMul, fNeg, fSub, frac, fToNumber, type Fraction } from './fraction';
import { rref, solveExact, type EliminationStep, type FMatrix, type RowOp } from './elimination';
import { conditionNumber, symmetricEigen } from './decompositions';
import { cross, dot, norm, type Matrix, type Vec } from './dense';

/** Names of the unknowns, in order. */
const UNKNOWNS = ['x', 'y', 'z'] as const;

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';
/** 1-based subscript digits: sub(0) = "₁". */
export const sub = (i: number) => String(i + 1).replace(/\d/g, (d) => SUBSCRIPTS[Number(d)]);

// ---------------------------------------------------------------------------------------------
// Reading a typed equation

export type ParsedEquation = { ok: true; coefficients: Fraction[]; rhs: Fraction } | { ok: false; reason: string };

type Token = { kind: 'num'; value: Fraction; text: string } | { kind: 'var'; index: number; text: string } | { kind: 'sign'; negative: boolean } | { kind: 'times' } | { kind: 'equals' };

/** A decimal numeral ("12", "2.5", ".5", "3.") as an exact fraction. */
function decimal(text: string): Fraction {
  const [whole, part = ''] = text.split('.');
  let den = BigInt(1);
  for (let i = 0; i < part.length; i++) den *= BigInt(10);
  return frac(BigInt((whole || '0') + part), den);
}

function tokenise(text: string, unknowns: number): Token[] | string {
  const s = text.toLowerCase().replace(/[−–—]/g, '-');
  const tokens: Token[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    const num = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
    if (num) {
      tokens.push({ kind: 'num', value: decimal(num[1]), text: num[1] });
      i += num[1].length;
      continue;
    }
    if (ch === '+' || ch === '-') tokens.push({ kind: 'sign', negative: ch === '-' });
    else if (ch === '*' || ch === '·' || ch === '×') tokens.push({ kind: 'times' });
    else if (ch === '=') tokens.push({ kind: 'equals' });
    else if (/[a-z]/.test(ch)) {
      const index = UNKNOWNS.indexOf(ch as (typeof UNKNOWNS)[number]);
      if (index < 0 || index >= unknowns) {
        const allowed = unknowns === 2 ? 'x and y' : 'x, y and z';
        return `“${ch}” is not one of the unknowns: use ${allowed}.`;
      }
      tokens.push({ kind: 'var', index, text: ch });
    } else if (ch === '^' || ch === '²' || ch === '³') return 'Powers are not allowed: a linear equation has no x², xy or similar terms.';
    else if (ch === '/') return 'Use decimals rather than fractions here (0.5, not 1/2).';
    else if (ch === '(' || ch === ')') return 'Brackets are not supported: write the equation out, as in 2x − y = 3.';
    else return `Unexpected character “${ch}”.`;
    i++;
  }
  return tokens;
}

/** One side of an equation: coefficients of the unknowns and the constant. */
function parseSide(tokens: Token[], unknowns: number): { coefficients: Fraction[]; constant: Fraction } | string {
  if (tokens.length === 0) return 'One side of the equation is empty.';
  const coefficients: Fraction[] = new Array(unknowns).fill(F_ZERO);
  let constant: Fraction = F_ZERO;
  let i = 0;
  let first = true;
  while (i < tokens.length) {
    let negative = false;
    const t = tokens[i];
    if (t.kind === 'sign') {
      negative = t.negative;
      i++;
      if (tokens[i]?.kind === 'sign') return 'Two signs in a row.';
    } else if (!first) {
      return 'Terms must be joined by + or −.';
    }
    let coefficient: Fraction | null = null;
    if (tokens[i]?.kind === 'num') {
      coefficient = (tokens[i] as { value: Fraction }).value;
      i++;
      if (tokens[i]?.kind === 'num') return 'Two numbers in a row: join them with + or −.';
      if (tokens[i]?.kind === 'times') {
        i++;
        if (tokens[i]?.kind !== 'var') return 'A multiplication sign needs an unknown after it.';
      }
    }
    const v = tokens[i];
    if (v?.kind === 'var') {
      i++;
      const next = tokens[i];
      if (next?.kind === 'var') return `“${v.text}${next.text}” multiplies two unknowns, which is not linear.`;
      if (next?.kind === 'num') return `Write the number before the unknown, as in ${next.text}${v.text}.`;
      if (next?.kind === 'times') return 'Write the number before the unknown, as in 2x.';
      let c = coefficient ?? F_ONE;
      if (negative) c = fNeg(c);
      coefficients[v.index] = fAdd(coefficients[v.index], c);
    } else if (coefficient) {
      constant = fAdd(constant, negative ? fNeg(coefficient) : coefficient);
    } else {
      return t.kind === 'sign' ? 'A sign with nothing after it.' : 'Something is missing between the terms.';
    }
    first = false;
  }
  return { coefficients, constant };
}

/**
 * Read an equation in `unknowns` unknowns (x, y and maybe z). Accepts − or -, spaces anywhere,
 * missing coefficients (x means 1x), decimals, unknowns and numbers on both sides, and repeated
 * terms, which are collected. Returns null-free results: either the coefficients and right side,
 * or a reason the text could not be read.
 */
export function parseEquation(text: string, unknowns: 2 | 3): ParsedEquation {
  const tokens = tokenise(text, unknowns);
  if (typeof tokens === 'string') return { ok: false, reason: tokens };
  if (tokens.length === 0) return { ok: false, reason: 'Type an equation, such as 2x − y = 3.' };
  const eq = tokens.filter((t) => t.kind === 'equals').length;
  if (eq === 0) return { ok: false, reason: 'There is no “=” sign.' };
  if (eq > 1) return { ok: false, reason: 'There is more than one “=” sign.' };
  const at = tokens.findIndex((t) => t.kind === 'equals');
  const left = parseSide(tokens.slice(0, at), unknowns);
  if (typeof left === 'string') return { ok: false, reason: left };
  const right = parseSide(tokens.slice(at + 1), unknowns);
  if (typeof right === 'string') return { ok: false, reason: right };
  return {
    ok: true,
    coefficients: left.coefficients.map((c, j) => fSub(c, right.coefficients[j])),
    rhs: fSub(right.constant, left.constant),
  };
}

// ---------------------------------------------------------------------------------------------
// Writing equations and solutions

/** A coefficient's magnitude as it is written before an unknown: "" for 1, "3", "(3/2)". */
function coefficientText(mag: Fraction): string {
  if (mag.n === mag.d) return '';
  return mag.d === BigInt(1) ? mag.n.toString() : `(${fFormat(mag)})`;
}

/** Terms c₁·v₁ + c₂·v₂ + … + constant, written out: "2 − (1/2)t + s", "0" when everything is zero. */
function formatTerms(terms: { coefficient: Fraction; name: string }[], constant: Fraction | null): string {
  let out = '';
  const push = (c: Fraction, body: (mag: Fraction) => string) => {
    if (fIsZero(c)) return;
    const neg = c.n < BigInt(0);
    const mag = neg ? fNeg(c) : c;
    out += out === '' ? (neg ? '−' : '') : neg ? ' − ' : ' + ';
    out += body(mag);
  };
  if (constant) push(constant, fFormat);
  for (const t of terms) push(t.coefficient, (mag) => `${coefficientText(mag)}${t.name}`);
  return out === '' ? '0' : out;
}

/** An equation in ordinary algebra: "2x − y + 3z = 4", or "0 = 5" when every coefficient is 0. */
export function formatEquation(coefficients: readonly Fraction[], rhs: Fraction): string {
  const left = formatTerms(
    coefficients.map((c, j) => ({ coefficient: c, name: UNKNOWNS[j] })),
    null,
  );
  return `${left} = ${fFormat(rhs)}`;
}

/** An affine expression: constant + Σ params[k]·names[k]. */
export interface Affine {
  constant: Fraction;
  params: Fraction[];
}

export function formatAffine(a: Affine, names: readonly string[]): string {
  return formatTerms(
    a.params.map((c, k) => ({ coefficient: c, name: names[k] })),
    a.constant,
  );
}

// ---------------------------------------------------------------------------------------------
// The verdict and what it looks like

type SystemKind = 'unique' | 'none' | 'infinite';

export interface SystemVerdict {
  kind: SystemKind;
  rank: number;
  augmentedRank: number;
  /** Number of free unknowns (0 unless infinitely many solutions). */
  freeCount: number;
  /** "One solution", "No solution", "Infinitely many solutions". */
  headline: string;
  /** What the equations look like as lines or planes. */
  geometry: string;
}

const isZeroRow = (r: readonly Fraction[]) => r.every(fIsZero);
const rankOf = (rows: FMatrix) => (rows.length === 0 ? 0 : rref(rows).rank);

/**
 * One solution, none or infinitely many, with the geometric meaning for 2 equations in 2 unknowns
 * (lines in the plane) or 3 in 3 (planes in space). Other shapes get a general description.
 */
export function systemVerdict(a: FMatrix, b: readonly Fraction[]): SystemVerdict {
  const m = a.length;
  const n = m === 0 ? 0 : a[0].length;
  const aug = a.map((r, i) => [...r, b[i]]);
  const r = rankOf(a);
  const ra = rankOf(aug);
  const kind: SystemKind = ra > r ? 'none' : r === n ? 'unique' : 'infinite';
  const freeCount = kind === 'infinite' ? n - r : 0;
  const headline = kind === 'unique' ? 'One solution' : kind === 'none' ? 'No solution' : 'Infinitely many solutions';

  const zeroRows = a.map((row, i) => (isZeroRow(row) ? i : -1)).filter((i) => i >= 0);
  const contradiction = zeroRows.find((i) => !fIsZero(b[i]));
  const real = a.map((_, i) => i).filter((i) => !zeroRows.includes(i));
  const what = n === 2 ? 'line' : 'plane';
  const space = n === 2 ? 'the plane' : 'space';
  let geometry: string;

  if (contradiction !== undefined) {
    geometry = `Equation ${contradiction + 1} says 0 = ${fFormat(b[contradiction])}, which no point satisfies.`;
  } else if (n !== 2 && n !== 3) {
    geometry =
      kind === 'unique'
        ? 'Exactly one choice of the unknowns satisfies every equation.'
        : kind === 'none'
          ? 'The equations contradict each other.'
          : `The solutions have ${freeCount} free parameter${freeCount === 1 ? '' : 's'}.`;
  } else if (kind === 'unique') {
    geometry = n === 2 ? 'The two lines cross at a single point.' : 'The three planes meet at a single point.';
  } else if (r === 0) {
    geometry = `Every equation says 0 = 0, so every point of ${space} is a solution.`;
  } else if (kind === 'infinite') {
    const distinct = distinctRows(real.map((i) => aug[i]));
    const trivial = zeroRows.length > 0 ? `Equation ${zeroRows[0] + 1} says 0 = 0, which every point satisfies. ` : '';
    if (r === n - 1 && n === 2) {
      geometry = distinct === 1 && real.length > 1 ? 'Both equations describe the same line: every point on it is a solution.' : `${trivial}The solutions are the whole line of the other equation.`;
    } else if (r === 1) {
      geometry = `${trivial}All the equations describe the same plane: every point on it is a solution.`;
    } else if (distinct === 3) {
      geometry = 'All three planes pass through one common line, like pages of a book meeting at the spine.';
    } else if (distinct === 2 && real.length === 3) {
      geometry = 'Two of the equations describe the same plane, which crosses the third plane in a line.';
    } else {
      geometry = `${trivial}The other two planes cross in a line, and every point on it is a solution.`;
    }
  } else {
    // No solution, and no 0 = c row in the original equations.
    if (r === 1) {
      geometry = n === 2 ? 'The lines are parallel: they never meet.' : 'The planes are parallel and not all the same: no point lies on all of them.';
    } else {
      // n = 3, rank 2: either two planes are parallel, or every pair meets in a line and the lines are parallel.
      let pair: [number, number] | null = null;
      for (let i = 0; i < m && !pair; i++)
        for (let j = i + 1; j < m && !pair; j++) {
          if (rankOf([a[i], a[j]]) === 1 && rankOf([aug[i], aug[j]]) === 2) pair = [i, j];
        }
      geometry = pair
        ? `Equations ${pair[0] + 1} and ${pair[1] + 1} are parallel ${what}s that never meet.`
        : 'Each pair of planes meets in a line, but the three lines are parallel, like the sides of a triangular tube: no point lies on all three planes.';
    }
  }
  return { kind, rank: r, augmentedRank: ra, freeCount, headline, geometry };
}

/** How many different lines or planes the rows (with right sides) describe. */
function distinctRows(rows: Fraction[][]): number {
  const reps: Fraction[][] = [];
  for (const row of rows) if (!reps.some((p) => rankOf([p, row]) === 1)) reps.push(row);
  return reps.length;
}

// ---------------------------------------------------------------------------------------------
// Elimination by hand: forward elimination, then back-substitution

export interface BackStep {
  /** The unknown this step settles. */
  variable: number;
  /** The echelon row used, or −1 for a free unknown. */
  row: number;
  /** Its value in terms of the parameters. */
  value: Affine;
}

export interface EliminationPlan {
  /** The augmented matrix [A | b]. */
  start: FMatrix;
  /** Forward elimination to echelon form (swaps and row additions, no scaling). */
  forward: EliminationStep[];
  echelon: FMatrix;
  pivots: number[];
  verdict: SystemVerdict;
  /** The row of the echelon form that reads 0 = c with c ≠ 0, if there is one. */
  contradictionRow: number | null;
  /** Free unknowns first (each becomes a parameter), then pivot rows from the bottom up. */
  back: BackStep[];
  free: number[];
  /** Parameter names for the free unknowns, in order: t; or s, t; or r, s, t. */
  parameters: string[];
  /** The solution as affine expressions in the parameters (empty when there is none). */
  solution: Affine[];
}

const PARAMETER_NAMES = [['t'], ['s', 't'], ['r', 's', 't']];

export function planElimination(a: FMatrix, b: readonly Fraction[]): EliminationPlan {
  const n = a.length === 0 ? 0 : a[0].length;
  const start = a.map((r, i) => [...r, b[i]]);
  const { rref: echelon, pivots, steps } = rref(start, { columnLimit: n, reduced: false });
  const verdict = systemVerdict(a, b);
  let contradictionRow: number | null = null;
  for (let i = pivots.length; i < echelon.length; i++) {
    if (!fIsZero(echelon[i][n])) {
      contradictionRow = i;
      break;
    }
  }
  const free = Array.from({ length: n }, (_, j) => j).filter((j) => !pivots.includes(j));
  const parameters = PARAMETER_NAMES[free.length - 1] ?? [];
  const back: BackStep[] = [];
  const solution: Affine[] = [];
  if (contradictionRow === null) {
    const values: (Affine | null)[] = new Array(n).fill(null);
    free.forEach((j, k) => {
      const params = free.map((_, q) => (q === k ? F_ONE : F_ZERO));
      values[j] = { constant: F_ZERO, params };
      back.push({ variable: j, row: -1, value: values[j] as Affine });
    });
    for (let i = pivots.length - 1; i >= 0; i--) {
      const c = pivots[i];
      const row = echelon[i];
      let constant = row[n];
      let params = free.map(() => F_ZERO);
      for (let j = c + 1; j < n; j++) {
        if (fIsZero(row[j])) continue;
        const v = values[j] as Affine;
        constant = fSub(constant, fMul(row[j], v.constant));
        params = params.map((p, q) => fSub(p, fMul(row[j], v.params[q])));
      }
      const piv = row[c];
      const value: Affine = {
        constant: fDiv(constant, piv) as Fraction,
        params: params.map((p) => fDiv(p, piv) as Fraction),
      };
      values[c] = value;
      back.push({ variable: c, row: i, value });
    }
    for (const v of values) solution.push(v as Affine);
  }
  return { start, forward: steps, echelon, pivots, verdict, contradictionRow, back, free, parameters, solution };
}

/** One back-substitution step in words: "z is free: call it t", or "−7y = −14, so y = 2". */
export function describeBackStep(plan: EliminationPlan, step: BackStep): string {
  const name = UNKNOWNS[step.variable];
  if (step.row < 0) return `${name} has no pivot, so it is free: call it ${plan.parameters[plan.free.indexOf(step.variable)]}`;
  const n = plan.start[0].length - 1;
  const row = plan.echelon[step.row];
  return `R${sub(step.row)}: ${formatEquation(row.slice(0, n), row[n])}, so ${name} = ${formatAffine(step.value, plan.parameters)}`;
}

/** The solution written out: "(x, y) = (1, 2)" or "(x, y, z) = (1, 2, 0) + t(−1, 1, 1)", or null. */
export function solutionText(plan: EliminationPlan): string | null {
  if (plan.solution.length === 0) return null;
  const n = plan.solution.length;
  const names = `(${UNKNOWNS.slice(0, n).join(', ')})`;
  const point = `(${plan.solution.map((v) => fFormat(v.constant)).join(', ')})`;
  const dirs = plan.parameters.map((p, k) => `${p}(${plan.solution.map((v) => fFormat(v.params[k])).join(', ')})`);
  return `${names} = ${[point, ...dirs].join(' + ')}`;
}

/**
 * The matrix part-way through a row operation, t ∈ [0, 1], in floating point: for "add f × row s to
 * row r" the target row is row r + t·f·row s, so its line (or plane) turns about the solution
 * without ever leaving it. A swap happens at t = ½; scaling a row does not move its line at all.
 */
export function interpolateRowOp(before: FMatrix, op: RowOp, t: number): Matrix {
  const out = before.map((r) => r.map(fToNumber));
  if (op.kind === 'swap') {
    if (t >= 0.5) [out[op.i], out[op.j]] = [out[op.j], out[op.i]];
  } else if (op.kind === 'scale') {
    const f = fToNumber(op.factor);
    out[op.i] = out[op.i].map((x) => x * (1 + t * (f - 1)));
  } else {
    const f = fToNumber(op.factor);
    out[op.target] = out[op.target].map((x, k) => x + t * f * fToNumber(before[op.source][k]));
  }
  return out;
}

/** The exact solution of a square system, or null unless it is unique. */
export function uniqueSolution(a: FMatrix, b: readonly Fraction[]): Fraction[] | null {
  const s = solveExact(a, [...b]);
  return s.kind === 'unique' ? s.solution : null;
}

// ---------------------------------------------------------------------------------------------
// Floating-point elimination in a chosen precision

/** x rounded to `digits` significant figures (no rounding when digits is undefined); never −0. */
export function roundSig(x: number, digits?: number): number {
  if (digits === undefined || !Number.isFinite(x) || x === 0) return x === 0 ? 0 : x;
  const r = Number(x.toPrecision(Math.max(1, Math.min(17, Math.round(digits)))));
  return r === 0 ? 0 : r;
}

const SUPERSCRIPTS: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };

/**
 * A number to `digits` significant figures for display, trailing zeros dropped, minus as −, and
 * powers of ten as "1.5 × 10⁻⁴" outside [10⁻⁴, 10⁶). Non-finite values show as "—".
 */
export function formatSig(x: number, digits = 4): string {
  if (!Number.isFinite(x)) return '—';
  const r = roundSig(x, digits);
  if (r === 0) return '0';
  const neg = r < 0;
  const a = Math.abs(r);
  let body: string;
  if (a >= 1e-4 && a < 1e6) {
    body = a.toPrecision(Math.min(digits, 17));
    if (body.includes('e')) body = String(Number(body));
    else if (body.includes('.')) body = body.replace(/0+$/, '').replace(/\.$/, '');
  } else {
    const [mant, exp] = a.toExponential(Math.max(0, Math.min(digits, 17) - 1)).split('e');
    const m = mant.includes('.') ? mant.replace(/0+$/, '').replace(/\.$/, '') : mant;
    const e = String(Number(exp)).replace(/[-0-9]/g, (c) => SUPERSCRIPTS[c]);
    body = m === '1' ? `10${e}` : `${m} × 10${e}`;
  }
  return neg ? `−${body}` : body;
}

/** One arithmetic operation of floating-point elimination, before and after rounding. */
export type FloatOp =
  | { kind: 'multiplier'; row: number; pivotRow: number; numerator: number; denominator: number; exact: number; rounded: number }
  | { kind: 'update'; row: number; col: number; old: number; multiplier: number; pivotEntry: number; product: number; exact: number; rounded: number }
  | { kind: 'back'; variable: number; rhs: number; known: number; divisor: number; exact: number; rounded: number };

interface FloatStep {
  kind: 'swap' | 'eliminate';
  /** "R₁ ↔ R₂" or "R₂ → R₂ − ℓ·R₁". */
  description: string;
  pivot: [number, number];
  /** The augmented matrix after this step. */
  matrix: Matrix;
  ops: FloatOp[];
}

export interface FloatElimination {
  steps: FloatStep[];
  /** The augmented matrix in upper triangular form (as far as elimination got). */
  upper: Matrix;
  back: FloatOp[];
  x: Vec | null;
  /** Why there is no answer, when there is none. */
  failure: string | null;
}

/**
 * Gaussian elimination and back-substitution on the augmented matrix [A | b] of a square system,
 * with every multiplication, subtraction and division rounded to `digits` significant figures (or
 * plain double precision when `digits` is undefined). With `pivoting`, each column's largest entry
 * (in size) is swapped up to be the pivot; without it, the pivot is whatever is on the diagonal.
 * Set `record` false to skip the operation log (for speed).
 */
export function floatEliminate(aug: Matrix, options: { digits?: number; pivoting: boolean; record?: boolean }): FloatElimination {
  const { digits, pivoting, record = true } = options;
  const R = (x: number) => roundSig(x, digits);
  const n = aug.length;
  const U = aug.map((r) => r.map(R));
  const steps: FloatStep[] = [];
  const fail = (failure: string): FloatElimination => ({ steps, upper: U.map((r) => r.slice()), back: [], x: null, failure });
  for (let k = 0; k < n; k++) {
    let p = k;
    if (pivoting) for (let i = k + 1; i < n; i++) if (Math.abs(U[i][k]) > Math.abs(U[p][k])) p = i;
    if (p !== k) {
      [U[p], U[k]] = [U[k], U[p]];
      if (record) steps.push({ kind: 'swap', description: `R${sub(k)} ↔ R${sub(p)}`, pivot: [k, k], matrix: U.map((r) => r.slice()), ops: [] });
    }
    if (U[k][k] === 0) {
      if (!pivoting && U.slice(k + 1).some((r) => r[k] !== 0)) {
        return fail(`The pivot in row ${k + 1} is 0, and without row swaps elimination cannot divide by it.`);
      }
      return fail(`Column ${k + 1} has no nonzero pivot: the matrix is singular${digits !== undefined ? ' at this precision' : ''}.`);
    }
    for (let i = k + 1; i < n; i++) {
      if (U[i][k] === 0) continue;
      const ops: FloatOp[] = [];
      const ell = R(U[i][k] / U[k][k]);
      if (record) ops.push({ kind: 'multiplier', row: i, pivotRow: k, numerator: U[i][k], denominator: U[k][k], exact: U[i][k] / U[k][k], rounded: ell });
      for (let j = k; j <= n; j++) {
        if (j === k) {
          U[i][j] = 0;
          continue;
        }
        const product = R(ell * U[k][j]);
        const exact = U[i][j] - product;
        const rounded = R(exact);
        if (record) ops.push({ kind: 'update', row: i, col: j, old: U[i][j], multiplier: ell, pivotEntry: U[k][j], product, exact, rounded });
        U[i][j] = rounded;
      }
      if (!U[i].every(Number.isFinite)) return fail('A number grew too large to represent.');
      if (record) {
        steps.push({
          kind: 'eliminate',
          description: `R${sub(i)} → R${sub(i)} − ${formatSig(ell, digits ?? 16)}·R${sub(k)}`,
          pivot: [k, k],
          matrix: U.map((r) => r.slice()),
          ops,
        });
      }
    }
  }
  const x: number[] = new Array(n).fill(0);
  const back: FloatOp[] = [];
  for (let i = n - 1; i >= 0; i--) {
    let known = 0;
    for (let j = i + 1; j < n; j++) known = R(known + R(U[i][j] * x[j]));
    const numerator = R(U[i][n] - known);
    const exact = numerator / U[i][i];
    x[i] = R(exact);
    if (record) back.push({ kind: 'back', variable: i, rhs: U[i][n], known, divisor: U[i][i], exact, rounded: x[i] });
  }
  if (!x.every(Number.isFinite)) return fail('A number grew too large to represent.');
  return { steps, upper: U, back, x, failure: null };
}

/** The largest error in any entry, relative to the largest entry of the true answer. */
export function relativeError(x: readonly number[], truth: readonly number[]): number {
  const scale = Math.max(...truth.map(Math.abs), 1e-300);
  return Math.max(...x.map((v, i) => Math.abs(v - truth[i]))) / scale;
}

/** The 2 × 2 example [[ε, 1], [1, 1]] x = [1, 2] as an augmented matrix (floats) and exactly. */
export function tinyPivotSystem(exponent: number): { aug: Matrix; exact: Fraction[]; epsilon: Fraction } {
  let den = BigInt(1);
  for (let i = 0; i < exponent; i++) den *= BigInt(10);
  const epsilon = frac(BigInt(1), den);
  const e = fToNumber(epsilon);
  const a: FMatrix = [
    [epsilon, F_ONE],
    [F_ONE, F_ONE],
  ];
  const exact = uniqueSolution(a, [F_ONE, frac(2)]) as Fraction[];
  return {
    aug: [
      [e, 1, 1],
      [1, 1, 2],
    ],
    exact,
    epsilon,
  };
}

// ---------------------------------------------------------------------------------------------
// The Hilbert matrix

/** H with entries 1/(i + j − 1) (1-based), in floating point. */
export function hilbert(n: number): Matrix {
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => 1 / (i + j + 1)));
}

/** H exactly. */
export function hilbertExact(n: number): FMatrix {
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => frac(1, i + j + 1)));
}

function binom(n: number, k: number): bigint {
  if (k < 0 || k > n) return BigInt(0);
  let r = BigInt(1);
  for (let i = 1; i <= k; i++) r = (r * BigInt(n - k + i)) / BigInt(i);
  return r;
}

/**
 * The exact inverse of the n × n Hilbert matrix, which has integer entries:
 * (H⁻¹)ᵢⱼ = (−1)^(i+j) (i + j − 1) C(n + i − 1, n − j) C(n + j − 1, n − i) C(i + j − 2, i − 1)², 1-based.
 */
export function hilbertInverse(n: number): bigint[][] {
  return Array.from({ length: n }, (_, a) =>
    Array.from({ length: n }, (_, b) => {
      const i = a + 1;
      const j = b + 1;
      const c = binom(i + j - 2, i - 1);
      const v = BigInt(i + j - 1) * binom(n + i - 1, n - j) * binom(n + j - 1, n - i) * c * c;
      return (i + j) % 2 === 0 ? v : -v;
    }),
  );
}

/**
 * The 2-norm condition number of the Hilbert matrix, λ_max(H) · λ_max(H⁻¹), using the exact inverse.
 * For large n this is more accurate than σ_max/σ_min from an SVD of H, whose smallest singular value
 * is below the rounding level of H's own entries; for small n the two agree.
 */
export function hilbertCondition(n: number): number {
  const big = symmetricEigen(hilbert(n)).values[0];
  const inv = hilbertInverse(n).map((r) => r.map((x) => Number(x)));
  return big * symmetricEigen(inv).values[0];
}

export interface HilbertRun {
  n: number;
  condition: number;
  /** The computed solution of Hx = b, where b = H·(1, …, 1) in double precision. */
  x: Vec | null;
  /** max |xᵢ − 1|. */
  error: number;
}

/** Solve Hx = b with b chosen so the true x is all ones, in double precision with partial pivoting. */
export function hilbertRun(n: number): HilbertRun {
  const H = hilbert(n);
  const b = H.map((r) => r.reduce((s, v) => s + v, 0));
  const { x } = floatEliminate(
    H.map((r, i) => [...r, b[i]]),
    { pivoting: true, record: false },
  );
  const error = x ? Math.max(...x.map((v) => Math.abs(v - 1))) : Infinity;
  return { n, condition: hilbertCondition(n), x, error };
}

/** The condition number of a small system's matrix (Infinity when singular), via the SVD. */
export function systemCondition(a: Matrix): number {
  if (a.length === 0 || a.every((r) => r.every((x) => x === 0))) return Infinity;
  return conditionNumber(a);
}

// ---------------------------------------------------------------------------------------------
// 3D drawing helpers

/**
 * The polygon where the plane normal · p = c cuts the cube [−r, r]³, vertices in order around it,
 * or [] if it misses the cube or the normal is zero.
 */
export function planeInBox(normal: Vec, c: number, r: number): Vec[] {
  const len = norm(normal);
  if (len < 1e-12) return [];
  const pts: Vec[] = [];
  const corners = [-r, r];
  // The 12 edges: two coordinates fixed at ±r, the third varies.
  for (let axis = 0; axis < 3; axis++) {
    const [p, q] = [0, 1, 2].filter((k) => k !== axis);
    for (const u of corners)
      for (const v of corners) {
        if (Math.abs(normal[axis]) < 1e-12) continue;
        const t = (c - normal[p] * u - normal[q] * v) / normal[axis];
        if (t < -r - 1e-9 || t > r + 1e-9) continue;
        const pt = [0, 0, 0];
        pt[axis] = Math.max(-r, Math.min(r, t));
        pt[p] = u;
        pt[q] = v;
        if (!pts.some((o) => Math.hypot(o[0] - pt[0], o[1] - pt[1], o[2] - pt[2]) < 1e-9)) pts.push(pt);
      }
  }
  if (pts.length < 3) return [];
  const centre = [0, 1, 2].map((k) => pts.reduce((s, p) => s + p[k], 0) / pts.length);
  const nrm = normal.map((x) => x / len);
  const helper = Math.abs(nrm[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  const u = cross(nrm, helper);
  const ul = norm(u);
  const e1 = u.map((x) => x / ul);
  const e2 = cross(nrm, e1);
  const angle = (p: Vec) => {
    const d = [p[0] - centre[0], p[1] - centre[1], p[2] - centre[2]];
    return Math.atan2(dot(d, e2), dot(d, e1));
  };
  return pts.sort((a, b) => angle(a) - angle(b));
}

/** The segment of the line point + t·dir inside the cube [−r, r]³, or null if it misses (or dir = 0). */
export function lineInBox(point: Vec, dir: Vec, r: number): [Vec, Vec] | null {
  if (norm(dir) < 1e-12) return null;
  let lo = -Infinity;
  let hi = Infinity;
  for (let k = 0; k < 3; k++) {
    if (Math.abs(dir[k]) < 1e-12) {
      if (point[k] < -r || point[k] > r) return null;
      continue;
    }
    const t1 = (-r - point[k]) / dir[k];
    const t2 = (r - point[k]) / dir[k];
    lo = Math.max(lo, Math.min(t1, t2));
    hi = Math.min(hi, Math.max(t1, t2));
  }
  if (lo > hi) return null;
  const at = (t: number) => point.map((p, k) => p + t * dir[k]);
  return [at(lo), at(hi)];
}
