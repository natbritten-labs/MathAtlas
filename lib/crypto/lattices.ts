/**
 * Lattices for the Cryptography module: the geometry of a 2D lattice (good and bad bases, Gauss
 * reduction, Babai's closest-vector methods), exact LLL on integer bases, Regev's learning-with-errors
 * encryption, a toy ML-KEM with the real parameters, and the primal (embedding) attack that breaks
 * undersized LWE instances with LLL.
 *
 * Conventions: a basis is a list of rows, so the lattice is all integer combinations c·B of the rows.
 * Values mod q are stored in [0, q); `centred` maps them to (−q/2, q/2]. No BigInt literals (ES2017).
 */
import { sha256 } from './sha256';
import { concatBytes, bytesEqual } from './bytes';
import { randomInt, type Rng } from './random';

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);

// ---------------------------------------------------------------------------------------------
// Two-dimensional lattices
// ---------------------------------------------------------------------------------------------

export type Vec2 = readonly [number, number];
export type Basis2 = readonly [Vec2, Vec2];
/** A 2 × 2 integer matrix, rows first. */
export type Mat2 = readonly [readonly [number, number], readonly [number, number]];

const dot2 = (a: Vec2, b: Vec2) => a[0] * b[0] + a[1] * b[1];
const norm2 = (a: Vec2) => Math.hypot(a[0], a[1]);

/** The determinant b₁ₓb₂ᵧ − b₁ᵧb₂ₓ; its absolute value is the area of one cell of the lattice. */
export function det2(B: Basis2): number {
  return B[0][0] * B[1][1] - B[0][1] * B[1][0];
}

/** The lengths of the two basis vectors. */
export function basisLengths(B: Basis2): [number, number] {
  return [norm2(B[0]), norm2(B[1])];
}

/**
 * The orthogonality defect |b₁|·|b₂| / |det B|: 1 for a perpendicular basis, large for a skewed one.
 * Null for a degenerate basis (determinant 0).
 */
export function orthogonalityDefect(B: Basis2): number | null {
  const d = Math.abs(det2(B));
  if (d < 1e-12) return null;
  return (norm2(B[0]) * norm2(B[1])) / d;
}

/** Coordinates c with c·B = t (null for a degenerate basis). */
function coords2(B: Basis2, t: Vec2): [number, number] | null {
  const d = det2(B);
  if (Math.abs(d) < 1e-12) return null;
  // Solve c₀·b₀ + c₁·b₁ = t by Cramer's rule.
  const c0 = (t[0] * B[1][1] - t[1] * B[1][0]) / d;
  const c1 = (B[0][0] * t[1] - B[0][1] * t[0]) / d;
  return [c0, c1];
}

const combine2 = (B: Basis2, c: Vec2): [number, number] => [c[0] * B[0][0] + c[1] * B[1][0], c[0] * B[0][1] + c[1] * B[1][1]];

/** Integer matrix product U·B (a change of basis when U is unimodular). */
export function applyMatrix(U: Mat2, B: Basis2): Basis2 {
  return [combine2(B, U[0]), combine2(B, U[1])];
}

/**
 * The integer matrix U with U·from = to, when both are bases of the same integer lattice (then
 * det U = ±1). Null if `from` is degenerate or U is not integral, meaning the lattices differ.
 */
export function unimodularBetween(from: Basis2, to: Basis2): Mat2 | null {
  const d = det2(from);
  if (d === 0) return null;
  const rows: [number, number][] = [];
  for (const v of to) {
    const c = coords2(from, v);
    if (!c) return null;
    const r: [number, number] = [Math.round(c[0]), Math.round(c[1])];
    if (Math.abs(r[0] - c[0]) > 1e-9 || Math.abs(r[1] - c[1]) > 1e-9) return null;
    rows.push(r);
  }
  return [rows[0], rows[1]];
}

export interface GaussStep {
  /** The basis after this step. */
  basis: Basis2;
  /** 'swap': the vectors changed places; 'reduce': b₂ ← b₂ − m·b₁; 'done': nothing more to do. */
  op: 'swap' | 'reduce' | 'done';
  m: number;
}

/**
 * Lagrange–Gauss reduction: repeatedly put the shorter vector first and subtract the nearest whole
 * multiple of it from the other. Ends with a shortest basis: |b₁| = λ₁ and |b₂| = λ₂. Integer bases
 * stay integral. Returns every step (the last has op 'done'); a degenerate basis returns null.
 */
export function gaussReduce(B: Basis2): GaussStep[] | null {
  if (Math.abs(det2(B)) < 1e-12) return null;
  let b1: Vec2 = B[0];
  let b2: Vec2 = B[1];
  const steps: GaussStep[] = [];
  for (let guard = 0; guard < 1000; guard++) {
    if (dot2(b1, b1) > dot2(b2, b2)) {
      [b1, b2] = [b2, b1];
      steps.push({ basis: [b1, b2], op: 'swap', m: 0 });
    }
    const m = Math.round(dot2(b1, b2) / dot2(b1, b1));
    if (m === 0) break;
    b2 = [b2[0] - m * b1[0], b2[1] - m * b1[1]];
    steps.push({ basis: [b1, b2], op: 'reduce', m });
  }
  steps.push({ basis: [b1, b2], op: 'done', m: 0 });
  return steps;
}

/** Babai's rounding: write t in the basis, round each coordinate, map back. Null for a degenerate basis. */
export function babaiRound(B: Basis2, t: Vec2): { point: [number, number]; coeffs: [number, number] } | null {
  const c = coords2(B, t);
  if (!c) return null;
  const coeffs: [number, number] = [Math.round(c[0]), Math.round(c[1])];
  return { point: combine2(B, coeffs), coeffs };
}

/**
 * Babai's nearest plane: project onto the Gram–Schmidt direction of the last vector, round, subtract,
 * and repeat with the first. Never worse than rounding on a reduced basis. Null for a degenerate basis.
 */
