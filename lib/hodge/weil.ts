/**
 * Weil classes on an abelian fourfold, computed in coordinates.
 *
 * Let K = ℚ(√−d) act on V = K⁴, a ℚ-vector space of dimension 8 (the first cohomology lattice of an
 * abelian fourfold, tensored with ℚ). Take the lattice basis e₁, f₁, …, e₄, f₄ with f_k = √−d·e_k, so
 * √−d acts by the integer matrix Φ: e_k ↦ f_k, f_k ↦ −d·e_k. Over ℝ, J₀ = Φ/√d is a complex structure,
 * and a complex structure J on V ⊗ ℝ that commutes with Φ, with signature (a, b), a + b = 4, is J = J₀ on
 * the first a coordinate pairs and −J₀ on the other b. (Then √−d acts on the holomorphic tangent space
 * with eigenvalue i√d a times and −i√d b times.)
 *
 * The K-linear coordinates z_k = e_k* + √−d·f_k* (with √−d ↦ i√d) are complex 1-forms, and their wedge
 * ω = z₁ ∧ z₂ ∧ z₃ ∧ z₄, the K-linear determinant, is a complex 4-form. Writing ω = ω₁ + √−d·ω₂ gives two
 * 4-forms ω₁, ω₂ with integer coefficients in the lattice basis: the two rational Weil classes.
 *
 * Types are computed without assuming anything about ω: J acts on 4-forms as the derivation
 * (Dα)(v₁, …, v₄) = Σ α(…, Jv_j, …), which is i(p − q) on forms of type (p, q), so the five type
 * components are the eigen-projections of D for the eigenvalues 4i, 2i, 0, −2i, −4i, built as Lagrange
 * polynomials in D. A real change of basis g moves J, Φ and the 1-forms, and everything is recomputed.
 *
 * 4-forms on ℝ⁸ are vectors of 70 coefficients, one per 4-element subset of {0, …, 7} in lexicographic
 * order; coordinate 2k is e_{k+1} and 2k + 1 is f_{k+1}.
 */
import { seededRandom } from './dec';

export type Matrix = number[][];

/** A complex vector as real and imaginary parts. */
export interface CVec {
  re: number[];
  im: number[];
}

const DIM = 8;

/** The 70 four-element subsets of {0, …, 7}, in lexicographic order. */
export const FOUR_SUBSETS: number[][] = (() => {
  const out: number[][] = [];
  for (let a = 0; a < DIM; a++) for (let b = a + 1; b < DIM; b++) for (let c = b + 1; c < DIM; c++) for (let d = c + 1; d < DIM; d++) out.push([a, b, c, d]);
  return out;
})();

const SUBSET_INDEX = new Map<string, number>(FOUR_SUBSETS.map((s, i) => [s.join(), i]));

/** Sort a tuple, returning the sign of the permutation, or 0 if an entry repeats. */
function sortWithSign(t: number[]): { sorted: number[]; sign: number } {
  const s = t.slice();
  let sign = 1;
  for (let i = 0; i < s.length; i++)
    for (let j = 0; j < s.length - 1 - i; j++) {
      if (s[j] === s[j + 1]) return { sorted: s, sign: 0 };
      if (s[j] > s[j + 1]) {
        [s[j], s[j + 1]] = [s[j + 1], s[j]];
        sign = -sign;
      }
    }
  for (let i = 0; i + 1 < s.length; i++) if (s[i] === s[i + 1]) return { sorted: s, sign: 0 };
  return { sorted: s, sign };
}

const identity = (n: number): Matrix => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));

export function matMul(A: Matrix, B: Matrix): Matrix {
  return A.map((row) => B[0].map((_, j) => row.reduce((s, x, k) => s + x * B[k][j], 0)));
}

/** The largest entry size of A − B. */
export function maxDiff(A: Matrix, B: Matrix): number {
  let m = 0;
  for (let i = 0; i < A.length; i++) for (let j = 0; j < A[i].length; j++) m = Math.max(m, Math.abs(A[i][j] - B[i][j]));
  return m;
}

