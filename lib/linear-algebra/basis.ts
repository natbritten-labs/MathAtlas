/**
 * Change of basis: coordinates relative to a basis, the matrix of a map in another basis (P⁻¹AP),
 * diagonalisation of small matrices, powers by diagonalisation, and the Fibonacci numbers, exactly
 * (BigInt matrix powers) and by Binet’s formula in floating point.
 *
 * A basis of ℝⁿ is held as the matrix P whose columns are the basis vectors, so P·c = x turns
 * coordinates c in that basis into standard coordinates x, and P⁻¹ goes the other way.
 */
import { eigenvalues, eigenvectorsFor, type Complex } from './decompositions';
import { column, det, fmt, fromColumns, identity, inverse, matMul, norm, trace, type Matrix, type Vec } from './dense';

/** Relative tolerance for "these columns are (nearly) dependent". */
const BASIS_TOL = 1e-9;

/**
 * Whether the columns of P form a basis: P is square and its determinant is not negligible next to
 * the product of the column lengths (the volume of the box on the columns compared with the
 * volume it would have if they were perpendicular), so the test does not depend on scale.
 */
export function isBasis(p: Matrix, tol = BASIS_TOL): boolean {
  const n = p.length;
  if (n === 0 || p.some((r) => r.length !== n)) return false;
  let lengths = 1;
  for (let j = 0; j < n; j++) {
    const l = norm(column(p, j));
    if (!(l > 0) || !Number.isFinite(l)) return false;
    lengths *= l;
  }
  const d = det(p);
  return Number.isFinite(d) && Math.abs(d) > tol * lengths;
}

/** P⁻¹, or null when the columns of P are not a basis. */
export function basisInverse(p: Matrix): Matrix | null {
  if (!isBasis(p)) return null;
  return inverse(p, 0);
}

/** The coordinates c of x in the basis given by the columns of P (so P·c = x), or null when P is not a basis. */
export function coordinatesIn(p: Matrix, x: Vec): Vec | null {
  const inv = basisInverse(p);
  if (!inv || x.length !== p.length) return null;
  return inv.map((row) => row.reduce((s, v, j) => s + v * x[j], 0));
}

/** Standard coordinates P·c of the vector whose coordinates in the basis P are c. */
export function fromCoordinates(p: Matrix, c: Vec): Vec {
  return p.map((row) => row.reduce((s, v, j) => s + v * c[j], 0));
}

/** The matrix of the map A in the basis P, that is P⁻¹AP, or null when P is not a basis. */
export function inBasis(a: Matrix, p: Matrix): Matrix | null {
  const inv = basisInverse(p);
  if (!inv) return null;
  const ap = matMul(a, p);
  return ap ? matMul(inv, ap) : null;
}

export type Diagonalisation =
  | {
      ok: true;
      /** Eigenvalues on the diagonal of D, in decreasing order. */
      values: number[];
      /** Unit eigenvectors as columns, each one’s largest entry positive. */
      P: Matrix;
      D: Matrix;
      Pinv: Matrix;
    }
  | {
      ok: false;
      reason: 'complex' | 'defective';
      eigenvalues: Complex[];
      /** For a defective matrix: how many independent eigen-directions there are. */
      directions: number;
    };

/** Scale a vector to length 1 and make its largest entry (in size) positive. */
function tidy(v: Vec): Vec {
  const l = norm(v);
  let big = 0;
  v.forEach((x, i) => {
    if (Math.abs(x) > Math.abs(v[big]) + 1e-12) big = i;
  });
  const s = (v[big] < 0 ? -1 : 1) / l;
  return v.map((x) => x * s);
}

const sortEigen = (vals: Complex[]): Complex[] => {
  const real = vals.filter((v) => v.im === 0).sort((x, y) => y.re - x.re);
  const complex = vals.filter((v) => v.im !== 0).sort((x, y) => y.re - x.re || y.im - x.im);
  return [...real, ...complex];
};

/**
 * Eigenvalues of a 3 × 3 matrix from its characteristic cubic, solved in closed form so that
 * repeated roots come out repeated and real (a general polynomial root finder smears a triple root
 * into a small triangle of complex numbers, about ∛ε ≈ 6 × 10⁻⁶ across).
 */
