/**
 * Maynard's variational problem (Maynard, “Small gaps between primes”, Annals of Mathematics 181,
 * 2015; Polymath8b, Research in the Mathematical Sciences 1, 2014).
 *
 * For a symmetric function F on the simplex R_k = {t ∈ [0, ∞)^k : t₁ + … + t_k ≤ 1}, put
 *
 *     I(F) = ∫ F²,      J(F) = ∫ (∫₀^{1 − t₁ − … − t_{k−1}} F dt_k)² dt₁ … dt_{k−1},
 *
 * and M_k = sup k J(F) / I(F). If the primes have level of distribution θ and M_k > 2m/θ, then every
 * admissible k-tuple has infinitely many translates holding m + 1 primes (DHL[k, m + 1]). With
 * Bombieri–Vinogradov (θ just below 1/2) and m = 1 that needs M_k > 4; with Elliott–Halberstam
 * (θ near 1), M_k > 2.
 *
 * We take F in the span of (1 − P₁)^c · m_λ(t), where P₁ = t₁ + … + t_k and m_λ is the monomial
 * symmetric polynomial of a partition λ with no part equal to 1 (P₁ is already covered). Both
 * quadratic forms are then exact, from ∫_{R_k} (1 − P₁)^c t^α = c! ∏ α_i! / (k + c + |α|)!, and the
 * best F is the top generalised eigenvector of (kJ, I). Every value found is a lower bound for M_k.
 */

export interface Term {
  /** Power of (1 − P₁). */
  c: number;
  /** Exponents of t₁ … t_k. */
  alpha: number[];
  coef: number;
}

export interface BasisFunction {
  c: number;
  lambda: number[];
  terms: Term[];
}

const FACT: number[] = [1];
function fact(n: number): number {
  while (FACT.length <= n) FACT.push(FACT[FACT.length - 1] * FACT.length);
  return FACT[n];
}

/** Partitions of n into parts ≥ 2, with at most `maxParts` parts, largest first. */
export function partitionsNoOnes(n: number, maxParts: number, maxPart = n): number[][] {
  if (n === 0) return [[]];
  if (maxParts === 0) return [];
  const out: number[][] = [];
  for (let first = Math.min(n, maxPart); first >= 2; first--) {
    for (const rest of partitionsNoOnes(n - first, maxParts - 1, first)) out.push([first, ...rest]);
  }
  return out;
}

/** The distinct exponent vectors of m_λ in k variables. */
function monomials(lambda: number[], k: number): number[][] {
  const padded = [...lambda, ...new Array(Math.max(0, k - lambda.length)).fill(0)].sort((a, b) => b - a);
  const out: number[][] = [];
  const used = new Array(k).fill(false);
  const cur: number[] = [];
  const rec = () => {
    if (cur.length === k) {
      out.push(cur.slice());
      return;
    }
    let last = -1;
    for (let i = 0; i < k; i++) {
      if (used[i] || padded[i] === last) continue;
      last = padded[i];
      used[i] = true;
      cur.push(padded[i]);
      rec();
      cur.pop();
      used[i] = false;
    }
  };
  rec();
  return out;
}

/** All basis functions (1 − P₁)^c m_λ with c + |λ| ≤ degree. */
export function buildBasis(k: number, degree: number): BasisFunction[] {
  const out: BasisFunction[] = [];
  for (let d = 0; d <= degree; d++) {
    for (const lambda of partitionsNoOnes(d, k)) {
      for (let c = 0; c + d <= degree; c++) {
        out.push({ c, lambda, terms: monomials(lambda, k).map((alpha) => ({ c, alpha, coef: 1 })) });
      }
    }
  }
  return out;
}

function simplexIntegral(c: number, alpha: number[], dim: number): number {
  let num = fact(c);
  let s = c;
  for (const a of alpha) {
    num *= fact(a);
    s += a;
  }
  return num / fact(dim + s);
}

