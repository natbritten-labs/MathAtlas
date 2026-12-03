/**
 * Complex 2-tori ℂ²/Λ and their (1,1) classes.
 *
 * Λ is spanned by the four columns λ₁, …, λ₄ of a 2 × 4 complex period matrix Π (they must be
 * independent over ℝ). H₂(T, ℤ) has rank 6, with basis the real 2-tori T_ij spanned by λᵢ and λⱼ
 * (i < j, in the order 12, 13, 14, 23, 24, 34), and an integral class is six integers e_ij.
 *
 * The holomorphic 2-form σ = dz₁ ∧ dz₂ integrates over T_ij to the Plücker coordinate
 * p_ij = Π₁ᵢΠ₂ⱼ − Π₁ⱼΠ₂ᵢ, so a class E pairs with σ to Σ e_ij·p_ij. A complex curve pairs to zero with σ
 * (it has no room for a (2, 0)-form), and an integral class is (Poincaré dual to) a class of type (1, 1)
 * exactly when
 *
 *     Σ e_ij·p_ij = 0.
 *
 * The intersection form is E·F = s·(e₁₂f₃₄ + e₃₄f₁₂ − e₁₃f₂₄ − e₂₄f₁₃ + e₁₄f₂₃ + e₂₃f₁₄), so
 * E·E = 2s(e₁₂e₃₄ − e₁₃e₂₄ + e₁₄e₂₃), where s = ±1 says whether λ₁, …, λ₄ is a positively oriented real
 * basis of ℂ² (complex orientation). For Π = (I | Ω), s = −sign det Im Ω, so s = −1 whenever Im Ω is
 * positive definite: the sign in front of 2(e₁₂e₃₄ − …) is not +1 in that common normalisation. Checked on a
 * product E × E′: the fibres T₁₃ and T₂₄ have square 0 and meet once.
 *
 * For symmetric Ω with Im Ω positive definite, T₁₃ + T₂₄ is (1, 1) with square 2: the theta divisor, a
 * positive class, and the torus is an abelian surface (algebraic). For Ω = [[τ₁, w], [−w, τ₂]], the class
 * T₁₃ − T₂₄ is (1, 1) with square −2, and for generic τ₁, τ₂, w it is the only one: a Hodge class that is
 * the class of no curve.
 */
import { cabs, cadd, cmul, cx, type Complex } from './lattice';

/** Two rows of four complex numbers. */
export type PeriodMatrix = [Complex[], Complex[]];
export type Omega = [[Complex, Complex], [Complex, Complex]];
/** Six integers e₁₂, e₁₃, e₁₄, e₂₃, e₂₄, e₃₄. */
export type Class6 = [number, number, number, number, number, number];

/** The index pairs (i, j), zero-based, in the order 12, 13, 14, 23, 24, 34. */
const PAIRS: [number, number][] = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 2],
  [1, 3],
  [2, 3],
];

/** The period matrix (I | Ω). */
export function periodMatrix(omega: Omega): PeriodMatrix {
  return [
    [cx(1), cx(0), omega[0][0], omega[0][1]],
    [cx(0), cx(1), omega[1][0], omega[1][1]],
  ];
}

/** The six Plücker coordinates p_ij = Π₁ᵢΠ₂ⱼ − Π₁ⱼΠ₂ᵢ: the integrals of dz₁ ∧ dz₂ over the tori T_ij. */
export function plucker(P: PeriodMatrix): Complex[] {
  return PAIRS.map(([i, j]) => {
    const a = cmul(P[0][i], P[1][j]);
    const b = cmul(P[0][j], P[1][i]);
    return cx(a.re - b.re, a.im - b.im);
  });
}