export function babaiNearestPlane(B: Basis2, t: Vec2): { point: [number, number]; coeffs: [number, number] } | null {
  if (Math.abs(det2(B)) < 1e-12) return null;
  const [b1, b2] = B;
  const mu = dot2(b2, b1) / dot2(b1, b1);
  const g2: Vec2 = [b2[0] - mu * b1[0], b2[1] - mu * b1[1]];
  const c2 = Math.round(dot2(t, g2) / dot2(g2, g2));
  const r: Vec2 = [t[0] - c2 * b2[0], t[1] - c2 * b2[1]];
  const c1 = Math.round(dot2(r, b1) / dot2(b1, b1));
  const coeffs: [number, number] = [c1, c2];
  return { point: combine2(B, coeffs), coeffs };
}

/**
 * The lattice point nearest t, by exact search: reduce the basis, take Babai's answer as an upper bound
 * on the distance, then try every point within that distance layer by layer. Null for a degenerate basis.
 */
export function closestVector2(B: Basis2, t: Vec2): { point: [number, number]; distance: number } | null {
  const steps = gaussReduce(B);
  if (!steps) return null;
  const R = steps[steps.length - 1].basis;
  const start = babaiNearestPlane(R, t);
  if (!start) return null;
  let best = start.point;
  let bestD = Math.hypot(best[0] - t[0], best[1] - t[1]);
  const [b1, b2] = R;
  const mu = dot2(b2, b1) / dot2(b1, b1);
  const g2: Vec2 = [b2[0] - mu * b1[0], b2[1] - mu * b1[1]];
  const g2n = norm2(g2);
  const b1n = norm2(b1);
  const t2 = dot2(t, g2) / dot2(g2, g2);
  const range2 = bestD / g2n + 1e-9;
  for (let c2 = Math.ceil(t2 - range2); c2 <= Math.floor(t2 + range2); c2++) {
    const r: Vec2 = [t[0] - c2 * b2[0], t[1] - c2 * b2[1]];
    const t1 = dot2(r, b1) / dot2(b1, b1);
    const range1 = bestD / b1n + 1e-9;
    for (let c1 = Math.ceil(t1 - range1); c1 <= Math.floor(t1 + range1); c1++) {
      const p = combine2(R, [c1, c2]);
      const d = Math.hypot(p[0] - t[0], p[1] - t[1]);
      if (d < bestD - 1e-12) {
        bestD = d;
        best = p;
      }
    }
  }
  return { point: best, distance: bestD };
}

/** Every lattice point inside the rectangle (enumerated through a reduced basis, so skew does not matter). */
export function latticePointsInWindow(B: Basis2, view: { xMin: number; xMax: number; yMin: number; yMax: number }, limit = 5000): [number, number][] {
  const steps = gaussReduce(B);
  if (!steps) return [];
  const R = steps[steps.length - 1].basis;
  const corners: Vec2[] = [
    [view.xMin, view.yMin],
    [view.xMax, view.yMin],
    [view.xMin, view.yMax],
    [view.xMax, view.yMax],
  ];
  const cs = corners.map((p) => coords2(R, p)!);
  const lo0 = Math.floor(Math.min(...cs.map((c) => c[0])));
  const hi0 = Math.ceil(Math.max(...cs.map((c) => c[0])));
  const lo1 = Math.floor(Math.min(...cs.map((c) => c[1])));
  const hi1 = Math.ceil(Math.max(...cs.map((c) => c[1])));
  const out: [number, number][] = [];
  for (let i = lo0; i <= hi0; i++) {
    for (let j = lo1; j <= hi1; j++) {
      const p = combine2(R, [i, j]);
      if (p[0] >= view.xMin && p[0] <= view.xMax && p[1] >= view.yMin && p[1] <= view.yMax) {
        out.push(p);
        if (out.length >= limit) return out;
      }
    }
  }
  return out;
}

/**
 * Replace a basis by a long, skewed basis of the same lattice: random elementary moves (add a small
 * multiple of one vector to the other) until both vectors are at least `minLength` long and the
 * orthogonality defect is at least `minDefect`. Returns the unimodular U with result = U·B.
 */
export function scrambleBasis(B: Basis2, rng: Rng, minLength = 14, maxLength = 26, minDefect = 6): { U: Mat2; basis: Basis2 } | null {
  if (Math.abs(det2(B)) < 1e-12) return null;
  for (let attempt = 0; attempt < 400; attempt++) {
    const U: [number, number][] = [
      [1, 0],
      [0, 1],
    ];
    const first = rng() < 0.5 ? 0 : 1;
    for (let move = 0; move < 16; move++) {
      // Alternate which vector is changed, so the basis keeps growing.
      const row = (first + move) % 2;
      const other = 1 - row;
      const k = (randomInt(rng, 3) + 1) * (rng() < 0.5 ? -1 : 1);
      U[row] = [U[row][0] + k * U[other][0], U[row][1] + k * U[other][1]];
      const M: Mat2 = [U[0], U[1]];
      const basis = applyMatrix(M, B);
      const [l1, l2] = basisLengths(basis);
      if (Math.max(l1, l2) > maxLength) break;
      if (l1 >= minLength && l2 >= minLength && (orthogonalityDefect(basis) ?? 0) >= minDefect) {
        return { U: [[U[0][0], U[0][1]], [U[1][0], U[1][1]]], basis };
      }
    }
  }
  return null;
}

// ---------------------------------------------------------------------------------------------
// Integer matrices and LLL
// ---------------------------------------------------------------------------------------------

function floorDiv(a: bigint, b: bigint): bigint {
  const q = a / b;
  return a % b !== ZERO && (a < ZERO) !== (b < ZERO) ? q - ONE : q;
}

/** The nearest integer to a/b (b > 0), halves rounded up. */
function roundDiv(a: bigint, b: bigint): bigint {
  return floorDiv(TWO * a + b, TWO * b);
}

