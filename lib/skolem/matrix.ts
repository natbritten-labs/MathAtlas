/**
 * Matrix powers: the Skolem problem as a hyperplane question, the orbit problem, and mortality.
 *
 *  - Hyperplanes. For an integer matrix M, vector v and functional c, u(n) = c·Mⁿv satisfies the
 *    recurrence given by the characteristic polynomial of M (Cayley–Hamilton), so “does the orbit
 *    Mⁿv ever land on the hyperplane c·x = 0?” is a Skolem question, and every Skolem question has
 *    this form (take the companion matrix).
 *  - The orbit problem. Does Mⁿx = y for some n? Kannan and Lipton (STOC 1980; J. ACM 33, 1986)
 *    decided it in polynomial time. `decideOrbit` is a simpler procedure that is honest about where
 *    it applies: an eigenvalue λ of modulus other than 0 and 1 pins down the only candidate n, which
 *    is then checked exactly; when every eigenvalue is 0 or a root of unity the orbit is polynomial
 *    along arithmetic progressions and the equation is solved exactly; otherwise it says so.
 *  - Mortality. Is some product of matrices from a finite set the zero matrix? Undecidable for 3×3
 *    integer matrices (Paterson, 1970); claimed undecidable for 2×2 in a 2026 preprint (arXiv:2611.06562). `mortalitySearch` runs a breadth-first search.
 */
import { ONE, ZERO, log10Abs } from './bigint';
import { type Complex, C, cabs, cadd, cdiv, cmul, csub } from './complex';
import { coeffsOfMonic } from './degenerate';
import { charPolyOfMatrix } from './poly';
import { type Matrix, type Recurrence, identity, matMul, matPow, matVec, makeRecurrence } from './recurrence';
import { polyRoots } from './roots';

export const toMatrix = (rows: readonly (readonly number[])[]): Matrix => rows.map((r) => r.map((x) => BigInt(x)));
export const toVector = (v: readonly number[]): bigint[] => v.map((x) => BigInt(x));
const dot = (a: readonly bigint[], b: readonly bigint[]) => a.reduce((s, x, i) => s + x * b[i], ZERO);

/* ------------------------------------------------------------------ */
/* Hyperplanes                                                         */
/* ------------------------------------------------------------------ */

/** The orbit v, Mv, M²v, … (count vectors), exactly. */
export function orbit(M: Matrix, v: readonly bigint[], count: number): bigint[][] {
  const out: bigint[][] = [];
  let x = v.slice();
  for (let n = 0; n < count; n++) {
    out.push(x);
    x = matVec(M, x);
  }
  return out;
}

/**
 * The recurrence of u(n) = c·Mⁿv given by Cayley–Hamilton: the characteristic polynomial
 * xᵏ − a₁xᵏ⁻¹ − … − a_k of M gives Mᵏ = a₁Mᵏ⁻¹ + … + a_kI, so u(n + k) = a₁u(n + k − 1) + … + a_ku(n).
 */
export function orbitRecurrence(M: Matrix, v: readonly bigint[], c: readonly bigint[]): Recurrence {
  const coeffs = coeffsOfMonic(charPolyOfMatrix(M));
  const k = coeffs.length;
  const init = orbit(M, v, k).map((x) => dot(c, x));
  return makeRecurrence(coeffs, init);
}

/* ------------------------------------------------------------------ */
/* Eigenvectors, numerically                                           */
/* ------------------------------------------------------------------ */

/**
 * A basis of the null space of a complex square matrix, by Gaussian elimination with partial
 * pivoting and a relative tolerance.
 */