/** The determinant of the real 4 × 4 matrix whose columns are λ₁, …, λ₄ in coordinates (Re z₁, Im z₁, Re z₂, Im z₂). */
export function realDeterminant(P: PeriodMatrix): number {
  const M = [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => (r === 0 ? P[0][c].re : r === 1 ? P[0][c].im : r === 2 ? P[1][c].re : P[1][c].im)));
  // Gaussian elimination with partial pivoting.
  let det = 1;
  for (let c = 0; c < 4; c++) {
    let p = c;
    for (let r = c + 1; r < 4; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-14) return 0;
    if (p !== c) {
      [M[p], M[c]] = [M[c], M[p]];
      det = -det;
    }
    det *= M[c][c];
    for (let r = c + 1; r < 4; r++) {
      const f = M[r][c] / M[c][c];
      for (let k = c; k < 4; k++) M[r][k] -= f * M[c][k];
    }
  }
  return det;
}

/** +1 or −1, the orientation of λ₁, …, λ₄ against the complex orientation; null if they do not span a lattice. */
export function orientation(P: PeriodMatrix): 1 | -1 | null {
  const d = realDeterminant(P);
  if (!Number.isFinite(d) || Math.abs(d) < 1e-9) return null;
  return d > 0 ? 1 : -1;
}

/** Σ e_ij·p_ij: the integral of dz₁ ∧ dz₂ over the class. Zero exactly for (1,1) classes. */
export function sigmaPairing(e: readonly number[], p: readonly Complex[]): Complex {
  let s = cx(0);
  for (let k = 0; k < 6; k++) s = cadd(s, cx(e[k] * p[k].re, e[k] * p[k].im));
  return s;
}

const gcd = (a: number, b: number): number => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
};

const norm = (v: readonly number[]) => Math.sqrt(v.reduce((s, x) => s + x * x, 0));

/** |Σ e_ij·p_ij| / (|e|·|p|): scale-free size of the failure of the (1,1) condition. Null for e = 0 or p = 0. */
export function hodgeResidual(e: readonly number[], p: readonly Complex[]): number | null {
  const ne = norm(e);
  const np = Math.sqrt(p.reduce((s, z) => s + z.re * z.re + z.im * z.im, 0));
  if (!(ne > 0) || !(np > 0)) return null;
  return cabs(sigmaPairing(e, p)) / (ne * np);
}

/** The intersection number E·F with orientation sign s. */
export function intersection(e: readonly number[], f: readonly number[], s: 1 | -1): number {
  return s * (e[0] * f[5] + e[5] * f[0] - e[1] * f[4] - e[4] * f[1] + e[2] * f[3] + e[3] * f[2]) || 0;
}

/** E·E = 2s(e₁₂e₃₄ − e₁₃e₂₄ + e₁₄e₂₃). */
export function selfIntersection(e: readonly number[], s: 1 | -1): number {
  return intersection(e, e, s);
}

/** The theta class T₁₃ + T₂₄: (1, 1) when Ω is symmetric. */
export const THETA_CLASS: Class6 = [0, 1, 0, 0, 1, 0];
/** The class T₁₃ − T₂₄: (1, 1) when Ω₂₁ = −Ω₁₂. */
export const NEGATIVE_CLASS: Class6 = [0, 1, 0, 0, -1, 0];
/** On E × E′ with Ω diagonal: the fibres E × point (T₁₃) and point × E′ (T₂₄). */
export const FIBRE_1: Class6 = [0, 1, 0, 0, 0, 0];
export const FIBRE_2: Class6 = [0, 0, 0, 0, 1, 0];

/** Ω = [[τ₁, w], [−w, τ₂]]: built so that T₁₃ − T₂₄ is a (1,1) class, of square −2 when det Im Ω > 0. */
export function negativeOmega(tau1: Complex, tau2: Complex, w: Complex): Omega {
  return [
    [tau1, w],
    [cx(-w.re, -w.im), tau2],
  ];
}

interface FoundClass {
  e: Class6;
  residual: number;
  square: number;
}

export interface ClassSearch {
  /** All primitive classes with entries in [−N, N] (first nonzero entry positive) meeting the condition. */
  found: FoundClass[];
  /** An independent subset, smallest first. */
  basis: FoundClass[];
  rank: number;
  /** The intersection matrix of the basis. */
  gram: number[][];
  /** Whether some combination of the basis has positive square (by the largest eigenvalue of the Gram matrix). */
  positive: boolean;
  /** The best class that failed, when nothing was found (or nothing beyond the basis). */
  nearestMiss: FoundClass | null;
  orientation: 1 | -1;
}

