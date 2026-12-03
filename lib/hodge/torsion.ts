/**
 * Torsion: holes that integrals cannot see.
 *
 * 1. The Smith normal form of a small integer matrix A: unimodular U and V with U·A·V = D diagonal,
 *    d₁ | d₂ | … ≥ 0, found by row and column operations that are recorded step by step.
 *
 * 2. Cell complexes from a square with its edges glued in pairs (one 2-cell, the edge labels as 1-cells,
 *    the classes of corners as 0-cells), with boundary matrices ∂₂ (edges × face) and ∂₁ (vertices ×
 *    edges), and their homology Hₖ = ker ∂ₖ / im ∂ₖ₊₁ ≅ ℤʳ ⊕ ℤ/d₁ ⊕ … read off the Smith forms: the sphere,
 *    the torus, the Klein bottle (H₁ = ℤ ⊕ ℤ/2) and the projective plane (H₁ = ℤ/2).
 *
 * 3. The order of a loop's class (the least k with k·loop a boundary, or Infinity), exactly, and the
 *    closed 1-cochains (real "flows" ω with ω∘∂₂ = 0), whose integral round a class of finite order is 0.
 *
 * 4. Kollár's divisibility condition for curves on a very general hypersurface of degree d in ℙ⁴.
 */

/** An integer matrix as rows. */
export type IntMat = number[][];

const zeros = (m: number, n: number): IntMat => Array.from({ length: m }, () => new Array<number>(n).fill(0));
const identity = (n: number): IntMat => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
/** A copy with −0 written as 0. */
const copy = (a: IntMat): IntMat => a.map((r) => r.map((x) => x || 0));

/** The product of two integer matrices with the given inner size (so empty matrices multiply correctly). */
export function matMul(a: IntMat, b: IntMat, inner: number, cols: number): IntMat {
  const out = zeros(a.length, cols);
  for (let i = 0; i < a.length; i++)
    for (let k = 0; k < inner; k++) {
      const x = a[i][k];
      if (x === 0) continue;
      for (let j = 0; j < cols; j++) out[i][j] += x * b[k][j];
    }
  return out;
}

function transpose(a: IntMat, rows: number, cols: number): IntMat {
  return Array.from({ length: cols }, (_, j) => Array.from({ length: rows }, (_, i) => a[i][j]));
}