function eigenvalues3(a: Matrix): Complex[] {
  const [[a11, a12, a13], [a21, a22, a23], [a31, a32, a33]] = a;
  const scale = Math.max(1e-300, ...a.flat().map(Math.abs));
  // λ³ + c1 λ² + c2 λ + c3
  const c1 = -(a11 + a22 + a33);
  const c2 = a11 * a22 - a12 * a21 + a11 * a33 - a13 * a31 + a22 * a33 - a23 * a32;
  const c3 = -det(a);
  const shift = -c1 / 3;
  const p = c2 - (c1 * c1) / 3;
  const q = (2 * c1 * c1 * c1) / 27 - (c1 * c2) / 3 + c3;
  const real = (re: number): Complex => ({ re, im: 0 });
  if (Math.abs(p) <= 1e-10 * scale * scale && Math.abs(q) <= 1e-10 * scale * scale * scale) return [real(shift), real(shift), real(shift)];
  const D = (q * q) / 4 + (p * p * p) / 27;
  const size = (q * q) / 4 + Math.abs(p * p * p) / 27;
  if (Math.abs(D) <= 1e-10 * size) {
    // A double root −3q/(2p) and a simple root 3q/p.
    const single = (3 * q) / p + shift;
    const double = (-3 * q) / (2 * p) + shift;
    return sortEigen([real(single), real(double), real(double)]);
  }
  if (D < 0) {
    const r = 2 * Math.sqrt(-p / 3);
    const arg = Math.max(-1, Math.min(1, ((3 * q) / (2 * p)) * Math.sqrt(-3 / p)));
    const theta = Math.acos(arg) / 3;
    return sortEigen([0, 1, 2].map((k) => real(r * Math.cos(theta - (2 * Math.PI * k) / 3) + shift)));
  }
  const s = Math.sqrt(D);
  const u = Math.cbrt(-q / 2 + s);
  const v = Math.cbrt(-q / 2 - s);
  const im = (Math.sqrt(3) / 2) * Math.abs(u - v);
  return sortEigen([real(u + v + shift), { re: -(u + v) / 2 + shift, im }, { re: -(u + v) / 2 + shift, im: -im }]);
}

/**
 * Eigenvalues of a small square matrix: real ones first in decreasing order, then complex pairs.
 * Uses the closed-form cubic for 3 × 3 (so repeated roots stay exact) and the library otherwise.
 */
export function eigenvaluesSmall(a: Matrix): Complex[] {
  return a.length === 3 ? eigenvalues3(a) : eigenvalues(a);
}

/** vᵀAv / vᵀv: the eigenvalue belonging to an (approximate) eigenvector v, to full precision. */
function rayleigh(a: Matrix, v: Vec): number {
  const av = a.map((row) => row.reduce((s, x, j) => s + x * v[j], 0));
  return av.reduce((s, x, i) => s + x * v[i], 0) / v.reduce((s, x) => s + x * x, 0);
}

/**
 * A = PDP⁻¹ with D diagonal, for a real square matrix of size 1 to 3, when it exists over the real
 * numbers. Fails with reason "complex" when some eigenvalue is not real (a rotation), and
 * "defective" when the eigenvalues are real but there are not enough independent eigenvectors
 * (a shear).
 */
export function diagonalise(a: Matrix): Diagonalisation {
  const n = a.length;
  const vals = eigenvaluesSmall(a);
  if (vals.some((v) => v.im !== 0)) return { ok: false, reason: 'complex', eigenvalues: vals, directions: 0 };
  const scale = Math.max(1, ...a.flat().map(Math.abs));
  // Group equal eigenvalues (a repeated root can split by about √ε in floating point).
  const groups: { value: number; count: number }[] = [];
  for (const v of vals) {
    const g = groups.find((h) => Math.abs(h.value - v.re) <= 1e-6 * scale);
    if (g) {
      g.value = (g.value * g.count + v.re) / (g.count + 1);
      g.count += 1;
    } else groups.push({ value: v.re, count: 1 });
  }
  const values: number[] = [];
  const vectors: Vec[] = [];
  let directions = 0;
  for (const g of groups) {
    const found = eigenvectorsFor(a, g.value, 1e-7).slice(0, g.count).map(tidy);
    directions += found.length;
    // Polish the eigenvalue from its eigenvectors; a repeated one keeps one shared value.
    const value = found.length > 0 ? found.reduce((s, v) => s + rayleigh(a, v), 0) / found.length : g.value;
    for (const v of found) {
      vectors.push(v);
      values.push(value);
    }
  }
  if (vectors.length < n) return { ok: false, reason: 'defective', eigenvalues: vals, directions };
  // Keep D in decreasing order, eigenvectors alongside.
  const order = values.map((_, i) => i).sort((i, j) => values[j] - values[i]);
  const sortedValues = order.map((i) => values[i]);
  const P = fromColumns(order.map((i) => vectors[i]));
  const Pinv = basisInverse(P);
  // Two nearly parallel eigenvectors: no usable eigenbasis.
  if (!Pinv || !isBasis(P, 1e-6)) return { ok: false, reason: 'defective', eigenvalues: vals, directions: Math.min(directions, n - 1) };
  const D = sortedValues.map((v, i) => sortedValues.map((_, j) => (i === j ? v : 0)));
  return { ok: true, values: sortedValues, P, D, Pinv };
}