function rankOfRows(rows: number[][]): number {
  const m = rows.map((r) => r.slice());
  let rk = 0;
  const cols = m[0]?.length ?? 0;
  for (let c = 0; c < cols && rk < m.length; c++) {
    let p = -1;
    for (let r = rk; r < m.length; r++) if (Math.abs(m[r][c]) > 1e-9 && (p < 0 || Math.abs(m[r][c]) > Math.abs(m[p][c]))) p = r;
    if (p < 0) continue;
    [m[rk], m[p]] = [m[p], m[rk]];
    for (let r = 0; r < m.length; r++) {
      if (r === rk) continue;
      const f = m[r][c] / m[rk][c];
      for (let k = c; k < cols; k++) m[r][k] -= f * m[rk][k];
    }
    rk++;
  }
  return rk;
}

/** Eigenvalues of a small symmetric matrix by the cyclic Jacobi method. */
export function symmetricEigenvalues(A: number[][]): number[] {
  const n = A.length;
  const a = A.map((r) => r.slice());
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
    if (off < 1e-24) break;
    for (let p = 0; p < n; p++)
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(a[p][q]) < 1e-300) continue;
        const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = a[k][p];
          const akq = a[k][q];
          a[k][p] = c * akp - s * akq;
          a[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = a[p][k];
          const aqk = a[q][k];
          a[p][k] = c * apk - s * aqk;
          a[q][k] = s * apk + c * aqk;
        }
      }
  }
  return a.map((r, i) => r[i]).sort((x, y) => y - x);
}

/**
 * Search every integral class with entries in [−N, N] for the (1,1) condition, to relative tolerance
 * `tol`. Finds classes with small coefficients only: it cannot show that no others exist. Null if the
 * columns of Π do not span a lattice.
 */
export function searchHodgeClasses(P: PeriodMatrix, N: number, tol = 1e-9): ClassSearch | null {
  const s = orientation(P);
  if (s === null) return null;
  const p = plucker(P);
  if (p.some((z) => !Number.isFinite(z.re) || !Number.isFinite(z.im))) return null;
  const np = Math.sqrt(p.reduce((acc, z) => acc + z.re * z.re + z.im * z.im, 0));
  const found: FoundClass[] = [];
  let miss: FoundClass | null = null;
  const e = [0, 0, 0, 0, 0, 0];
  const span = 2 * N + 1;
  const total = span ** 6;
  for (let idx = 0; idx < total; idx++) {
    let r = idx;
    for (let k = 5; k >= 0; k--) {
      e[k] = (r % span) - N;
      r = Math.floor(r / span);
    }
    // Keep one of ±e: the first nonzero entry positive.
    let first = 0;
    for (let k = 0; k < 6; k++)
      if (e[k] !== 0) {
        first = e[k];
        break;
      }
    if (first <= 0) continue;
    // Only primitive classes: multiples of a class add nothing.
    let g = 0;
    for (let k = 0; k < 6; k++) g = gcd(g, e[k]);
    if (g !== 1) continue;
    let re = 0;
    let im = 0;
    for (let k = 0; k < 6; k++) {
      re += e[k] * p[k].re;
      im += e[k] * p[k].im;
    }
    const residual = Math.hypot(re, im) / (norm(e) * np);
    if (residual <= tol) found.push({ e: e.slice() as Class6, residual, square: selfIntersection(e, s) });
    else if (!miss || residual < miss.residual) miss = { e: e.slice() as Class6, residual, square: selfIntersection(e, s) };
  }
  found.sort((a, b) => norm(a.e) - norm(b.e) || a.residual - b.residual);
  const basis: FoundClass[] = [];
  for (const c of found) if (rankOfRows([...basis.map((b) => b.e), c.e]) > basis.length) basis.push(c);
  const gram = basis.map((a) => basis.map((b) => intersection(a.e, b.e, s)));
  const positive = basis.length > 0 && symmetricEigenvalues(gram)[0] > 1e-9;
  return { found, basis, rank: basis.length, gram, positive, nearestMiss: miss, orientation: s };
}