export function complexNullSpace(A: Complex[][], tol = 1e-8): Complex[][] {
  const n = A.length;
  const m = A[0]?.length ?? 0;
  const R = A.map((row) => row.map((z) => ({ ...z })));
  let scale = 0;
  for (const row of R) for (const z of row) scale = Math.max(scale, cabs(z));
  const eps = tol * Math.max(1, scale);
  const pivots: number[] = [];
  let r = 0;
  for (let col = 0; col < m && r < n; col++) {
    let piv = r;
    for (let i = r + 1; i < n; i++) if (cabs(R[i][col]) > cabs(R[piv][col])) piv = i;
    if (cabs(R[piv][col]) <= eps) continue;
    [R[r], R[piv]] = [R[piv], R[r]];
    const d = R[r][col];
    for (let j = col; j < m; j++) R[r][j] = cdiv(R[r][j], d);
    for (let i = 0; i < n; i++) {
      if (i === r) continue;
      const f = R[i][col];
      if (cabs(f) === 0) continue;
      for (let j = col; j < m; j++) R[i][j] = csub(R[i][j], cmul(f, R[r][j]));
    }
    pivots.push(col);
    r++;
  }
  const free = Array.from({ length: m }, (_, j) => j).filter((j) => !pivots.includes(j));
  return free.map((f) => {
    const v: Complex[] = Array.from({ length: m }, () => C(0));
    v[f] = C(1);
    pivots.forEach((pc, i) => {
      v[pc] = C(-R[i][f].re, -R[i][f].im);
    });
    return v;
  });
}

/** Left eigenvectors w (w·M = λw) of an integer matrix for the eigenvalue λ: the null space of (M − λI)ᵀ. */
export function leftEigenvectors(M: Matrix, lambda: Complex): Complex[][] {
  const k = M.length;
  const At: Complex[][] = Array.from({ length: k }, (_, i) =>
    Array.from({ length: k }, (_, j) => {
      const x = Number(M[j][i]);
      return i === j ? C(x - lambda.re, -lambda.im) : C(x);
    })
  );
  return complexNullSpace(At);
}

const cdotReal = (w: readonly Complex[], x: readonly bigint[]): Complex => w.reduce((s, z, i) => cadd(s, { re: z.re * Number(x[i]), im: z.im * Number(x[i]) }), C(0));

/* ------------------------------------------------------------------ */
/* The orbit problem                                                   */
/* ------------------------------------------------------------------ */

export type OrbitVerdict =
  | { status: 'reached'; n: number; method: OrbitMethod }
  | { status: 'never'; method: OrbitMethod; detail: string }
  | { status: 'undecided'; detail: string; searchedTo: number };

type OrbitMethod = 'search' | 'eigenvalue' | 'periodic' | 'polynomial';

const eq = (a: readonly bigint[], b: readonly bigint[]) => a.every((x, i) => x === b[i]);
const isZeroMatrix = (A: Matrix) => A.every((row) => row.every((x) => x === ZERO));
const matSub = (A: Matrix, B: Matrix): Matrix => A.map((row, i) => row.map((x, j) => x - B[i][j]));

/**
 * The equation Σ_{j<J} C(m, j)·d_j = y in a non-negative integer m, for integer vectors d_j: the
 * smallest solution, or null. With D = J − 1 the highest index with d_D ≠ 0, a coordinate i with
 * d_D[i] ≠ 0 gives a polynomial equation of degree D in m; its integer roots are bounded by Cauchy’s
 * bound on D!·(the polynomial), which has integer coefficients. Every m up to the bound is checked.
 */
