/**
 * Bilinear schemes for multiplying small matrices.
 *
 * A scheme of size m × n × p with r products computes C = AB, where A is m × n and B is n × p. Product k is
 * (row k of u, dotted with the entries of A) × (row k of v, dotted with the entries of B), and entry c of
 * the answer is the sum over k of w[k][c] times product k. Entries are numbered along the rows.
 *
 * Everything here is exact: coefficients are integers. A scheme whose true coefficients are halves or
 * complex halves stores twice their real and imaginary parts and sets `scale` to 2.
 */
export interface Scheme {
  m: number;
  n: number;
  p: number;
  u: number[][];
  v: number[][];
  w: number[][];
  /** Imaginary parts, for a scheme over the complex numbers. */
  im?: { u: number[][]; v: number[][]; w: number[][] };
  /** The stored coefficients are this many times the true ones. Default 1. */
  scale?: number;
  /** Works only when arithmetic is done modulo 2. */
  mod2?: boolean;
}

export const rankOf = (s: Scheme): number => s.u.length;

/** The schoolbook scheme: one product for each triple (i, j, k). */
export function schoolbookScheme(m: number, n: number, p: number): Scheme {
  const u: number[][] = [];
  const v: number[][] = [];
  const w: number[][] = [];
  for (let i = 0; i < m; i++)
    for (let k = 0; k < p; k++)
      for (let j = 0; j < n; j++) {
        u.push(unit(m * n, i * n + j));
        v.push(unit(n * p, j * p + k));
        w.push(unit(m * p, i * p + k));
      }
  return { m, n, p, u, v, w };
}

const unit = (size: number, at: number): number[] => Array.from({ length: size }, (_, i) => (i === at ? 1 : 0));

/** Volker Strassen's seven products (1969). */
export const STRASSEN: Scheme = {
  m: 2, n: 2, p: 2,
  u: [[1, 0, 0, 1], [0, 0, 1, 1], [1, 0, 0, 0], [0, 0, 0, 1], [1, 1, 0, 0], [-1, 0, 1, 0], [0, 1, 0, -1]],
  v: [[1, 0, 0, 1], [1, 0, 0, 0], [0, 1, 0, -1], [-1, 0, 1, 0], [0, 0, 0, 1], [1, 1, 0, 0], [0, 0, 1, 1]],
  w: [[1, 0, 0, 1], [0, 0, 1, -1], [0, 1, 0, 1], [1, 0, 1, 0], [-1, 1, 0, 0], [0, 0, 0, 1], [1, 0, 0, 0]],
};

/** Shmuel Winograd's form of the seven products, whose sums can be shared so that 15 additions are enough. */
export const WINOGRAD: Scheme = {
  m: 2, n: 2, p: 2,
  u: [[1, 0, 0, 0], [0, 1, 0, 0], [1, 1, -1, -1], [0, 0, 0, 1], [0, 0, 1, 1], [-1, 0, 1, 1], [1, 0, -1, 0]],
  v: [[1, 0, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1], [1, -1, -1, 1], [-1, 1, 0, 0], [1, -1, 0, 1], [0, -1, 0, 1]],
  w: [[1, 1, 1, 1], [1, 0, 0, 0], [0, 1, 0, 0], [0, 0, -1, 0], [0, 1, 0, 1], [0, 1, 1, 1], [0, 0, 1, 1]],
};

export interface Wrong {
  /** Entry of A, entry of B and entry of C. */
  a: number;
  b: number;
  c: number;
  /** How many times a·b appears in c, and how many times it should. */
  got: number;
  want: number;
}

/** Does a[i, j]·b[j′, k] belong in c[i′, k′]? */
export function wanted(s: { m: number; n: number; p: number }, a: number, b: number, c: number): number {
  const i = Math.floor(a / s.n);
  const j = a % s.n;
  const j2 = Math.floor(b / s.p);
  const k = b % s.p;
  return j === j2 && c === i * s.p + k ? 1 : 0;
}

