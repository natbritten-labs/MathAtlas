/**
 * Closed forms, generating functions and finding a recurrence from terms.
 *
 * Every integer linear recurrence with a_k ≠ 0 has a closed form as an exponential polynomial,
 *   u(n) = Σᵢ Pᵢ(n)·λᵢⁿ,
 * where the λᵢ are the distinct characteristic roots and deg Pᵢ is less than the multiplicity of λᵢ.
 * For Fibonacci this is Binet’s formula. The coefficients solve a confluent Vandermonde system.
 */
import { ONE, ZERO, abs, gcd } from './bigint';
import { type Complex, C, cabs, cadd, cmul, cpow, cscale, csolve } from './complex';
import { type Poly, trim } from './poly';
import { type Recurrence, charPoly, order, terms } from './recurrence';
import { type Root, polyRoots } from './roots';

export interface ClosedFormTerm {
  root: Root;
  /** Coefficients of Pᵢ(n) = c₀ + c₁n + …, as complex numbers. */
  poly: Complex[];
}

export interface ClosedForm {
  parts: ClosedFormTerm[];
}

/** The closed form, or null when a_k = 0 (a root at 0, where the formula only holds from some n on). */
export function closedForm(rec: Recurrence): ClosedForm | null {
  const k = order(rec);
  if (rec.coeffs[k - 1] === ZERO) return null;
  const roots = polyRoots(charPoly(rec.coeffs));
  // Unknowns: for each root, multiplicity-many coefficients of n^j λⁿ. Equations: n = 0, …, k − 1.
  const cols: { r: number; j: number }[] = [];
  roots.forEach((root, r) => {
    for (let j = 0; j < root.multiplicity; j++) cols.push({ r, j });
  });
  const A: Complex[][] = [];
  for (let n = 0; n < k; n++) {
    A.push(cols.map(({ r, j }) => cscale(cpow(roots[r].z, n), j === 0 ? 1 : n ** j)));
  }
  const b = rec.init.map((v) => C(Number(v)));
  let x: Complex[];
  try {
    x = csolve(A, b);
  } catch {
    return null;
  }
  const parts: ClosedFormTerm[] = roots.map((root) => ({ root, poly: [] }));
  cols.forEach(({ r }, idx) => parts[r].poly.push(x[idx]));
  return { parts };
}

/** One root’s contribution Pᵢ(n)·λᵢⁿ. */
export function partAt(part: ClosedFormTerm, n: number): Complex {
  let p = C(0);
  for (let j = part.poly.length - 1; j >= 0; j--) p = cadd(cscale(p, n), part.poly[j]);
  return cmul(p, cpow(part.root.z, n));
}

/** u(n) from the closed form (a complex number whose imaginary part is rounding error). */
export function evalClosedForm(cf: ClosedForm, n: number): Complex {
  return cf.parts.reduce((s, part) => cadd(s, partAt(part, n)), C(0));
}

/** |Pᵢ(n)|·|λᵢ|ⁿ in log₁₀, for plotting the size of each part without overflow. */
export function log10PartSize(part: ClosedFormTerm, n: number): number {
  let p = C(0);
  for (let j = part.poly.length - 1; j >= 0; j--) p = cadd(cscale(p, n), part.poly[j]);
  const m = cabs(p);
  if (m === 0) return -Infinity;
  return Math.log10(m) + n * Math.log10(part.root.modulus);
}

/* ------------------------------------------------------------------ */
/* Generating functions                                                */
/* ------------------------------------------------------------------ */

/**
 * Σ u(n)xⁿ = N(x)/Q(x) with Q(x) = 1 − a₁x − … − a_kx^k and deg N < k. Returns both, constant term
 * first.
 */
export function generatingFunction(rec: Recurrence): { numerator: Poly; denominator: Poly } {
  const k = order(rec);
  const Q: bigint[] = [ONE, ...rec.coeffs.map((a) => -a)];
  const N: bigint[] = [];
  for (let i = 0; i < k; i++) {
    let s = ZERO;
    for (let j = 0; j <= i; j++) s += Q[j] * rec.init[i - j];
    N.push(s);
  }
  return { numerator: trim(N), denominator: trim(Q) };
}