export function gcdInt(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

const SUB: Record<string, string> = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
const sub = (n: number) => String(n).split('').map((c) => SUB[c]).join('');

/** One recorded step of the reduction: the matrix after it, what was done, and the pivot being worked on. */
interface SnfStep {
  matrix: IntMat;
  text: string;
  pivot: number | null;
}

export interface SmithForm {
  /** U·A·V = D, D diagonal with d₁ | d₂ | … and nonnegative entries. */
  D: IntMat;
  U: IntMat;
  V: IntMat;
  /** The nonzero diagonal entries d₁, …, dᵣ. */
  invariants: number[];
  rank: number;
  rows: number;
  cols: number;
  /** The matrix after each operation, starting with A itself. */
  steps: SnfStep[];
}

/**
 * The Smith normal form of an m × n integer matrix (m = rows, n = cols, given so that matrices with no
 * rows or no columns work). Row operations are applied to U and column operations to V, so U·A·V = D.
 */
export function smithNormalForm(A: IntMat, rows = A.length, cols = A[0]?.length ?? 0): SmithForm {
  const a = rows > 0 && cols > 0 ? copy(A) : zeros(rows, cols);
  const U = identity(rows);
  const V = identity(cols);
  const steps: SnfStep[] = [{ matrix: copy(a), text: 'Start', pivot: null }];
  const record = (text: string, pivot: number) => steps.push({ matrix: copy(a), text, pivot });

  const swapRows = (i: number, j: number, t: number) => {
    [a[i], a[j]] = [a[j], a[i]];
    [U[i], U[j]] = [U[j], U[i]];
    record(`Swap rows R${sub(i + 1)} ↔ R${sub(j + 1)}`, t);
  };
  const swapCols = (i: number, j: number, t: number) => {
    for (const M of [a]) for (const r of M) [r[i], r[j]] = [r[j], r[i]];
    for (const r of V) [r[i], r[j]] = [r[j], r[i]];
    record(`Swap columns C${sub(i + 1)} ↔ C${sub(j + 1)}`, t);
  };
  const addRow = (target: number, source: number, k: number, t: number) => {
    for (let j = 0; j < cols; j++) a[target][j] += k * a[source][j];
    for (let j = 0; j < rows; j++) U[target][j] += k * U[source][j];
    record(`R${sub(target + 1)} → R${sub(target + 1)} ${k < 0 ? '−' : '+'} ${Math.abs(k) === 1 ? '' : Math.abs(k) + '·'}R${sub(source + 1)}`, t);
  };
  const addCol = (target: number, source: number, k: number, t: number) => {
    for (let i = 0; i < rows; i++) a[i][target] += k * a[i][source];
    for (let i = 0; i < cols; i++) V[i][target] += k * V[i][source];
    record(`C${sub(target + 1)} → C${sub(target + 1)} ${k < 0 ? '−' : '+'} ${Math.abs(k) === 1 ? '' : Math.abs(k) + '·'}C${sub(source + 1)}`, t);
  };

  const size = Math.min(rows, cols);
  let t = 0;
  for (; t < size; t++) {
    // The smallest nonzero entry in the lower-right block goes to (t, t).
    let best: [number, number] | null = null;
    for (let i = t; i < rows; i++)
      for (let j = t; j < cols; j++)
        if (a[i][j] !== 0 && (!best || Math.abs(a[i][j]) < Math.abs(a[best[0]][best[1]]))) best = [i, j];
    if (!best) break;
    if (best[0] !== t) swapRows(t, best[0], t);
    if (best[1] !== t) swapCols(t, best[1], t);

    for (let guard = 0; guard < 1000; guard++) {
      let changed = false;
      for (let i = t + 1; i < rows; i++)
        if (a[i][t] !== 0) {
          const q = Math.trunc(a[i][t] / a[t][t]);
          if (q !== 0) addRow(i, t, -q, t);
        }
      for (let j = t + 1; j < cols; j++)
        if (a[t][j] !== 0) {
          const q = Math.trunc(a[t][j] / a[t][t]);
          if (q !== 0) addCol(j, t, -q, t);
        }
      // A remainder smaller than the pivot becomes the new pivot.
      let small: [number, number] | null = null;
      for (let i = t + 1; i < rows; i++) if (a[i][t] !== 0 && (!small || Math.abs(a[i][t]) < Math.abs(a[small[0]][small[1]]))) small = [i, t];
      for (let j = t + 1; j < cols; j++) if (a[t][j] !== 0 && (!small || Math.abs(a[t][j]) < Math.abs(a[small[0]][small[1]]))) small = [t, j];
      if (small) {
        if (small[0] !== t) swapRows(t, small[0], t);
        else swapCols(t, small[1], t);
        changed = true;
      } else {
        // Row and column are clear; the pivot must divide everything below and to the right.
        let bad = -1;
        for (let i = t + 1; i < rows && bad < 0; i++) for (let j = t + 1; j < cols; j++) if (a[i][j] % a[t][t] !== 0) { bad = i; break; }
        if (bad >= 0) {
          addRow(t, bad, 1, t);
          changed = true;
        }
      }
      if (!changed) break;
    }
    if (a[t][t] < 0) {
      for (let j = 0; j < cols; j++) a[t][j] = -a[t][j];
      for (let j = 0; j < rows; j++) U[t][j] = -U[t][j];
      record(`R${sub(t + 1)} → −R${sub(t + 1)}`, t);
    }
  }
  const invariants: number[] = [];
  for (let i = 0; i < size; i++) if (a[i][i] !== 0) invariants.push(a[i][i]);
  return { D: copy(a), U: copy(U), V: copy(V), invariants, rank: invariants.length, rows, cols, steps };
}

// ---------------------------------------------------------------- squares with glued edges

/** One side of the square: its label and whether its arrow points along the anticlockwise boundary. */
export interface SquareSide {
  label: string;
  forward: boolean;
}

export type SurfaceId = 'sphere' | 'torus' | 'klein' | 'projective';

export interface SquareSurface {
  id: SurfaceId;
  name: string;
  /** Bottom, right, top, left: the boundary read anticlockwise from the bottom-left corner. */
  sides: [SquareSide, SquareSide, SquareSide, SquareSide];
  /** The boundary word, e.g. "a b a⁻¹ b⁻¹". */
  word: string;
}

const side = (label: string, forward = true): SquareSide => ({ label, forward });

export const SURFACES: Record<SurfaceId, SquareSurface> = {
  sphere: { id: 'sphere', name: 'Sphere', sides: [side('a'), side('b'), side('b', false), side('a', false)], word: 'a b b⁻¹ a⁻¹' },
  torus: { id: 'torus', name: 'Torus', sides: [side('a'), side('b'), side('a', false), side('b', false)], word: 'a b a⁻¹ b⁻¹' },
  klein: { id: 'klein', name: 'Klein bottle', sides: [side('a'), side('b'), side('a', false), side('b')], word: 'a b a⁻¹ b' },
  projective: { id: 'projective', name: 'Projective plane', sides: [side('a'), side('b'), side('a'), side('b')], word: 'a b a b' },
};

export interface CellComplex {
  vertices: number;
  edges: string[];
  /** ∂₁: vertices × edges, an edge goes to (its end) − (its start). */
  d1: IntMat;
  /** ∂₂: edges × 1, the face goes to its boundary word. */
  d2: IntMat;
  /** Which vertex each corner (bottom-left, bottom-right, top-right, top-left) becomes. */
  cornerVertex: number[];
  /** For each edge label, the corners its arrow starts and ends at (one of the sides carrying it). */
  edgeEnds: [number, number][];
}

/** The cell complex of a square whose sides are glued as `sides` says. */
export function squareComplex(sides: readonly SquareSide[]): CellComplex {
  const parent = [0, 1, 2, 3];
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const union = (x: number, y: number) => {
    parent[find(x)] = find(y);
  };
  const edges: string[] = [];
  const ends = new Map<string, [number, number]>();
  sides.forEach((s, k) => {
    const from = s.forward ? k : (k + 1) % 4;
    const to = s.forward ? (k + 1) % 4 : k;
    const seen = ends.get(s.label);
    if (seen) {
      union(seen[0], from);
      union(seen[1], to);
    } else {
      ends.set(s.label, [from, to]);
      edges.push(s.label);
    }
  });
  const roots: number[] = [];
  const cornerVertex = [0, 1, 2, 3].map((c) => {
    const r = find(c);
    let i = roots.indexOf(r);
    if (i < 0) i = roots.push(r) - 1;
    return i;
  });
  const V = roots.length;
  const d1 = zeros(V, edges.length);
  edges.forEach((label, j) => {
    const [from, to] = ends.get(label)!;
    d1[cornerVertex[to]][j] += 1;
    d1[cornerVertex[from]][j] -= 1;
  });
  const d2 = zeros(edges.length, 1);
  sides.forEach((s) => {
    d2[edges.indexOf(s.label)][0] += s.forward ? 1 : -1;
  });
  return { vertices: V, edges, d1, d2, cornerVertex, edgeEnds: edges.map((l) => ends.get(l)!) };
}

/** A finitely generated abelian group ℤ^free ⊕ ℤ/t₁ ⊕ ℤ/t₂ ⊕ … */
export interface Group {
  free: number;
  torsion: number[];
}

const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };

/** "ℤ² ⊕ ℤ/2", or "0" for the trivial group. */
export function formatGroup(g: Group): string {
  const parts: string[] = [];
  if (g.free === 1) parts.push('ℤ');
  else if (g.free > 1) parts.push('ℤ' + String(g.free).split('').map((c) => SUP[c]).join(''));
  for (const t of g.torsion) parts.push(`ℤ/${t}`);
  return parts.length ? parts.join(' ⊕ ') : '0';
}

export interface SquareHomology {
  complex: CellComplex;
  smith1: SmithForm;
  smith2: SmithForm;
  /** H₀, H₁, H₂ with integer coefficients. */
  groups: [Group, Group, Group];
}

/** The integer homology of a square with glued sides, from the Smith forms of ∂₁ and ∂₂. */
export function squareHomology(sides: readonly SquareSide[]): SquareHomology {
  const complex = squareComplex(sides);
  const E = complex.edges.length;
  const smith1 = smithNormalForm(complex.d1, complex.vertices, E);
  const smith2 = smithNormalForm(complex.d2, E, 1);
  const r1 = smith1.rank;
  const r2 = smith2.rank;
  const H0: Group = { free: complex.vertices - r1, torsion: smith1.invariants.filter((d) => d > 1) };
  const H1: Group = { free: E - r1 - r2, torsion: smith2.invariants.filter((d) => d > 1) };
  const H2: Group = { free: 1 - r2, torsion: [] };
  return { complex, smith1, smith2, groups: [H0, H1, H2] };
}