function dotBig(a: readonly bigint[], b: readonly bigint[]): bigint {
  let s = ZERO;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

/** Convert a basis of numbers to BigInt rows. */
export function toBigBasis(B: readonly (readonly number[])[]): bigint[][] {
  return B.map((row) => row.map((x) => BigInt(Math.round(x))));
}

/** The determinant of a square integer matrix, exactly (Bareiss's fraction-free elimination). */
export function integerDeterminant(M: readonly (readonly bigint[])[]): bigint {
  const n = M.length;
  if (n === 0) return ONE;
  const a = M.map((r) => r.slice());
  let sign = ONE;
  let prev = ONE;
  for (let k = 0; k < n - 1; k++) {
    if (a[k][k] === ZERO) {
      let swap = -1;
      for (let i = k + 1; i < n; i++) if (a[i][k] !== ZERO) swap = i;
      if (swap < 0) return ZERO;
      [a[k], a[swap]] = [a[swap], a[k]];
      sign = -sign;
    }
    for (let i = k + 1; i < n; i++) {
      for (let j = k + 1; j < n; j++) a[i][j] = (a[i][j] * a[k][k] - a[i][k] * a[k][j]) / prev;
    }
    prev = a[k][k];
  }
  return sign * a[n - 1][n - 1];
}

export interface LllEvent {
  type: 'swap' | 'advance' | 'done' | 'dependent';
  /** The (0-based) position being worked on. */
  k: number;
}

/**
 * LLL reduction, exact, on an integer basis (rows), run one step at a time so a demo can animate it.
 * This is Cohen's integral version (A Course in Computational Algebraic Number Theory, Algorithm 2.6.7):
 * it keeps the Gram determinants dᵢ and the integers λᵢⱼ = dⱼ·μᵢⱼ instead of fractions. Each `step()`
 * size-reduces b_k against b_(k−1) and then either swaps them (the Lovász condition failed) or finishes
 * size-reducing b_k and moves on.
 */
export class LllRun {
  readonly n: number;
  readonly basis: bigint[][];
  /** Rows of U with basis = U·(input basis), when tracking was asked for. */
  readonly transform: bigint[][] | null;
  swaps = 0;
  steps = 0;
  done = false;
  /** The input rows were linearly dependent (LLL needs a basis). */
  dependent = false;
  private readonly d: bigint[];
  private readonly lam: bigint[][];
  private k = 2;
  private kmax = 1;
  private readonly num: bigint;
  private readonly den: bigint;

  constructor(basis: readonly (readonly bigint[])[], delta = 0.75, trackTransform = false) {
    this.n = basis.length;
    this.basis = basis.map((r) => r.slice());
    this.transform = trackTransform ? basis.map((_, i) => basis.map((__, j) => (i === j ? ONE : ZERO))) : null;
    const clamped = Math.min(0.999, Math.max(0.26, delta));
    this.den = BigInt(1000);
    this.num = BigInt(Math.round(clamped * 1000));
    // 1-based arrays, as in Cohen.
    this.d = new Array(this.n + 1).fill(ZERO);
    this.lam = Array.from({ length: this.n + 1 }, () => new Array(this.n + 1).fill(ZERO));
    this.d[0] = ONE;
    if (this.n === 0) {
      this.done = true;
      return;
    }
    this.d[1] = dotBig(this.b(1), this.b(1));
    if (this.d[1] === ZERO) {
      this.dependent = true;
      this.done = true;
      return;
    }
    if (this.n === 1) this.done = true;
  }

  private b(i: number): bigint[] {
    return this.basis[i - 1];
  }

  /** The (0-based) position the algorithm is looking at. */
  get position(): number {
    return Math.min(this.n, this.k) - 1;
  }

  private redi(k: number, l: number) {
    const lam = this.lam[k][l];
    if (TWO * (lam < ZERO ? -lam : lam) <= this.d[l]) return;
    const q = roundDiv(lam, this.d[l]);
    const bk = this.b(k);
    const bl = this.b(l);
    for (let i = 0; i < bk.length; i++) bk[i] -= q * bl[i];
    if (this.transform) {
      const hk = this.transform[k - 1];
      const hl = this.transform[l - 1];
      for (let i = 0; i < hk.length; i++) hk[i] -= q * hl[i];
    }
    this.lam[k][l] -= q * this.d[l];
    for (let i = 1; i < l; i++) this.lam[k][i] -= q * this.lam[l][i];
  }

  private swapi(k: number) {
    const B = this.basis;
    [B[k - 1], B[k - 2]] = [B[k - 2], B[k - 1]];
    if (this.transform) {
      const H = this.transform;
      [H[k - 1], H[k - 2]] = [H[k - 2], H[k - 1]];
    }
    const L = this.lam;
    const d = this.d;
    for (let j = 1; j <= k - 2; j++) [L[k][j], L[k - 1][j]] = [L[k - 1][j], L[k][j]];
    const lam = L[k][k - 1];
    const Bn = (d[k - 2] * d[k] + lam * lam) / d[k - 1];
    for (let i = k + 1; i <= this.kmax; i++) {
      const t = L[i][k];
      L[i][k] = (d[k] * L[i][k - 1] - lam * t) / d[k - 1];
      L[i][k - 1] = (Bn * t + lam * L[i][k]) / d[k];
    }
    d[k - 1] = Bn;
  }

  step(): LllEvent {
    if (this.done) return { type: this.dependent ? 'dependent' : 'done', k: this.position };
    this.steps++;
    const k = this.k;
    if (k > this.kmax) {
      this.kmax = k;
      for (let j = 1; j <= k; j++) {
        let u = dotBig(this.b(k), this.b(j));
        for (let i = 1; i < j; i++) u = (this.d[i] * u - this.lam[k][i] * this.lam[j][i]) / this.d[i - 1];
        if (j < k) this.lam[k][j] = u;
        else this.d[k] = u;
      }
      if (this.d[k] === ZERO) {
        this.dependent = true;
        this.done = true;
        return { type: 'dependent', k: k - 1 };
      }
    }
    this.redi(k, k - 1);
    const lam = this.lam[k][k - 1];
    const d = this.d;
    if (this.den * (d[k] * d[k - 2] + lam * lam) < this.num * d[k - 1] * d[k - 1]) {
      this.swapi(k);
      this.swaps++;
      this.k = Math.max(2, k - 1);
      return { type: 'swap', k: k - 1 };
    }
    for (let l = k - 2; l >= 1; l--) this.redi(k, l);
    this.k = k + 1;
    if (this.k > this.n) {
      this.done = true;
      return { type: 'done', k: this.n - 1 };
    }
    return { type: 'advance', k: k - 1 };
  }

  /** Run until done or until `maxSteps` more steps have been taken. */
  run(maxSteps = Infinity): void {
    for (let i = 0; i < maxSteps && !this.done; i++) this.step();
  }
}

/** LLL-reduce an integer basis to completion. Null if the rows are linearly dependent. */
export function lll(basis: readonly (readonly bigint[])[], delta = 0.75): { basis: bigint[][]; swaps: number; steps: number } | null {
  const run = new LllRun(basis, delta);
  run.run();
  if (run.dependent) return null;
  return { basis: run.basis, swaps: run.swaps, steps: run.steps };
}

/** Euclidean length of an integer vector, as a float. */
export function bigLength(v: readonly bigint[]): number {
  return Math.sqrt(Number(dotBig(v, v)));
}

// ---------------------------------------------------------------------------------------------
// Arithmetic mod q, noise
// ---------------------------------------------------------------------------------------------

export function modq(x: number, q: number): number {
  const r = x % q;
  // `+ 0` turns −0 into 0.
  return r < 0 ? r + q : r + 0;
}

/** The representative of x mod q in (−q/2, q/2]. */
export function centred(x: number, q: number): number {
  const r = modq(x, q);
  return r > q / 2 ? r - q : r;
}

/** A sample from the centred binomial distribution with parameter η (as in Kyber): values in [−η, η]. */
export function cbd(rng: Rng, eta: number): number {
  let s = 0;
  for (let i = 0; i < eta; i++) s += (rng() < 0.5 ? 1 : 0) - (rng() < 0.5 ? 1 : 0);
  return s;
}

// ---------------------------------------------------------------------------------------------
// Linear equations mod q (the noiseless warm-up)
// ---------------------------------------------------------------------------------------------

export interface EliminationStep {
  /** The augmented matrix [A | b] after this step. */
  matrix: number[][];
  /** The noise e carried through the same row operations (what is hidden inside the b column). */
  noise: number[];
  /** Plain-words description of the step. */
  text: string;
  /** The row and column the step worked on (−1 for none). */
  row: number;
  col: number;
}

/**
 * Gauss–Jordan elimination mod a prime q on [A | b], one row operation per step, carrying a noise
 * vector through the same operations. With b = As exactly the last column ends as s; with b = As + e it
 * ends as s + A⁻¹e, and the carried noise shows A⁻¹e. Null if A is singular mod q or not square.
 */
export function eliminationSteps(A: readonly (readonly number[])[], b: readonly number[], q: number, noise?: readonly number[]): EliminationStep[] | null {
  const n = A.length;
  if (n === 0 || A.some((r) => r.length !== n) || b.length !== n) return null;
  const M = A.map((r, i) => [...r.map((x) => modq(x, q)), modq(b[i], q)]);
  const e = (noise ?? new Array(n).fill(0)).map((x) => modq(x, q));
  const steps: EliminationStep[] = [{ matrix: M.map((r) => r.slice()), noise: e.slice(), text: 'Start: n equations in n unknowns, mod q.', row: -1, col: -1 }];
  const snap = (text: string, row: number, col: number) => steps.push({ matrix: M.map((r) => r.slice()), noise: e.slice(), text, row, col });
  for (let col = 0; col < n; col++) {
    let piv = -1;
    for (let r = col; r < n; r++) if (M[r][col] !== 0) {
      piv = r;
      break;
    }
    if (piv < 0) return null;
    if (piv !== col) {
      [M[piv], M[col]] = [M[col], M[piv]];
      [e[piv], e[col]] = [e[col], e[piv]];
      snap(`Swap rows ${col + 1} and ${piv + 1} to get a nonzero pivot.`, col, col);
    }
    const inv = modInverseNumber(M[col][col], q);
    if (inv === null) return null;
    if (M[col][col] !== 1) {
      for (let j = 0; j <= n; j++) M[col][j] = (M[col][j] * inv) % q;
      e[col] = (e[col] * inv) % q;
      snap(`Multiply row ${col + 1} by ${inv} (the inverse of the pivot mod ${q}).`, col, col);
    }
    for (let r = 0; r < n; r++) {
      if (r === col || M[r][col] === 0) continue;
      const f = M[r][col];
      for (let j = 0; j <= n; j++) M[r][j] = modq(M[r][j] - f * M[col][j], q);
      e[r] = modq(e[r] - f * e[col], q);
      snap(`Subtract ${f} × row ${col + 1} from row ${r + 1}.`, r, col);
    }
  }
  steps.push({ matrix: M.map((r) => r.slice()), noise: e.slice(), text: 'Done: each row now reads one unknown.', row: -1, col: -1 });
  return steps;
}

function modInverseNumber(a: number, q: number): number | null {
  let [r0, r1] = [modq(a, q), q];
  let [s0, s1] = [1, 0];
  while (r1 !== 0) {
    const t = Math.floor(r0 / r1);
    [r0, r1] = [r1, r0 - t * r1];
    [s0, s1] = [s1, s0 - t * s1];
  }
  return r0 === 1 ? modq(s0, q) : null;
}

/** A random n × n matrix mod q that is invertible (tries until it is). */
export function randomInvertibleMatrix(rng: Rng, n: number, q: number): number[][] {
  for (let tries = 0; tries < 100; tries++) {
    const A = Array.from({ length: n }, () => Array.from({ length: n }, () => randomInt(rng, q)));
    if (eliminationSteps(A, new Array(n).fill(0), q)) return A;
  }
  // An identity-plus-upper-triangle matrix is always invertible: a safe fallback.
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (__, j) => (i === j ? 1 : j > i ? randomInt(rng, q) : 0)));
}