/** Integrate a term over t_k: (1 − P₁)^c t^α ↦ coefficient · (1 − P')^{c + α_k + 1} t'^{α'}. */
function integrateLast(t: Term): Term {
  const ak = t.alpha[t.alpha.length - 1];
  return {
    c: t.c + ak + 1,
    alpha: t.alpha.slice(0, -1),
    coef: (t.coef * fact(t.c) * fact(ak)) / fact(t.c + ak + 1),
  };
}

export interface Matrices {
  I: number[][];
  J: number[][];
}

export function quadraticForms(basis: BasisFunction[], k: number): Matrices {
  const n = basis.length;
  const I = Array.from({ length: n }, () => new Array(n).fill(0));
  const J = Array.from({ length: n }, () => new Array(n).fill(0));
  const reduced = basis.map((b) => b.terms.map(integrateLast));
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      let si = 0;
      for (const a of basis[i].terms) {
        for (const b of basis[j].terms) {
          si += a.coef * b.coef * simplexIntegral(a.c + b.c, a.alpha.map((x, l) => x + b.alpha[l]), k);
        }
      }
      let sj = 0;
      for (const a of reduced[i]) {
        for (const b of reduced[j]) {
          sj += a.coef * b.coef * simplexIntegral(a.c + b.c, a.alpha.map((x, l) => x + b.alpha[l]), k - 1);
        }
      }
      I[i][j] = I[j][i] = si;
      J[i][j] = J[j][i] = sj;
    }
  }
  return { I, J };
}

/** Eigenvalues and eigenvectors (as columns of V) of a symmetric matrix, by the cyclic Jacobi method. */
function eigen(A0: number[][]): { values: number[]; vectors: number[][] } {
  const n = A0.length;
  const A = A0.map((r) => r.slice());
  const V: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p][q] * A[p][q];
    if (off < 1e-26) break;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-300) continue;
        const theta = (A[q][q] - A[p][p]) / (2 * A[p][q]);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let r = 0; r < n; r++) {
          const arp = A[r][p];
          const arq = A[r][q];
          A[r][p] = c * arp - s * arq;
          A[r][q] = s * arp + c * arq;
        }
        for (let r = 0; r < n; r++) {
          const apr = A[p][r];
          const aqr = A[q][r];
          A[p][r] = c * apr - s * aqr;
          A[q][r] = s * apr + c * aqr;
        }
        for (let r = 0; r < n; r++) {
          const vrp = V[r][p];
          const vrq = V[r][q];
          V[r][p] = c * vrp - s * vrq;
          V[r][q] = s * vrp + c * vrq;
        }
      }
    }
  }
  return { values: A.map((r, i) => r[i]), vectors: V };
}

function topEigen(A: number[][]): { value: number; vector: number[] } {
  const { values, vectors } = eigen(A);
  let best = 0;
  for (let i = 1; i < values.length; i++) if (values[i] > values[best]) best = i;
  return { value: values[best], vector: vectors.map((r) => r[best]) };
}

export interface MkResult {
  k: number;
  degree: number;
  /** Number of basis functions used. */
  size: number;
  /** The lower bound k J(F) / I(F) for the best F in the span. */
  value: number;
  /** Coefficients of the best F in the basis (normalised so I(F) = 1). */
  coefficients: number[];
  basis: BasisFunction[];
}

/** The largest k the live optimiser takes. */
export const MAX_K = 6;

/** The largest degree for each k that keeps one optimisation under about a tenth of a second. */
export function maxDegree(k: number): number {
  return k <= 3 ? 10 : k <= 5 ? 8 : 7;
}