/** The real Betti numbers by floating-point elimination, independent of the Smith forms: torsion is invisible here. */
export function realBettiNumbers(complex: CellComplex): [number, number, number] {
  const rank = (rows: number[][]) => {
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
  };
  const E = complex.edges.length;
  const r1 = rank(complex.d1);
  const r2 = rank(complex.d2);
  return [complex.vertices - r1, E - r1 - r2, 1 - r2];
}

/** ∂₁ applied to a 1-chain (integer coefficients on the edges). */
function boundaryOfChain(complex: CellComplex, chain: readonly number[]): number[] {
  return complex.d1.map((row) => row.reduce((s, x, j) => s + x * chain[j], 0));
}

/**
 * The order of the class of a closed 1-chain in H₁: 1 if it is a boundary, k if k is the least
 * multiple that bounds, Infinity if none does. Null if the chain is not closed.
 * Exact: with U·∂₂·V = D, c bounds over ℚ iff (U c)ᵢ = 0 past the rank, and then the order is the
 * least common multiple of dᵢ / gcd(dᵢ, (U c)ᵢ).
 */
export function classOrder(complex: CellComplex, chain: readonly number[]): number | null {
  if (boundaryOfChain(complex, chain).some((x) => x !== 0)) return null;
  const E = complex.edges.length;
  const { U, invariants, rank } = smithNormalForm(complex.d2, E, 1);
  const y = U.map((row) => row.reduce((s, x, j) => s + x * chain[j], 0));
  for (let i = rank; i < E; i++) if (y[i] !== 0) return Infinity;
  let order = 1;
  for (let i = 0; i < rank; i++) {
    const need = invariants[i] / gcdInt(invariants[i], y[i]);
    order = (order * need) / gcdInt(order, need);
  }
  return order;
}

/**
 * Integer solution x of A·x = b (A is rows × cols), or null if there is none.
 * With U·A·V = D: D·(V⁻¹x) = U·b, solvable iff each (U b)ᵢ is divisible by dᵢ and is 0 past the rank.
 */
export function solveInteger(A: IntMat, b: readonly number[], rows = A.length, cols = A[0]?.length ?? 0): number[] | null {
  const { U, V, D, rank } = smithNormalForm(A, rows, cols);
  const y = U.map((row) => row.reduce((s, x, j) => s + x * b[j], 0));
  const z = new Array<number>(cols).fill(0);
  for (let i = 0; i < rows; i++) {
    if (i < rank) {
      if (y[i] % D[i][i] !== 0) return null;
      z[i] = y[i] / D[i][i];
    } else if (y[i] !== 0) return null;
  }
  return V.map((row) => row.reduce((s, x, j) => s + x * z[j], 0));
}