/** Inverse by Gauss–Jordan elimination with partial pivoting; null if singular. */
export function invert(A: Matrix): Matrix | null {
  const n = A.length;
  const M = A.map((row, i) => [...row, ...identity(n)[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (!(Math.abs(M[p][c]) > 1e-12)) return null;
    [M[c], M[p]] = [M[p], M[c]];
    const piv = M[c][c];
    for (let k = 0; k < 2 * n; k++) M[c][k] /= piv;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c];
      if (f === 0) continue;
      for (let k = 0; k < 2 * n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row) => row.slice(n));
}

/** Multiplication by √−d in the lattice basis: e_k ↦ f_k, f_k ↦ −d·e_k (columns are images). */
export function kAction(d: number): Matrix {
  const P = identity(DIM).map((row) => row.map(() => 0));
  for (let k = 0; k < 4; k++) {
    P[2 * k + 1][2 * k] = 1;
    P[2 * k][2 * k + 1] = -d;
  }
  return P;
}

/** The complex structure J = ±Φ/√d, + on the first a coordinate pairs and − on the rest: signature (a, 4 − a). */
export function complexStructure(d: number, a: number): Matrix {
  const P = kAction(d);
  const s = Math.sqrt(d);
  return P.map((row) => row.map((x, j) => ((Math.floor(j / 2) < a ? 1 : -1) * x) / s || 0));
}

/** The K-linear coordinates z_k = e_k* + i√d·f_k* as complex 1-forms (coefficient vectors on the basis). */
export function kLinearCoordinates(d: number): CVec[] {
  return [0, 1, 2, 3].map((k) => {
    const re = new Array(DIM).fill(0);
    const im = new Array(DIM).fill(0);
    re[2 * k] = 1;
    im[2 * k + 1] = Math.sqrt(d);
    return { re, im };
  });
}

/** α₁ ∧ α₂ ∧ α₃ ∧ α₄ for complex 1-forms: coefficient on e^I is det[α_k(e_{I_j})]. */
export function wedge4(forms: CVec[]): CVec {
  const re: number[] = [];
  const im: number[] = [];
  for (const I of FOUR_SUBSETS) {
    // Complex 4 × 4 determinant by Laplace expansion over permutations.
    let sr = 0;
    let si = 0;
    for (const perm of PERMS) {
      let pr = perm.sign;
      let pi = 0;
      for (let k = 0; k < 4; k++) {
        const ar = forms[k].re[I[perm.p[k]]];
        const ai = forms[k].im[I[perm.p[k]]];
        const nr = pr * ar - pi * ai;
        pi = pr * ai + pi * ar;
        pr = nr;
      }
      sr += pr;
      si += pi;
    }
    re.push(sr);
    im.push(si);
  }
  return { re, im };
}

const PERMS: { p: number[]; sign: number }[] = (() => {
  const out: { p: number[]; sign: number }[] = [];
  const rec = (prefix: number[], rest: number[]) => {
    if (rest.length === 0) {
      out.push({ p: prefix, sign: sortWithSign(prefix).sign });
      return;
    }
    rest.forEach((x, i) => rec([...prefix, x], [...rest.slice(0, i), ...rest.slice(i + 1)]));
  };
  rec([], [0, 1, 2, 3]);
  return out;
})();

/** The 70 × 70 matrix of the derivation D_J on 4-forms: (Dα)(v₁, …, v₄) = Σ_j α(…, Jv_j, …). */
export function derivationMatrix(J: Matrix): Matrix {
  const D: Matrix = FOUR_SUBSETS.map(() => new Array(FOUR_SUBSETS.length).fill(0));
  FOUR_SUBSETS.forEach((L, row) => {
    for (let j = 0; j < 4; j++)
      for (let m = 0; m < DIM; m++) {
        const coeff = J[m][L[j]];
        if (coeff === 0) continue;
        const t = L.slice();
        t[j] = m;
        const { sorted, sign } = sortWithSign(t);
        if (sign === 0) continue;
        D[row][SUBSET_INDEX.get(sorted.join())!] += sign * coeff;
      }
  });
  return D;
}

const applyReal = (M: Matrix, v: number[]) => M.map((row) => row.reduce((s, x, k) => s + x * v[k], 0));

/** The types (p, q) of 4-forms, in the order the components are returned. */
export const TYPES: [number, number][] = [
  [4, 0],
  [3, 1],
  [2, 2],
  [1, 3],
  [0, 4],
];

/** Split a complex 4-form into its components of type (4,0), (3,1), (2,2), (1,3), (0,4) using D_J. */
export function typeComponents(D: Matrix, form: CVec): CVec[] {
  const eig = TYPES.map(([p, q]) => p - q);
  return eig.map((k) => {
    let v: CVec = { re: form.re.slice(), im: form.im.slice() };
    for (const j of eig) {
      if (j === k) continue;
      // v ← (D − ij)v / (i(k − j)); dividing by i·c is multiplying by −i/c.
      const Dr = applyReal(D, v.re);
      const Di = applyReal(D, v.im);
      const wr = Dr.map((x, n) => x + j * v.im[n]);
      const wi = Di.map((x, n) => x - j * v.re[n]);
      const c = k - j;
      v = { re: wi.map((x) => x / c), im: wr.map((x) => -x / c) };
    }
    return v;
  });
}

export const cnorm = (v: CVec) => Math.sqrt(v.re.reduce((s, x) => s + x * x, 0) + v.im.reduce((s, x) => s + x * x, 0));

/** A real change of basis g = 2·I + (entries uniform in [−1, 1]), from a seed, with its inverse. */
export function randomBasisChange(seed: number): { g: Matrix; inverse: Matrix } {
  const rand = seededRandom(seed);
  for (let attempt = 0; attempt < 10; attempt++) {
    const g = identity(DIM).map((row) => row.map((x) => 2 * x + (2 * rand() - 1)));
    const inverse = invert(g);
    if (inverse) return { g, inverse };
  }
  return { g: identity(DIM), inverse: identity(DIM) };
}

export interface WeilAnalysis {
  d: number;
  signature: [number, number];
  /** the complex structure and the action of √−d in the coordinates used */
  J: Matrix;
  Phi: Matrix;
  /** the two rational Weil classes ω₁ = Re ω, ω₂ = Im ω / √d, as real 4-forms */
  forms: [number[], number[]];
  /** for each Weil class: ‖component‖² / Σ ‖components‖² for the types (4,0) … (0,4) */
  shares: [number[], number[]];
  /** for each Weil class: ‖component‖ / ‖form‖ for the types (4,0) … (0,4) */
  sizes: [number[], number[]];
  /** max |J² + 1| */
  jSquaredError: number;
  /** max |JΦ − ΦJ| */
  commutatorError: number;
  /** ‖Σ components − form‖ / ‖form‖, the worst of the two */
  reconstructionError: number;
  /** whether every coefficient of both forms is an integer (to 10⁻⁹) */
  integerCoefficients: boolean;
}

/**
 * Build J and the Weil classes for K = ℚ(√−d) with signature (a, 4 − a), optionally in coordinates moved
 * by a random real change of basis (`seed`), and split both classes by type.
 */
export function analyseWeil(d: number, a: number, seed: number | null = null): WeilAnalysis {
  if (!(Number.isInteger(d) && d >= 1 && Number.isInteger(a) && a >= 0 && a <= 4)) throw new Error('need an integer d ≥ 1 and 0 ≤ a ≤ 4');
  let J = complexStructure(d, a);
  let Phi = kAction(d);
  let coords = kLinearCoordinates(d);
  if (seed !== null) {
    const { g, inverse } = randomBasisChange(seed);
    J = matMul(matMul(g, J), inverse);
    Phi = matMul(matMul(g, Phi), inverse);
    // A 1-form α (a row vector) becomes α·g⁻¹ in the new coordinates.
    const move = (v: number[]) => inverse[0].map((_, j) => v.reduce((s, x, k) => s + x * inverse[k][j], 0));
    coords = coords.map((z) => ({ re: move(z.re), im: move(z.im) }));
  }
  const omega = wedge4(coords);
  const s = Math.sqrt(d);
  const w1 = omega.re;
  const w2 = omega.im.map((x) => x / s);
  const D = derivationMatrix(J);
  const zero = new Array(w1.length).fill(0);
  const analyse = (w: number[]) => {
    const form: CVec = { re: w, im: zero };
    const parts = typeComponents(D, form);
    const norms = parts.map(cnorm);
    const total = cnorm(form);
    const sumSq = norms.reduce((acc, x) => acc + x * x, 0);
    const recon = form.re.map((x, n) => Math.hypot(parts.reduce((acc, p) => acc + p.re[n], 0) - x, parts.reduce((acc, p) => acc + p.im[n], 0)));
    return {
      shares: norms.map((x) => (sumSq > 0 ? (x * x) / sumSq : 0)),
      sizes: norms.map((x) => (total > 0 ? x / total : 0)),
      recon: total > 0 ? Math.hypot(...recon) / total : 0,
    };
  };
  const A1 = analyse(w1);
  const A2 = analyse(w2);
  const I8 = identity(DIM);
  const J2 = matMul(J, J);
  return {
    d,
    signature: [a, 4 - a],
    J,
    Phi,
    forms: [w1, w2],
    shares: [A1.shares, A2.shares],
    sizes: [A1.sizes, A2.sizes],
    jSquaredError: maxDiff(J2, I8.map((row) => row.map((x) => -x))),
    commutatorError: maxDiff(matMul(J, Phi), matMul(Phi, J)),
    reconstructionError: Math.max(A1.recon, A2.recon),
    integerCoefficients: [...w1, ...w2].every((x) => Math.abs(x - Math.round(x)) < 1e-9),
  };
}

/** The nonzero coefficients of a form, rounded, with how often each occurs (for integer forms). */
export function coefficientCounts(form: number[]): { value: number; count: number }[] {
  const counts = new Map<number, number>();
  for (const x of form) {
    const r = Math.round(x);
    if (Math.abs(x) < 1e-9) continue;
    counts.set(r, (counts.get(r) ?? 0) + 1);
  }
  return [...counts.entries()].map(([value, count]) => ({ value, count })).sort((u, v) => Math.abs(u.value) - Math.abs(v.value) || v.value - u.value);
}