export function solveNewtonForm(d: readonly bigint[][], y: readonly bigint[], cap = 2_000_000): { m: number | null; bound: number } | null {
  let D = d.length - 1;
  while (D >= 0 && d[D].every((x) => x === ZERO)) D--;
  const at = (m: number): bigint[] => {
    const out = y.map(() => ZERO);
    let binom = ONE; // C(m, j)
    for (let j = 0; j <= Math.max(D, 0); j++) {
      if (j > 0) binom = (binom * BigInt(m - j + 1)) / BigInt(j);
      for (let i = 0; i < out.length; i++) out[i] += binom * d[j][i];
    }
    return out;
  };
  if (D <= 0) return { m: eq(at(0), y) ? 0 : null, bound: 0 };
  const i = d[D].findIndex((x) => x !== ZERO);
  // D!·Σ_j C(m, j)·d_j[i] − D!·y[i] as a polynomial in m with integer coefficients.
  let fact = ONE;
  for (let j = 2; j <= D; j++) fact *= BigInt(j);
  const poly: bigint[] = new Array(D + 1).fill(ZERO);
  poly[0] -= fact * y[i];
  // Falling factorial m(m − 1)⋯(m − j + 1) coefficients, built up j by j.
  let falling: bigint[] = [ONE];
  let jFact = ONE;
  for (let j = 0; j <= D; j++) {
    if (j > 0) {
      const next: bigint[] = new Array(falling.length + 1).fill(ZERO);
      for (let t = 0; t < falling.length; t++) {
        next[t + 1] += falling[t];
        next[t] -= BigInt(j - 1) * falling[t];
      }
      falling = next;
      jFact *= BigInt(j);
    }
    const w = (fact / jFact) * d[j][i];
    for (let t = 0; t < falling.length; t++) poly[t] += w * falling[t];
  }
  // Fujiwara’s bound: every root has |m| ≤ 2·max_t |a_(D−t)/a_D|^(1/t) (with the constant term halved).
  const leadLog = log10Abs(poly[D]);
  let logBound = -Infinity;
  for (let t = 1; t <= D; t++) {
    const a = poly[D - t];
    if (a === ZERO) continue;
    const l = (log10Abs(a) - leadLog - (t === D ? Math.log10(2) : 0)) / t;
    if (l > logBound) logBound = l;
  }
  const real = logBound === -Infinity ? 0 : 2 * 10 ** logBound;
  if (!(real < cap)) return null;
  const bound = Math.ceil(real) + 1;
  for (let m = 0; m <= bound; m++) if (eq(at(m), y)) return { m, bound };
  return { m: null, bound };
}

/**
 * Decide whether Mⁿx = y for some n ≥ 0, for an integer matrix M and integer vectors x, y.
 *
 * 1. If some eigenvalue λ has 0 < |λ| ≠ 1 and a left eigenvector w with w·x ≠ 0, then w·y = λⁿ·w·x,
 *    so |λ|ⁿ = |w·y|/|w·x| fixes n. The candidate is computed in floating point and every integer
 *    within 2 of it is checked exactly; no other n can work.
 * 2. If every eigenvalue is 0 or a root of unity then for some L dividing 12 (the orders of roots of
 *    unity of degree at most 3 divide 4 or 6) and s ∈ {0, k}, (Mᴸ − I)ᵏMˢ = 0, checked exactly. For
 *    n = s + r + Lm the orbit is Σ_j C(m, j)(Mᴸ − I)ʲMˢ⁺ʳx, a polynomial in m, and the equation is
 *    solved exactly (`solveNewtonForm`).
 * 3. Otherwise the simple method does not apply, and only a bounded search is reported.
 */