/** A·s mod q for a matrix of rows and a vector. */
export function matVec(A: readonly (readonly number[])[], s: readonly number[], q: number): number[] {
  return A.map((row) => {
    let acc = 0;
    for (let j = 0; j < row.length; j++) acc += row[j] * s[j];
    return modq(acc, q);
  });
}

// ---------------------------------------------------------------------------------------------
// Regev's LWE encryption of single bits
// ---------------------------------------------------------------------------------------------

export interface RegevParams {
  n: number;
  m: number;
  q: number;
  eta: number;
}

/** The demo's parameters: 16 unknowns, 48 equations, q = 257, noise from the centred binomial with η = 2. */
export const REGEV_DEMO: RegevParams = { n: 16, m: 48, q: 257, eta: 2 };

export interface RegevKey {
  params: RegevParams;
  /** Public: the m × n matrix A and b = As + e. */
  A: number[][];
  b: number[];
  /** Private: s (uniform mod q, as in Regev's scheme) and the noise e. */
  s: number[];
  e: number[];
}

export function regevKeygen(rng: Rng, params: RegevParams): RegevKey {
  const { n, m, q, eta } = params;
  const A = Array.from({ length: m }, () => Array.from({ length: n }, () => randomInt(rng, q)));
  const s = Array.from({ length: n }, () => randomInt(rng, q));
  const e = Array.from({ length: m }, () => cbd(rng, eta));
  const As = matVec(A, s, q);
  const b = As.map((x, i) => modq(x + e[i], q));
  return { params, A, b, s, e };
}