/**
 * An integer basis of the closed 1-cochains: integer weights ω on the edges with ω(∂₂ face) = 0.
 * These are the columns of V past the rank in the Smith form of ∂₂ᵀ.
 */
export function closedCochainBasis(complex: CellComplex): number[][] {
  const E = complex.edges.length;
  const T = transpose(complex.d2, E, 1);
  const { V, rank } = smithNormalForm(T, 1, E);
  const basis: number[][] = [];
  for (let j = rank; j < E; j++) basis.push(V.map((row) => row[j]));
  return basis;
}

/** The coboundary δf of a function on the vertices: the 1-cochain (δf)(edge) = f(end) − f(start). An exact flow. */
export function coboundary(complex: CellComplex, f: readonly number[]): number[] {
  return complex.edges.map((_, j) => complex.d1.reduce((s, row, v) => s + row[j] * f[v], 0));
}

/** The integral of a 1-cochain over a 1-chain: the sum of weight × coefficient over the edges. */
export function pairCochain(omega: readonly number[], chain: readonly number[]): number {
  return omega.reduce((s, w, j) => s + w * chain[j], 0);
}

// ---------------------------------------------------------------- Kollár's degrees

/** The prime factorisation of a positive integer as [prime, exponent] pairs, smallest prime first. */
export function primeFactors(n: number): [number, number][] {
  if (!Number.isInteger(n) || n < 1) return [];
  const out: [number, number][] = [];
  let m = n;
  for (let p = 2; p * p <= m; p++) {
    let e = 0;
    while (m % p === 0) {
      m /= p;
      e++;
    }
    if (e) out.push([p, e]);
  }
  if (m > 1) out.push([m, 1]);
  return out;
}

/** "2³ · 5³", or "1". */
export function formatFactorisation(n: number): string {
  const f = primeFactors(n);
  if (!f.length) return String(n);
  return f.map(([p, e]) => (e === 1 ? `${p}` : `${p}${String(e).split('').map((c) => SUP[c]).join('')}`)).join(' · ');
}

/**
 * Kollár's condition for degree d: the primes p coprime to 6 (so p ≥ 5) with p³ dividing d. For a very
 * general hypersurface of degree d in ℙ⁴, every curve then has degree divisible by each such p, and so
 * by their product, the `modulus`. Null when there is no such prime and the theorem says nothing.
 */
export function kollarCondition(d: number): { primes: number[]; modulus: number } | null {
  const primes = primeFactors(d)
    .filter(([p, e]) => p >= 5 && e >= 3)
    .map(([p]) => p);
  if (!primes.length) return null;
  return { primes, modulus: primes.reduce((a, b) => a * b, 1) };
}

/** Every smooth hypersurface of degree at most 5 in ℙ⁴ contains a line, a curve of degree 1. */
export const LINES_UP_TO_DEGREE = 5;

export type ClassStatus = 'algebraic' | 'not-algebraic' | 'undecided';

/**
 * What is known about the class k·α on a very general hypersurface X of degree d in ℙ⁴ (α the generator
 * of H⁴(X, ℤ) ≅ ℤ, of degree 1): algebraic with integer coefficients if d | k (plane sections) or X
 * contains lines; not algebraic if Kollár's condition holds and k is not divisible by its modulus;
 * otherwise not decided by these results.
 */
export function classStatus(d: number, k: number): ClassStatus {
  if (d <= LINES_UP_TO_DEGREE || k % d === 0) return 'algebraic';
  const kollar = kollarCondition(d);
  if (kollar && k % kollar.modulus !== 0) return 'not-algebraic';
  return 'undecided';
}

/** How many of the classes k·α with |k| ≤ range have each status. */
export function countStatuses(d: number, range: number): Record<ClassStatus, number> {
  const out: Record<ClassStatus, number> = { algebraic: 0, 'not-algebraic': 0, undecided: 0 };
  for (let k = -range; k <= range; k++) out[classStatus(d, k)]++;
  return out;
}