export function decideOrbit(M: Matrix, x: readonly bigint[], y: readonly bigint[], { search = 200 }: { search?: number } = {}): OrbitVerdict {
  const k = M.length;
  // A short exact search first: it settles easy cases and catches small n.
  let cur = x.slice();
  for (let n = 0; n <= Math.min(search, 40); n++) {
    if (eq(cur, y)) return { status: 'reached', n, method: 'search' };
    cur = matVec(M, cur);
  }

  // 2. Every eigenvalue 0 or a root of unity.
  for (const L of [1, 2, 3, 4, 6, 12]) {
    const AL = matPow(M, L);
    const N = matSub(AL, identity(k));
    const Nk = matPow(N, k);
    for (const s of [0, k]) {
      if (!isZeroMatrix(matMul(Nk, matPow(M, s)))) continue;
      for (let n = 0; n < s; n++) if (eq(orbit(M, x, n + 1)[n], y)) return { status: 'reached', n, method: 'periodic' };
      let best: number | null = null;
      let z = matVec(matPow(M, s), x);
      for (let r = 0; r < L; r++) {
        // d_j = (Mᴸ − I)ʲ z
        const d: bigint[][] = [];
        let v = z.slice();
        for (let j = 0; j < k; j++) {
          d.push(v);
          v = matVec(N, v);
        }
        const sol = solveNewtonForm(d, y);
        if (sol === null) return { status: 'undecided', detail: 'the polynomial equation has too large a root bound', searchedTo: 40 };
        if (sol.m !== null) {
          const n = s + r + L * sol.m;
          if (best === null || n < best) best = n;
        }
        z = matVec(M, z);
      }
      const polynomial = !isZeroMatrix(N);
      if (best !== null) return { status: 'reached', n: best, method: polynomial ? 'polynomial' : 'periodic' };
      return {
        status: 'never',
        method: polynomial ? 'polynomial' : 'periodic',
        detail: polynomial
          ? `every eigenvalue is 0 or a root of unity, so ${L === 1 ? 'the orbit is a polynomial in n' : `along each progression n ≡ r (mod ${L}) the orbit is a polynomial in n`}, and no value equals y`
          : `M${L === 1 ? '' : sup(L)} acts as the identity on the orbit${s ? ` from n = ${s}` : ''}, so the orbit is periodic, and y is not on it`,
      };
    }
  }

  // 1. An eigenvalue of modulus other than 0 and 1.
  const roots = polyRoots(charPolyOfMatrix(M));
  let xNorm = 0;
  for (const t of x) xNorm = Math.max(xNorm, Math.abs(Number(t)));
  for (const root of roots) {
    const mod = root.modulus;
    if (mod === 0 || Math.abs(mod - 1) < 1e-9) continue;
    const ws = leftEigenvectors(M, root.z);
    let best: { w: Complex[]; wx: number } | null = null;
    for (const w of ws) {
      const wNorm = Math.max(...w.map(cabs));
      const wx = cabs(cdotReal(w, x)) / (wNorm || 1);
      if (wx > 1e-7 * Math.max(1, xNorm) && (!best || wx > best.wx)) best = { w, wx: cabs(cdotReal(w, x)) };
    }
    if (!best) continue;
    const wy = cabs(cdotReal(best.w, y));
    if (wy === 0) continue;
    const nStar = Math.log(wy / best.wx) / Math.log(mod);
    if (!Number.isFinite(nStar)) continue;
    const lo = Math.max(0, Math.floor(nStar) - 2);
    const hi = Math.floor(nStar) + 2;
    if (hi < 0) return { status: 'never', method: 'eigenvalue', detail: eigenDetail(root.z, nStar) };
    if (lo > 100_000) return { status: 'undecided', detail: `the only candidate is n ≈ ${Math.round(nStar).toLocaleString('en-US')}, too large to check here`, searchedTo: 40 };
    let v = matVec(matPow(M, lo), x);
    for (let n = lo; n <= hi; n++) {
      if (eq(v, y)) return { status: 'reached', n, method: 'eigenvalue' };
      v = matVec(M, v);
    }
    return { status: 'never', method: 'eigenvalue', detail: eigenDetail(root.z, nStar) };
  }

  // 3. Neither applies: report a bounded search.
  cur = x.slice();
  for (let n = 0; n <= search; n++) {
    if (eq(cur, y)) return { status: 'reached', n, method: 'search' };
    cur = matVec(M, cur);
  }
  return {
    status: 'undecided',
    detail: 'every eigenvalue that sees x has modulus 1 without being a root of unity, so neither simple argument applies',
    searchedTo: search,
  };
}