/** True when A is a multiple of the identity (every basis is an eigenbasis). */
export function isScalarMatrix(a: Matrix, tol = 1e-12): boolean {
  const s = a[0]?.[0] ?? 0;
  return a.every((row, i) => row.every((x, j) => Math.abs(x - (i === j ? s : 0)) <= tol * Math.max(1, Math.abs(s))));
}

/** Matrix invariants that do not depend on the basis. */
export function invariants(a: Matrix): { trace: number; det: number; eigenvalues: Complex[] } {
  return { trace: trace(a), det: det(a), eigenvalues: eigenvaluesSmall(a) };
}

export interface PowerResult {
  result: Matrix;
  /** Scalar multiplications used. */
  multiplications: number;
}

/** Aᵏ by multiplying A by itself k − 1 times (n³ scalar multiplications per product). */
export function powerByRepeatedMultiplication(a: Matrix, k: number): PowerResult {
  const n = a.length;
  const steps = Math.max(0, Math.floor(k));
  if (steps === 0) return { result: identity(n), multiplications: 0 };
  let result = a.map((r) => r.slice());
  for (let i = 1; i < steps; i++) result = matMul(result, a) as Matrix;
  return { result, multiplications: (steps - 1) * n * n * n };
}

/**
 * Aᵏ = PDᵏP⁻¹ from a diagonalisation: each eigenvalue raised to the k-th power (k − 1
 * multiplications each, to be fair to the other method), the columns of P scaled by them (n²), and
 * one matrix product with P⁻¹ (n³). The one-off cost of finding P and D is not counted.
 */
export function powerByDiagonalisation(d: Extract<Diagonalisation, { ok: true }>, k: number): PowerResult {
  const n = d.values.length;
  const steps = Math.max(0, Math.floor(k));
  if (steps === 0) return { result: identity(n), multiplications: 0 };
  const powers = d.values.map((v) => {
    let p = v;
    for (let i = 1; i < steps; i++) p *= v;
    return p;
  });
  const scaled = d.P.map((row) => row.map((x, j) => x * powers[j]));
  return { result: matMul(scaled, d.Pinv) as Matrix, multiplications: n * (steps - 1) + n * n + n * n * n };
}

// ---------------------------------------------------------------------------------------------
// Fibonacci

/** The golden ratio φ = (1 + √5)/2, the larger eigenvalue of [[1, 1], [1, 0]]. */
export const PHI = (1 + Math.sqrt(5)) / 2;
/** ψ = (1 − √5)/2 = −1/φ, the other eigenvalue. */
export const PSI = (1 - Math.sqrt(5)) / 2;

/** The Fibonacci step matrix: it sends (Fₙ₊₁, Fₙ) to (Fₙ₊₂, Fₙ₊₁). */
export const FIB_MATRIX: Matrix = [
  [1, 1],
  [1, 0],
];

type BigMatrix2 = [[bigint, bigint], [bigint, bigint]];

function bigMul2(a: BigMatrix2, b: BigMatrix2): BigMatrix2 {
  return [
    [a[0][0] * b[0][0] + a[0][1] * b[1][0], a[0][0] * b[0][1] + a[0][1] * b[1][1]],
    [a[1][0] * b[0][0] + a[1][1] * b[1][0], a[1][0] * b[0][1] + a[1][1] * b[1][1]],
  ];
}

/**
 * Fₙ exactly, from [[1, 1], [1, 0]]ⁿ = [[Fₙ₊₁, Fₙ], [Fₙ, Fₙ₋₁]] computed by repeated squaring in
 * BigInt (about log₂ n matrix products). F₀ = 0, F₁ = 1. Negative or fractional n give null.
 */
export function fibonacci(n: number): bigint | null {
  if (!Number.isInteger(n) || n < 0) return null;
  const zero = BigInt(0);
  const one = BigInt(1);
  let result: BigMatrix2 = [
    [one, zero],
    [zero, one],
  ];
  let base: BigMatrix2 = [
    [one, one],
    [one, zero],
  ];
  let e = n;
  while (e > 0) {
    if (e % 2 === 1) result = bigMul2(result, base);
    base = bigMul2(base, base);
    e = Math.floor(e / 2);
  }
  return result[0][1];
}

/**
 * F₀ … F_count (count + 1 numbers), stepping the vector (Fₙ₊₁, Fₙ) by [[1, 1], [1, 0]] one
 * multiplication at a time, exactly.
 */
export function fibonacciSequence(count: number): bigint[] {
  const out: bigint[] = [];
  let next = BigInt(1);
  let current = BigInt(0);
  for (let n = 0; n <= Math.max(0, Math.floor(count)); n++) {
    out.push(current);
    // [[1, 1], [1, 0]] · (next, current) = (next + current, next)
    [next, current] = [next + current, next];
  }
  return out;
}