export interface RegevCiphertext {
  /** Which rows were added up. */
  rows: number[];
  u: number[];
  v: number;
}

/** Encrypt one bit: add up a random subset of the rows (a, b) and add ⌊q/2⌋ to the last entry for a 1. */
export function regevEncrypt(key: Pick<RegevKey, 'params' | 'A' | 'b'>, bit: 0 | 1, rng: Rng): RegevCiphertext {
  const { n, m, q } = key.params;
  const rows: number[] = [];
  for (let i = 0; i < m; i++) if (rng() < 0.5) rows.push(i);
  const u = new Array(n).fill(0);
  let v = 0;
  for (const i of rows) {
    for (let j = 0; j < n; j++) u[j] += key.A[i][j];
    v += key.b[i];
  }
  return { rows, u: u.map((x) => modq(x, q)), v: modq(v + bit * Math.floor(q / 2), q) };
}

/**
 * Decrypt: compute v − ⟨u, s⟩, which is (noise) or (noise + ⌊q/2⌋), centred in (−q/2, q/2], and read
 * 1 if it is more than q/4 from 0. Returns the bit and the centred value.
 */
export function regevDecrypt(key: Pick<RegevKey, 'params' | 's'>, ct: RegevCiphertext): { bit: 0 | 1; value: number } {
  const q = key.params.q;
  let acc = ct.v;
  for (let j = 0; j < ct.u.length; j++) acc -= ct.u[j] * key.s[j];
  const value = centred(acc, q);
  return { bit: Math.abs(value) > q / 4 ? 1 : 0, value };
}

/** The noise in a ciphertext: the sum of the e's of the chosen rows (needs the private e). */
export function regevNoise(key: Pick<RegevKey, 'e'>, ct: RegevCiphertext): number {
  let s = 0;
  for (const i of ct.rows) s += key.e[i];
  return s;
}

/**
 * The exact probability that a bit decrypts wrongly, averaged over keys, subsets and both bit values:
 * the noise is a sum over a random half of the m rows of independent centred-binomial errors, whose
 * distribution mod q is built up by convolution, then read through the decision rule.
 */
export function regevFailureProbability(params: RegevParams): number {
  const { m, q, eta } = params;
  // One row's contribution: 0 with probability ½, else a centred-binomial sample.
  const single = new Array(q).fill(0);
  single[0] += 0.5;
  let pmf = [1];
  for (let i = 0; i < 2 * eta; i++) {
    const next = new Array(pmf.length + 1).fill(0);
    for (let j = 0; j < pmf.length; j++) {
      next[j] += pmf[j] / 2;
      next[j + 1] += pmf[j] / 2;
    }
    pmf = next;
  }
  for (let j = 0; j < pmf.length; j++) single[modq(j - eta, q)] += 0.5 * pmf[j];
  const support: [number, number][] = [];
  for (let r = 0; r < q; r++) if (single[r] > 0) support.push([r, single[r]]);
  let dist = new Array(q).fill(0);
  dist[0] = 1;
  for (let i = 0; i < m; i++) {
    const next = new Array(q).fill(0);
    for (let r = 0; r < q; r++) {
      const p = dist[r];
      if (p === 0) continue;
      for (const [s, ps] of support) next[(r + s) % q] += p * ps;
    }
    dist = next;
  }
  const half = Math.floor(q / 2);
  let fail = 0;
  for (let r = 0; r < q; r++) {
    const wrong0 = Math.abs(centred(r, q)) > q / 4 ? 1 : 0;
    const wrong1 = Math.abs(centred(r + half, q)) > q / 4 ? 0 : 1;
    fail += dist[r] * (wrong0 + wrong1) * 0.5;
  }
  return Math.min(1, Math.max(0, fail));
}

// ---------------------------------------------------------------------------------------------
// Toy ML-KEM: the structure and parameters of FIPS 203, without its exact encoding
// ---------------------------------------------------------------------------------------------

export const KYBER_Q = 3329;
const KYBER_N = 256;

export interface MlKemParams {
  name: 'ML-KEM-512' | 'ML-KEM-768' | 'ML-KEM-1024';
  k: number;
  eta1: number;
  eta2: number;
  du: number;
  dv: number;
  /** NIST security category (FIPS 203, August 2024). */
  category: 1 | 3 | 5;
  /** What the category is pegged to. */
  comparable: string;
  /** Official sizes in bytes (FIPS 203, Table 3). */
  officialEk: number;
  officialDk: number;
  officialCt: number;
}