/** The whole tensor a scheme computes, as a flat list indexed [a][b][c], times scale³. */
export function tensorOf(s: Scheme): { re: Float64Array; im: Float64Array | null; dims: [number, number, number] } {
  const dims: [number, number, number] = [s.m * s.n, s.n * s.p, s.m * s.p];
  const [da, db, dc] = dims;
  const re = new Float64Array(da * db * dc);
  const im = s.im ? new Float64Array(da * db * dc) : null;
  for (let k = 0; k < s.u.length; k++) {
    for (let a = 0; a < da; a++) {
      const ur = s.u[k][a];
      const ui = s.im?.u[k][a] ?? 0;
      if (!ur && !ui) continue;
      for (let b = 0; b < db; b++) {
        const vr = s.v[k][b];
        const vi = s.im?.v[k][b] ?? 0;
        if (!vr && !vi) continue;
        const xr = ur * vr - ui * vi;
        const xi = ur * vi + ui * vr;
        const base = (a * db + b) * dc;
        for (let c = 0; c < dc; c++) {
          const wr = s.w[k][c];
          const wi = s.im?.w[k][c] ?? 0;
          re[base + c] += xr * wr - xi * wi;
          if (im) im[base + c] += xr * wi + xi * wr;
        }
      }
    }
  }
  return { re, im, dims };
}

/** Every place where the scheme differs from the true product; empty exactly when the scheme is correct. */
export function wrongEntries(s: Scheme): Wrong[] {
  const { re, im, dims: [da, db, dc] } = tensorOf(s);
  const unitSize = (s.scale ?? 1) ** 3;
  const out: Wrong[] = [];
  for (let a = 0; a < da; a++)
    for (let b = 0; b < db; b++)
      for (let c = 0; c < dc; c++) {
        const at = (a * db + b) * dc + c;
        const want = wanted(s, a, b, c);
        let got = re[at] / unitSize;
        if (s.mod2) got = ((got % 2) + 2) % 2;
        if (got !== want || (im && im[at] !== 0)) out.push({ a, b, c, got, want });
      }
  return out;
}

export const isCorrect = (s: Scheme): boolean => wrongEntries(s).length === 0;

const count = (row: readonly number[], im?: readonly number[]): number => row.reduce((t, x, i) => t + (x || im?.[i] ? 1 : 0), 0);

/** Additions when every sum is worked out from scratch: Strassen's 18. */
export function plainAdditions(s: Scheme): number {
  const before = (rows: number[][], im?: number[][]) => rows.reduce((t, r, k) => t + Math.max(0, count(r, im?.[k]) - 1), 0);
  let after = 0;
  for (let c = 0; c < s.m * s.p; c++) after += Math.max(0, s.w.filter((row, k) => row[c] || s.im?.w[k][c]).length - 1);
  return before(s.u, s.im?.u) + before(s.v, s.im?.v) + after;
}

/** The exponent a scheme gives when used on blocks inside blocks: 3 log r / log(mnp). */
export function exponentOf(m: number, n: number, p: number, r: number): number {
  return (3 * Math.log(r)) / Math.log(m * n * p);
}

/** Multiply two matrices of numbers with a real scheme. Matrices are flat, along the rows. */
export function applyScheme(s: Scheme, a: readonly number[], b: readonly number[]): { c: number[]; products: number[] } {
  const d = (s.scale ?? 1) ** 3;
  const dot = (x: readonly number[], y: readonly number[]) => x.reduce((t, xi, i) => t + (xi ? xi * y[i] : 0), 0);
  const products = s.u.map((row, k) => dot(row, a) * dot(s.v[k], b));
  const c = Array.from({ length: s.m * s.p }, (_, j) => products.reduce((t, x, k) => t + (s.w[k][j] ? s.w[k][j] * x : 0), 0) / d);
  return { c, products };
}

/** The plain definition: row times column. */
export function multiply(m: number, n: number, p: number, a: readonly number[], b: readonly number[]): number[] {
  const c = new Array<number>(m * p).fill(0);
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) for (let k = 0; k < p; k++) c[i * p + k] += a[i * n + j] * b[j * p + k];
  return c;
}