/** The best lower bound for M_k from polynomials of the given degree. */
export function optimiseMk(kIn: number, degreeIn: number): MkResult {
  const k = Math.max(2, Math.min(MAX_K, Math.round(kIn)));
  const degree = Math.max(0, Math.min(maxDegree(k), Math.round(degreeIn)));
  const basis = buildBasis(k, degree);
  const { I, J } = quadraticForms(basis, k);
  // Rescale to unit diagonal for conditioning.
  const n = basis.length;
  const d = I.map((r, i) => 1 / Math.sqrt(r[i]));
  const Is = I.map((r, i) => r.map((v, j) => v * d[i] * d[j]));
  const Js = J.map((r, i) => r.map((v, j) => k * v * d[i] * d[j]));
  // Diagonalise I and keep only the well-conditioned directions: high-degree bases are nearly dependent.
  const { values: lam, vectors: Q } = eigen(Is);
  const top = Math.max(...lam);
  const keep = lam.map((v, i) => (v > top * 1e-11 ? i : -1)).filter((i) => i >= 0);
  const size = keep.length;
  // W = Q_keep Λ^{-1/2}: columns are I-orthonormal directions.
  const W = Array.from({ length: n }, (_, r) => keep.map((i) => Q[r][i] / Math.sqrt(lam[i])));
  const JW = Js.map((row) => keep.map((_, c) => row.reduce((acc, v, m) => acc + v * W[m][c], 0)));
  const C = keep.map((_, a) => keep.map((__, c) => W.reduce((acc, row, m) => acc + row[a] * JW[m][c], 0)));
  const Csym = C.map((r, i) => r.map((v, j) => (v + C[j][i]) / 2));
  const { value, vector } = topEigen(Csym);
  const coefficients = new Array(n).fill(0);
  for (let r = 0; r < n; r++) coefficients[r] = W[r].reduce((acc, w, c) => acc + w * vector[c], 0) * d[r];
  return { k, degree, size, value, coefficients, basis };
}

/** Evaluate the optimised F at a point t of the simplex. */
export function evaluateF(res: MkResult, t: number[]): number {
  const P1 = t.reduce((a, b) => a + b, 0);
  if (P1 > 1 + 1e-12 || t.some((x) => x < 0)) return 0;
  let s = 0;
  res.basis.forEach((b, i) => {
    if (!res.coefficients[i]) return;
    let m = 0;
    for (const term of b.terms) {
      let p = 1;
      term.alpha.forEach((a, l) => (p *= t[l] ** a));
      m += p;
    }
    s += res.coefficients[i] * (1 - P1) ** b.c * m;
  });
  return s;
}

/** M_2 exactly: 1 / (1 − W(1/e)) with W the Lambert function (Polymath8b, Corollary 6.3). */
export function exactM2(): number {
  // Solve w e^w = 1/e by Newton.
  let w = 0.3;
  for (let i = 0; i < 50; i++) w -= (w * Math.exp(w) - Math.exp(-1)) / (Math.exp(w) * (1 + w));
  return 1 / (1 - w);
}

/** The upper bound M_k ≤ k/(k − 1) · log k (Polymath8b). */
export function mkUpperBound(k: number): number {
  return k > 1 ? (k / (k - 1)) * Math.log(k) : Number.NaN;
}

/**
 * Lower bounds for M_k from Polymath8b's table (arXiv 1407.4897, Section 7, read 8 December 2026),
 * with the matching upper bounds k/(k − 1) log k.
 */
export const POLYMATH_MK: readonly { k: number; lower: number }[] = [
  { k: 2, lower: 1.38593 },
  { k: 3, lower: 1.64644 },
  { k: 4, lower: 1.8454 },
  { k: 5, lower: 2.00714 },
  { k: 10, lower: 2.54547 },
  { k: 20, lower: 3.12756 },
  { k: 30, lower: 3.48313 },
  { k: 40, lower: 3.73919 },
  { k: 50, lower: 3.93586 },
  { k: 53, lower: 3.98621 },
  { k: 54, lower: 4.00223 },
  { k: 60, lower: 4.09101 },
  { k: 100, lower: 4.46424 },
];