/** Binet’s formula in double precision: φⁿ/√5, rounded to the nearest integer (ψⁿ/√5 is under ½ in size, so it can be dropped). */
export function binetRounded(n: number): number {
  return Math.round(PHI ** n / Math.sqrt(5));
}

/** The unrounded φⁿ/√5. */
export function binetRaw(n: number): number {
  return PHI ** n / Math.sqrt(5);
}

/** Whether the floating-point Binet value agrees with the exact Fₙ. */
export function binetAgrees(n: number, exact: bigint): boolean {
  const r = binetRounded(n);
  return Number.isFinite(r) && BigInt(r) === exact;
}

/**
 * The first n at which Math.round(φⁿ/√5) in double precision differs from Fₙ. Searches up to
 * `limit`; null if it never fails there. (It is 71: F₇₁ = 308061521170129, but the formula gives
 * 308061521170130. The relative error of φⁿ in double precision grows roughly like n × 10⁻¹⁶, and
 * on a number of size 3 × 10¹⁴ that is an absolute error of more than ½.)
 */
export function firstBinetFailure(limit = 300): number | null {
  const seq = fibonacciSequence(limit);
  for (let n = 0; n <= limit; n++) if (!binetAgrees(n, seq[n])) return n;
  return null;
}

/**
 * Distance from the point (Fₙ₊₁, Fₙ) to the line through the origin along the eigenvector (φ, 1).
 * Writing (Fₙ₊₁, Fₙ) = (φⁿ(φ, 1) − ψⁿ(ψ, 1))/√5, only the ψ part leaves the line, and it has length
 * |ψ|ⁿ/√(φ² + 1) once measured perpendicular to (φ, 1). Computed in closed form, so it is accurate
 * long after subtracting two huge numbers would only give rounding noise.
 */
export function distanceFromEigenline(n: number): number {
  return Math.abs(PSI) ** n / Math.sqrt(PHI * PHI + 1);
}

/** Fₙ₊₁/Fₙ as a float from the exact values, or null for n = 0 (division by F₀ = 0). */
export function fibonacciRatio(next: bigint, current: bigint): number | null {
  if (current === BigInt(0)) return null;
  // Scale both down together so very large values still convert to finite floats.
  const digits = current.toString().length;
  if (digits > 300) {
    const cut = BigInt(10) ** BigInt(digits - 20);
    return Number(next / cut) / Number(current / cut);
  }
  return Number(next) / Number(current);
}

// ---------------------------------------------------------------------------------------------
// Display helpers

/** A long run of digits shortened to its first and last few, with the digit count: "35422…15075 (21 digits)". */
export function shortenDigits(text: string, keep = 10): string {
  const negative = text.startsWith('-');
  const digits = negative ? text.slice(1) : text;
  if (digits.length <= 2 * keep + 3) return negative ? `−${digits}` : digits;
  const short = `${digits.slice(0, keep)}…${digits.slice(-keep)} (${digits.length} digits)`;
  return negative ? `−${short}` : short;
}

const SUPERSCRIPT: Record<string, string> = {
  '-': '⁻',
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
};

/** A positive or negative number in scientific notation with Unicode: "3.2 × 10⁻⁶³". Small exponents are written out plainly. */
export function formatScientific(x: number, significant = 2): string {
  if (!Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  const exp = Math.floor(Math.log10(Math.abs(x)));
  if (exp >= -3 && exp <= 5) {
    const r = Number(x.toPrecision(significant + Math.max(0, exp)));
    return r < 0 ? `−${-r}` : `${r}`;
  }
  let mantissa = Number((x / 10 ** exp).toPrecision(significant));
  let e = exp;
  if (Math.abs(mantissa) >= 10) {
    mantissa /= 10;
    e += 1;
  }
  const m = mantissa < 0 ? `−${-mantissa}` : `${mantissa}`;
  const sup = String(e)
    .split('')
    .map((c) => SUPERSCRIPT[c] ?? c)
    .join('');
  return `${m} × 10${sup}`;
}

/**
 * A matrix entry or readout for display: `digits` decimal places (as `fmt`) for ordinary sizes,
 * scientific notation once the number is too big for that to be readable.
 */
export function formatEntry(x: number, digits = 2): string {
  if (!Number.isFinite(x)) return '—';
  if (Math.abs(x) >= 1e6) return formatScientific(x, 3);
  return fmt(x, digits);
}

/** Eigenvalues as text: "3, 1" for real ones, "0 ± 1i" for a complex pair. */
export function formatEigenvalues(vals: readonly Complex[], digits = 2): string {
  const parts: string[] = [];
  for (const v of vals) {
    if (v.im === 0) parts.push(formatEntry(v.re, digits));
    else if (v.im > 0) parts.push(`${formatEntry(v.re, digits)} ± ${formatEntry(v.im, digits)}i`);
  }
  return parts.join(', ');
}