/** The three parameter sets of FIPS 203 (August 2024), with their official sizes and categories. */
export const ML_KEM: readonly MlKemParams[] = [
  { name: 'ML-KEM-512', k: 2, eta1: 3, eta2: 2, du: 10, dv: 4, category: 1, comparable: 'AES-128 key search', officialEk: 800, officialDk: 1632, officialCt: 768 },
  { name: 'ML-KEM-768', k: 3, eta1: 2, eta2: 2, du: 10, dv: 4, category: 3, comparable: 'AES-192 key search', officialEk: 1184, officialDk: 2400, officialCt: 1088 },
  { name: 'ML-KEM-1024', k: 4, eta1: 2, eta2: 2, du: 11, dv: 5, category: 5, comparable: 'AES-256 key search', officialEk: 1568, officialDk: 3168, officialCt: 1568 },
];

export type Poly = Int32Array;

/** Product in ℤ_q[X]/(X²⁵⁶ + 1), schoolbook: Xⁿ wraps round to −1. */
export function polyMul(a: Poly, b: Poly, q = KYBER_Q): Poly {
  const n = a.length;
  const acc = new Float64Array(2 * n);
  for (let i = 0; i < n; i++) {
    const ai = a[i];
    if (ai === 0) continue;
    for (let j = 0; j < n; j++) acc[i + j] += ai * b[j];
  }
  const out = new Int32Array(n);
  for (let i = 0; i < n; i++) out[i] = modq(acc[i] - acc[i + n], q);
  return out;
}

function polyAdd(a: Poly, b: Poly, q = KYBER_Q): Poly {
  const out = new Int32Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = modq(a[i] + b[i], q);
  return out;
}

function polySub(a: Poly, b: Poly, q = KYBER_Q): Poly {
  const out = new Int32Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = modq(a[i] - b[i], q);
  return out;
}

/** Compress_d(x) = ⌈(2ᵈ/q)·x⌋ mod 2ᵈ, halves rounded up, as in FIPS 203. */
export function compress(x: number, d: number, q = KYBER_Q): number {
  const twoD = 2 ** d;
  return Math.floor((2 * twoD * x + q) / (2 * q)) % twoD;
}

/** Decompress_d(y) = ⌈(q/2ᵈ)·y⌋, halves rounded up. */
export function decompress(y: number, d: number, q = KYBER_Q): number {
  const twoD = 2 ** d;
  return Math.floor((2 * q * y + twoD) / (2 * twoD));
}

/** Pack 256 d-bit values, least significant bit first (the bit order of FIPS 203's ByteEncode). */
function byteEncode(values: ArrayLike<number>, d: number): Uint8Array {
  const out = new Uint8Array((values.length * d) / 8);
  let bit = 0;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    for (let j = 0; j < d; j++, bit++) if ((v >> j) & 1) out[bit >> 3] |= 1 << (bit & 7);
  }
  return out;
}

function byteDecode(bytes: Uint8Array, d: number, count = KYBER_N, q = KYBER_Q): Int32Array {
  const out = new Int32Array(count);
  let bit = 0;
  for (let i = 0; i < count; i++) {
    let v = 0;
    for (let j = 0; j < d; j++, bit++) v |= ((bytes[bit >> 3] >> (bit & 7)) & 1) << j;
    out[i] = d === 12 ? v % q : v;
  }
  return out;
}

const tag = (s: string) => new Uint8Array(Array.from(s, (c) => c.charCodeAt(0)));

/** A stand-in for SHAKE: SHA-256 in counter mode. */
function expand(seed: Uint8Array, length: number): Uint8Array {
  const out = new Uint8Array(length);
  for (let block = 0, at = 0; at < length; block++) {
    const h = sha256(concatBytes(seed, new Uint8Array([block >>> 24, (block >>> 16) & 255, (block >>> 8) & 255, block & 255])));
    out.set(h.subarray(0, Math.min(32, length - at)), at);
    at += 32;
  }
  return out;
}

/** A uniform polynomial from a seed by rejection sampling 12-bit values below q. */
function sampleUniform(rho: Uint8Array, i: number, j: number): Poly {
  const out = new Int32Array(KYBER_N);
  let filled = 0;
  for (let round = 0; filled < KYBER_N; round++) {
    const stream = expand(concatBytes(rho, new Uint8Array([j, i, round])), 672);
    for (let at = 0; at + 1 < stream.length && filled < KYBER_N; at += 2) {
      const v = (stream[at] | (stream[at + 1] << 8)) & 0xfff;
      if (v < KYBER_Q) out[filled++] = v;
    }
  }
  return out;
}

/** SamplePolyCBD_η of FIPS 203 from 64η pseudorandom bytes. */
function sampleCbd(seed: Uint8Array, nonce: number, eta: number): Poly {
  const bytes = expand(concatBytes(seed, new Uint8Array([nonce])), 64 * eta);
  const bit = (i: number) => (bytes[i >> 3] >> (i & 7)) & 1;
  const out = new Int32Array(KYBER_N);
  for (let i = 0; i < KYBER_N; i++) {
    let x = 0;
    let y = 0;
    for (let j = 0; j < eta; j++) {
      x += bit(2 * i * eta + j);
      y += bit(2 * i * eta + eta + j);
    }
    out[i] = modq(x - y, KYBER_Q);
  }
  return out;
}

function matrixA(rho: Uint8Array, k: number): Poly[][] {
  return Array.from({ length: k }, (_, i) => Array.from({ length: k }, (__, j) => sampleUniform(rho, i, j)));
}

/** Noise sizes: the standard η values, or larger ones to show decryption failing. */
export interface NoiseOverride {
  eta1: number;
  eta2: number;
}