function eigenDetail(z: Complex, nStar: number): string {
  const r = Math.hypot(z.re, z.im);
  const lam = Math.abs(z.im) < 1e-12 ? fmt(z.re) : `${fmt(z.re)} ${z.im < 0 ? '−' : '+'} ${fmt(Math.abs(z.im))}i`;
  return `the eigenvalue λ = ${lam} (|λ| = ${fmt(r)}) forces |λ|ⁿ = |w·y|/|w·x|, so n ≈ ${nStar.toFixed(3)}; no integer near it works`;
}

const fmt = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(3)).replace('-', '−');
const sup = (n: number) =>
  String(n)
    .split('')
    .map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)])
    .join('');

/* ------------------------------------------------------------------ */
/* Mortality                                                           */
/* ------------------------------------------------------------------ */

interface MortalityLevel {
  length: number;
  /** Distinct products of this length not seen at any shorter length. */
  fresh: number;
  /** All words of this length: (number of matrices)^length. */
  words: number;
}

export interface MortalityResult {
  levels: MortalityLevel[];
  /** A shortest word whose product is zero, as indices into the set, applied left to right. */
  zeroWord: number[] | null;
  /** True when the frontier had to be cut, so lengths beyond the cut were not fully explored. */
  capped: boolean;
  /** True when the search ran out of new products: every product has been seen, so none is zero. */
  exhausted: boolean;
  /** True when every matrix has nonzero determinant, which proves no product is zero. */
  allInvertible: boolean;
  distinct: number;
}

const keyOf = (A: Matrix) => A.map((r) => r.join(',')).join(';');

function det(A: Matrix): bigint {
  const n = A.length;
  if (n === 1) return A[0][0];
  if (n === 2) return A[0][0] * A[1][1] - A[0][1] * A[1][0];
  let s = ZERO;
  for (let j = 0; j < n; j++) {
    const minor = A.slice(1).map((row) => row.filter((_, c) => c !== j));
    const term = A[0][j] * det(minor);
    s += j % 2 === 0 ? term : -term;
  }
  return s;
}

/**
 * Breadth-first search over products A_{i₁}A_{i₂}⋯A_{i_L} for L up to `maxLength`, keeping one word
 * per distinct product (a product seen at a shorter length is not extended again: anything it leads
 * to was reached sooner). Stops at the first zero product, which is then a shortest one. The
 * frontier is capped so the search stays finite in the browser.
 */
export function mortalitySearch(mats: readonly Matrix[], maxLength: number, frontierCap = 20000): MortalityResult {
  const allInvertible = mats.every((A) => det(A) !== ZERO);
  const seen = new Set<string>();
  const levels: MortalityLevel[] = [];
  let frontier: { A: Matrix; word: number[] }[] = [];
  let capped = false;
  for (let i = 0; i < mats.length; i++) {
    const key = keyOf(mats[i]);
    if (seen.has(key)) continue;
    seen.add(key);
    frontier.push({ A: mats[i], word: [i] });
  }
  levels.push({ length: 1, fresh: frontier.length, words: mats.length });
  const zeroIn = (f: typeof frontier) => f.find((e) => isZeroMatrix(e.A));
  let hit = zeroIn(frontier);
  for (let L = 2; L <= maxLength && !hit && frontier.length; L++) {
    const next: typeof frontier = [];
    outer: for (const e of frontier) {
      for (let i = 0; i < mats.length; i++) {
        const P = matMul(e.A, mats[i]);
        const key = keyOf(P);
        if (seen.has(key)) continue;
        seen.add(key);
        next.push({ A: P, word: [...e.word, i] });
        if (next.length >= frontierCap) {
          capped = true;
          break outer;
        }
      }
    }
    levels.push({ length: L, fresh: next.length, words: mats.length ** L });
    frontier = next;
    hit = zeroIn(frontier);
  }
  return {
    levels,
    zeroWord: hit ? hit.word : null,
    capped,
    exhausted: !hit && !capped && frontier.length === 0,
    allInvertible,
    distinct: seen.size,
  };
}