/** The scheme for (m m′) × (n n′) × (p p′) made by using `t` inside each product of `s`. */
export function nest(s: Scheme, t: Scheme): Scheme {
  const kron = (x: number[], xr: number, xc: number, y: number[], yr: number, yc: number) => {
    const out = new Array<number>(x.length * y.length);
    for (let i = 0; i < xr; i++) for (let j = 0; j < xc; j++) for (let k = 0; k < yr; k++) for (let l = 0; l < yc; l++) out[(i * yr + k) * xc * yc + j * yc + l] = x[i * xc + j] * y[k * yc + l];
    return out;
  };
  const both = (x: number[][], xr: number, xc: number, y: number[][], yr: number, yc: number) => x.flatMap((r) => y.map((q) => kron(r, xr, xc, q, yr, yc)));
  return {
    m: s.m * t.m, n: s.n * t.n, p: s.p * t.p,
    u: both(s.u, s.m, s.n, t.u, t.m, t.n),
    v: both(s.v, s.n, s.p, t.v, t.n, t.p),
    w: both(s.w, s.m, s.p, t.w, t.m, t.p),
    mod2: s.mod2 || t.mod2 || undefined,
  };
}

const transpose = (x: readonly number[], rows: number, cols: number): number[] => Array.from({ length: x.length }, (_, i) => x[(i % rows) * cols + Math.floor(i / rows)]);

/**
 * Turn an m × n × p scheme into an n × p × m scheme with the same number of products. The trace of ABC does
 * not change when A, B and C are cycled, so the three sides of a scheme can take turns.
 */
export function rotate(s: Scheme): Scheme {
  const { m, n, p } = s;
  return {
    m: n, n: p, p: m,
    u: s.v.map((r) => [...r]),
    v: s.w.map((r) => transpose(r, m, p)),
    w: s.u.map((r) => transpose(r, m, n)),
    mod2: s.mod2,
  };
}

/** Reverse the roles through (AB)ᵀ = BᵀAᵀ: an m × n × p scheme becomes p × n × m. */
export function flipOver(s: Scheme): Scheme {
  const { m, n, p } = s;
  return {
    m: p, n, p: m,
    u: s.v.map((r) => transpose(r, n, p)),
    v: s.u.map((r) => transpose(r, m, n)),
    w: s.w.map((r) => transpose(r, m, p)),
    mod2: s.mod2,
  };
}

/** Two-by-two integer matrices with determinant ±1, so that the inverse is whole too. */
export type Unimodular = readonly [number, number, number, number];
export const inverse2 = ([a, b, c, d]: Unimodular): Unimodular => {
  const det = a * d - b * c;
  if (det !== 1 && det !== -1) throw new Error('determinant must be 1 or -1');
  return [d * det, -b * det, -c * det, a * det].map((x) => x + 0) as unknown as Unimodular;
};
const mul2 = (x: readonly number[], y: readonly number[]) => multiply(2, 2, 2, x, y);

/**
 * Change coordinates in a 2 × 2 × 2 scheme. Since (PAQ⁻¹)(QBR⁻¹) = P(AB)R⁻¹, running a scheme on PAQ⁻¹
 * and QBR⁻¹ and undoing P and R at the end multiplies A and B. The result is a new scheme.
 */
export function changeBasis(s: Scheme, P: Unimodular, Q: Unimodular, R: Unimodular): Scheme {
  const t = (x: readonly number[]) => transpose(x, 2, 2);
  const [Pi, Qi, Ri] = [inverse2(P), inverse2(Q), inverse2(R)];
  // A coefficient matrix U reads off the sum of U∘X. Reading U from PAQ⁻¹ is reading PᵀUQ⁻ᵀ from A.
  return {
    ...s,
    u: s.u.map((x) => mul2(mul2(t(P), x), t(Qi))),
    v: s.v.map((x) => mul2(mul2(t(Q), x), t(Ri))),
    w: s.w.map((x) => mul2(mul2(Pi, x), R)),
  };
}