export interface PkeKeys {
  ek: Uint8Array;
  dk: Uint8Array;
  /** Internals, for the picture. */
  t: Poly[];
  s: Poly[];
  e: Poly[];
}

/** K-PKE.KeyGen: t = A·s + e, with A expanded from the public seed ρ. */
export function pkeKeyGen(d: Uint8Array, p: MlKemParams, noise?: NoiseOverride): PkeKeys {
  const eta1 = noise?.eta1 ?? p.eta1;
  const g = expand(concatBytes(tag('G'), d, new Uint8Array([p.k])), 64);
  const rho = g.slice(0, 32);
  const sigma = g.slice(32);
  const A = matrixA(rho, p.k);
  let N = 0;
  const s = Array.from({ length: p.k }, () => sampleCbd(sigma, N++, eta1));
  const e = Array.from({ length: p.k }, () => sampleCbd(sigma, N++, eta1));
  const t = A.map((row, i) => row.reduce((acc, a, j) => polyAdd(acc, polyMul(a, s[j])), e[i]));
  const ek = concatBytes(...t.map((x) => byteEncode(x, 12)), rho);
  const dk = concatBytes(...s.map((x) => byteEncode(x, 12)));
  return { ek, dk, t, s, e };
}

export interface PkeCiphertext {
  c: Uint8Array;
  u: Poly[];
  v: Poly;
}

/** K-PKE.Encrypt: u = Aᵀr + e₁, v = tᵀr + e₂ + ⌈q/2⌋·m, then compress both. */
export function pkeEncrypt(ek: Uint8Array, m: Uint8Array, coins: Uint8Array, p: MlKemParams, noise?: NoiseOverride): PkeCiphertext {
  const eta1 = noise?.eta1 ?? p.eta1;
  const eta2 = noise?.eta2 ?? p.eta2;
  const t = Array.from({ length: p.k }, (_, i) => byteDecode(ek.subarray(384 * i, 384 * (i + 1)), 12));
  const rho = ek.subarray(384 * p.k);
  const A = matrixA(rho, p.k);
  let N = 0;
  const r = Array.from({ length: p.k }, () => sampleCbd(coins, N++, eta1));
  const e1 = Array.from({ length: p.k }, () => sampleCbd(coins, N++, eta2));
  const e2 = sampleCbd(coins, N++, eta2);
  const mu = byteDecode(m, 1).map((bit) => decompress(bit, 1));
  const u = Array.from({ length: p.k }, (_, i) => {
    let acc = e1[i];
    for (let j = 0; j < p.k; j++) acc = polyAdd(acc, polyMul(A[j][i], r[j]));
    return acc;
  });
  let v = polyAdd(e2, mu);
  for (let j = 0; j < p.k; j++) v = polyAdd(v, polyMul(t[j], r[j]));
  const c1 = concatBytes(...u.map((x) => byteEncode(x.map((c) => compress(c, p.du)), p.du)));
  const c2 = byteEncode(v.map((c) => compress(c, p.dv)), p.dv);
  return { c: concatBytes(c1, c2), u, v };
}

/** K-PKE.Decrypt: w = v′ − sᵀu′, and each coefficient is read as 1 if it is nearer q/2 than 0. Also returns w. */
export function pkeDecrypt(dk: Uint8Array, c: Uint8Array, p: MlKemParams): { m: Uint8Array; w: Poly } {
  const s = Array.from({ length: p.k }, (_, i) => byteDecode(dk.subarray(384 * i, 384 * (i + 1)), 12));
  const uBytes = 32 * p.du;
  const u = Array.from({ length: p.k }, (_, i) => byteDecode(c.subarray(uBytes * i, uBytes * (i + 1)), p.du).map((y) => decompress(y, p.du)));
  const v = byteDecode(c.subarray(uBytes * p.k), p.dv).map((y) => decompress(y, p.dv));
  let w: Poly = Int32Array.from(v);
  for (let j = 0; j < p.k; j++) w = polySub(w, polyMul(s[j], u[j]));
  return { m: byteEncode(w.map((x) => compress(x, 1)), 1), w };
}

/** The decryption noise per coefficient: w − ⌈q/2⌋·(true bit), centred. Correct while every |value| < q/4. */
export function decryptionNoise(w: Poly, m: Uint8Array): number[] {
  const bits = byteDecode(m, 1);
  return Array.from(w, (x, i) => centred(x - decompress(bits[i], 1), KYBER_Q));
}

export interface KemKeys {
  ek: Uint8Array;
  dk: Uint8Array;
  pke: PkeKeys;
}

/** ML-KEM.KeyGen from 32-byte seeds d and z: dk = (dk_PKE, ek, H(ek), z). */
export function kemKeyGen(d: Uint8Array, z: Uint8Array, p: MlKemParams, noise?: NoiseOverride): KemKeys {
  const pke = pkeKeyGen(d, p, noise);
  const dk = concatBytes(pke.dk, pke.ek, sha256(pke.ek), z);
  return { ek: pke.ek, dk, pke };
}

/** G(m ‖ H(ek)) → (K, r), with SHA-256 standing in for SHA3-512. */
function deriveKeyAndCoins(m: Uint8Array, h: Uint8Array): { K: Uint8Array; r: Uint8Array } {
  const g = expand(concatBytes(tag('K'), m, h), 64);
  return { K: g.slice(0, 32), r: g.slice(32) };
}

/** ML-KEM.Encaps with a chosen 32-byte message m (random in real use): returns the shared key and ciphertext. */
export function kemEncaps(ek: Uint8Array, m: Uint8Array, p: MlKemParams, noise?: NoiseOverride): { K: Uint8Array; c: Uint8Array; enc: PkeCiphertext } {
  const { K, r } = deriveKeyAndCoins(m, sha256(ek));
  const enc = pkeEncrypt(ek, m, r, p, noise);
  return { K, c: enc.c, enc };
}

/**
 * ML-KEM.Decaps: decrypt, re-encrypt with the coins the message implies, and accept only if the
 * ciphertext matches (the Fujisaki–Okamoto check). On a mismatch the result is a pseudorandom key
 * from z and c, so a tampered or failed ciphertext gives a key that does not match.
 */