/** The first `count` power-series coefficients of N(x)/Q(x), Q(0) = 1, by long division. */
export function seriesOf(numerator: Poly, denominator: Poly, count: number): bigint[] {
  if (denominator[0] !== ONE) throw new Error('Q(0) must be 1');
  const out: bigint[] = [];
  for (let n = 0; n < count; n++) {
    let s = numerator[n] ?? ZERO;
    for (let j = 1; j < denominator.length && j <= n; j++) s -= denominator[j] * out[n - j];
    out.push(s);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Berlekamp–Massey over ℚ                                             */
/* ------------------------------------------------------------------ */

interface Frac {
  n: bigint;
  d: bigint;
}

const frac = (n: bigint, d: bigint = ONE): Frac => {
  if (d === ZERO) throw new Error('Zero denominator');
  const g = gcd(n, d) || ONE;
  const s = d < ZERO ? -ONE : ONE;
  return { n: (s * n) / g, d: (s * d) / g };
};
const fadd = (a: Frac, b: Frac) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
const fsub = (a: Frac, b: Frac) => frac(a.n * b.d - b.n * a.d, a.d * b.d);
const fmul = (a: Frac, b: Frac) => frac(a.n * b.n, a.d * b.d);
const fdiv = (a: Frac, b: Frac) => frac(a.n * b.d, a.d * b.n);

export interface FoundRecurrence {
  /** a₁, …, a_L, or null if some coefficient is not an integer. */
  coeffs: bigint[] | null;
  /** The coefficients as exact fractions "p/q". */
  rational: string[];
  order: number;
  /** True when the terms supplied were at least twice the order found, so the answer is forced. */
  determined: boolean;
}

/**
 * The shortest linear recurrence satisfied by the given terms (Berlekamp–Massey, exact over ℚ). With
 * at least 2L terms the answer of order L is unique.
 */
export function findRecurrence(seq: readonly bigint[]): FoundRecurrence {
  const s = seq.map((v) => frac(v));
  let Cx: Frac[] = [frac(ONE)];
  let Bx: Frac[] = [frac(ONE)];
  let L = 0;
  let m = 1;
  let b = frac(ONE);
  for (let n = 0; n < s.length; n++) {
    let d = s[n];
    for (let i = 1; i <= L; i++) d = fadd(d, fmul(Cx[i] ?? frac(ZERO), s[n - i]));
    if (d.n === ZERO) {
      m++;
      continue;
    }
    const coef = fdiv(d, b);
    const next = Cx.slice();
    while (next.length < Bx.length + m) next.push(frac(ZERO));
    for (let i = 0; i < Bx.length; i++) next[i + m] = fsub(next[i + m], fmul(coef, Bx[i]));
    if (2 * L <= n) {
      Bx = Cx;
      L = n + 1 - L;
      b = d;
      m = 1;
    } else {
      m++;
    }
    Cx = next;
  }
  const a: Frac[] = [];
  for (let i = 1; i <= L; i++) a.push(Cx[i] ? frac(-Cx[i].n, Cx[i].d) : frac(ZERO));
  const integral = a.every((f) => abs(f.d) === ONE);
  return {
    coeffs: integral ? a.map((f) => f.n) : null,
    rational: a.map((f) => (f.d === ONE ? f.n.toString() : `${f.n}/${f.d}`)),
    order: L,
    determined: s.length >= 2 * L,
  };
}

/** The recurrence satisfied by u(n)², found from its terms: order at most k(k + 1)/2. */
export function squaredRecurrence(rec: Recurrence): FoundRecurrence {
  const k = order(rec);
  const need = k * (k + 1) + 4;
  const vals = terms(rec, need, 1e6).values.map((v) => v * v);
  return findRecurrence(vals);
}