export function kemDecaps(dk: Uint8Array, c: Uint8Array, p: MlKemParams, noise?: NoiseOverride): { K: Uint8Array; accepted: boolean; m: Uint8Array; w: Poly } {
  const dkPke = dk.subarray(0, 384 * p.k);
  const ek = dk.subarray(384 * p.k, 768 * p.k + 32);
  const h = dk.subarray(768 * p.k + 32, 768 * p.k + 64);
  const z = dk.subarray(768 * p.k + 64);
  const { m, w } = pkeDecrypt(dkPke, c, p);
  const { K, r } = deriveKeyAndCoins(m, h);
  const again = pkeEncrypt(ek, m, r, p, noise);
  const accepted = bytesEqual(again.c, c);
  return { K: accepted ? K : sha256(concatBytes(tag('J'), z, c)), accepted, m, w };
}

// ---------------------------------------------------------------------------------------------
// The primal attack: LWE with a small secret, through Kannan's embedding and LLL
// ---------------------------------------------------------------------------------------------

export interface LweInstance {
  n: number;
  m: number;
  q: number;
  eta: number;
  A: number[][];
  b: number[];
  /** The planted secret and noise (the attacker never sees these). */
  s: number[];
  e: number[];
}

/** An LWE instance with a small secret, as in Kyber: s and e both from the centred binomial with parameter η. */
export function makeLweInstance(rng: Rng, n: number, m: number, q: number, eta = 2): LweInstance {
  const A = Array.from({ length: m }, () => Array.from({ length: n }, () => randomInt(rng, q)));
  const s = Array.from({ length: n }, () => cbd(rng, eta));
  const e = Array.from({ length: m }, () => cbd(rng, eta));
  const As = matVec(A, s, q);
  return { n, m, q, eta, A, b: As.map((x, i) => modq(x + e[i], q)), s, e };
}

/**
 * The embedding basis, of dimension m + n + 1 (rows):
 *   q·eᵢ               for i < m           (wrap-around mod q)
 *   (−A[·][j], eⱼ, 0)  for each unknown j
 *   (b, 0, 1)
 * The combination b − Σ sⱼ·A[·][j] + q·(…) = (e, s, 1) is a lattice vector, and an unusually short one.
 */
export function embeddingBasis(inst: Pick<LweInstance, 'n' | 'm' | 'q' | 'A' | 'b'>): bigint[][] {
  const { n, m, q, A, b } = inst;
  const dim = m + n + 1;
  const rows: bigint[][] = [];
  for (let i = 0; i < m; i++) {
    const r = new Array(dim).fill(ZERO);
    r[i] = BigInt(q);
    rows.push(r);
  }
  for (let j = 0; j < n; j++) {
    const r = new Array(dim).fill(ZERO);
    for (let i = 0; i < m; i++) r[i] = BigInt(modq(-A[i][j], q));
    r[m + j] = ONE;
    rows.push(r);
  }
  const last = new Array(dim).fill(ZERO);
  for (let i = 0; i < m; i++) last[i] = BigInt(b[i]);
  last[dim - 1] = ONE;
  rows.push(last);
  return rows;
}

/**
 * Look through a reduced basis for a row ±(e, s, 1) with every entry of e and s at most `bound` in size;
 * that row is the answer (and As + e ≡ b holds automatically for any lattice vector ending in 1).
 */
export function recoverSecret(inst: Pick<LweInstance, 'n' | 'm' | 'q' | 'A' | 'b'>, basis: readonly (readonly bigint[])[], bound: number): { s: number[]; e: number[]; row: number } | null {
  const { n, m } = inst;
  for (let row = 0; row < basis.length; row++) {
    const v = basis[row].map(Number);
    const last = v[m + n];
    if (last !== 1 && last !== -1) continue;
    const signed = v.map((x) => x * last);
    const e = signed.slice(0, m);
    const s = signed.slice(m, m + n);
    if (e.every((x) => Math.abs(x) <= bound) && s.every((x) => Math.abs(x) <= bound) && checkLwe(inst, s, e)) return { s, e, row };
  }
  return null;
}

/** Whether A·s + e ≡ b (mod q). */
export function checkLwe(inst: Pick<LweInstance, 'q' | 'A' | 'b'>, s: readonly number[], e: readonly number[]): boolean {
  const As = matVec(inst.A, s, inst.q);
  return As.every((x, i) => modq(x + e[i] - inst.b[i], inst.q) === 0);
}

/** The demo's attack sizes: m = 2n equations, q = 97, η = 2. */
export const ATTACK_Q = 97;
export const attackEquations = (n: number) => 2 * n;
/** δ for the attack's LLL: closer to 1 gives shorter vectors for a little more work. */
export const ATTACK_DELTA = 0.99;

/**
 * A least-squares straight line through (log x, log y): y ≈ c·x^k. A crude fit for extrapolating
 * measured running times. Null with fewer than two usable points (positive x and y, distinct x).
 */
export function fitPowerLaw(points: readonly (readonly [number, number])[]): { exponent: number; coefficient: number; predict: (x: number) => number } | null {
  const usable = points.filter(([x, y]) => x > 0 && y > 0 && Number.isFinite(x) && Number.isFinite(y)).map(([x, y]) => [Math.log(x), Math.log(y)] as const);
  if (usable.length < 2) return null;
  const mx = usable.reduce((s, p) => s + p[0], 0) / usable.length;
  const my = usable.reduce((s, p) => s + p[1], 0) / usable.length;
  let sxx = 0;
  let sxy = 0;
  for (const [x, y] of usable) {
    sxx += (x - mx) ** 2;
    sxy += (x - mx) * (y - my);
  }
  if (sxx < 1e-12) return null;
  const exponent = sxy / sxx;
  const coefficient = Math.exp(my - exponent * mx);
  return { exponent, coefficient, predict: (x: number) => coefficient * x ** exponent };
}
