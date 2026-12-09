/**
 * The signature of a knot, two ways.
 *
 * From a Seifert matrix V: σ = signature of the symmetric matrix V + Vᵀ (positive minus negative
 * eigenvalues), computed exactly by congruence over the rationals in BigInt arithmetic.
 *
 * From any diagram, by Gordon and Litherland's formula (Invent. Math. 47, 1978): shade the regions of
 * the diagram like a chessboard. The Goeritz matrix G records, for each pair of white regions, the
 * crossings where they meet, each counted with an incidence sign η = ±1; then σ = sign(G′) − μ, where
 * G′ drops one white region and μ adds η over the crossings of "type II" (those where the oriented
 * smoothing joins the white corners). |det G′| is also the determinant of the knot.
 */
import { type Diagram, faces, isInPos } from './diagram';

// ---------------------------------------------------------------------------
// Exact signature of a symmetric integer matrix
// ---------------------------------------------------------------------------

interface Frac {
  n: bigint;
  d: bigint;
}
const Z = BigInt(0);
const gcd = (a: bigint, b: bigint): bigint => {
  a = a < Z ? -a : a;
  b = b < Z ? -b : b;
  while (b !== Z) [a, b] = [b, a % b];
  return a;
};
function fr(n: bigint, d: bigint = BigInt(1)): Frac {
  if (d < Z) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d) || BigInt(1);
  return { n: n / g, d: d / g };
}
const fsub = (a: Frac, b: Frac) => fr(a.n * b.d - b.n * a.d, a.d * b.d);
const fadd = (a: Frac, b: Frac) => fr(a.n * b.d + b.n * a.d, a.d * b.d);
const fmul = (a: Frac, b: Frac) => fr(a.n * b.n, a.d * b.d);
const fdiv = (a: Frac, b: Frac) => fr(a.n * b.d, a.d * b.n);

/** Signature (number of positive minus negative eigenvalues) and nullity of a symmetric matrix. */
export function symmetricSignature(m: readonly (readonly number[])[]): { signature: number; nullity: number } {
  const n = m.length;
  const a: Frac[][] = m.map((row) => row.map((v) => fr(BigInt(v))));
  let pos = 0;
  let negc = 0;
  let size = n;
  for (let k = 0; k < size; k++) {
    if (a[k][k].n === Z) {
      let j = k + 1;
      while (j < size && a[j][j].n === Z) j++;
      if (j < size) {
        [a[k], a[j]] = [a[j], a[k]];
        for (const row of a) [row[k], row[j]] = [row[j], row[k]];
      } else {
        j = k + 1;
        while (j < size && a[k][j].n === Z) j++;
        if (j === size) {
          // Row k is zero: a null direction. Move it to the end and shrink.
          [a[k], a[size - 1]] = [a[size - 1], a[k]];
          for (const row of a) [row[k], row[size - 1]] = [row[size - 1], row[k]];
          size--;
          k--;
          continue;
        }
        // Add row/column j to k: the new diagonal entry is 2·a[k][j] ≠ 0.
        for (let c = 0; c < n; c++) a[k][c] = fadd(a[k][c], a[j][c]);
        for (let r = 0; r < n; r++) a[r][k] = fadd(a[r][k], a[r][j]);
      }
    }
    const p = a[k][k];
    if (p.n > Z) pos++;
    else negc++;
    for (let i = k + 1; i < size; i++) {
      if (a[i][k].n === Z) continue;
      const f = fdiv(a[i][k], p);
      for (let j = k; j < size; j++) a[i][j] = fsub(a[i][j], fmul(f, a[k][j]));
      for (let j = k; j < size; j++) a[j][i] = a[i][j];
      a[i][k] = fr(Z);
      a[k][i] = fr(Z);
    }
  }
  return { signature: pos - negc, nullity: n - pos - negc };
}

/** Signature of a knot from a Seifert matrix: sign(V + Vᵀ). */
export function signatureFromSeifert(V: readonly (readonly number[])[]): number {
  return symmetricSignature(V.map((row, i) => row.map((v, j) => v + V[j][i]))).signature;
}

/**
 * The Levine–Tristram signature σ_ω = sign((1 − ω)V + (1 − ω̄)Vᵀ) at ω = e^(iθ), by eigenvalues of
 * the Hermitian matrix in floating point (for plotting only).
 */
export function tristramLevine(V: readonly (readonly number[])[], theta: number): number {
  const n = V.length;
  if (n === 0) return 0;
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  // (1 − ω)V + (1 − ω̄)Vᵀ = (1 − c)(V + Vᵀ) + i·s(Vᵀ − V)·(−1)… written as a real symmetric 2n×2n matrix.
  const re = V.map((row, i) => row.map((v, j) => (1 - c) * (v + V[j][i])));
  const im = V.map((row, i) => row.map((v, j) => s * (v - V[j][i])));
  // Hermitian H = re + i·im with im antisymmetric; the real form [[re, −im], [im, re]] has each eigenvalue twice.
  const big = Array.from({ length: 2 * n }, (_, i) =>
    Array.from({ length: 2 * n }, (_, j) => {
      const r = i % n, cc = j % n;
      if (i < n && j < n) return re[r][cc];
      if (i >= n && j >= n) return re[r][cc];
      if (i < n && j >= n) return -im[r][cc];
      return im[r][cc];
    }),
  );
  const ev = jacobiEigenvalues(big);
  const tol = 1e-9 * Math.max(1, ...ev.map(Math.abs));
  return (ev.filter((e) => e > tol).length - ev.filter((e) => e < -tol).length) / 2;
}

/** Eigenvalues of a real symmetric matrix by cyclic Jacobi rotations. */
export function jacobiEigenvalues(m: readonly (readonly number[])[]): number[] {
  const n = m.length;
  const a = m.map((r) => r.slice());
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
    if (off < 1e-22) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-300) continue;
      const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
      const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
      const c = 1 / Math.sqrt(t * t + 1);
      const s = t * c;
      for (let k = 0; k < n; k++) {
        const akp = a[k][p], akq = a[k][q];
        a[k][p] = c * akp - s * akq;
        a[k][q] = s * akp + c * akq;
      }
      for (let k = 0; k < n; k++) {
        const apk = a[p][k], aqk = a[q][k];
        a[p][k] = c * apk - s * aqk;
        a[q][k] = s * apk + c * aqk;
      }
    }
  }
  return a.map((r, i) => r[i]);
}

// ---------------------------------------------------------------------------
// Goeritz matrix and the Gordon–Litherland formula
// ---------------------------------------------------------------------------

export interface Goeritz {
  /** Index of the face at each corner of each crossing: corner k lies between positions k and k+1. */
  cornerFace: number[][];
  /** Colour of each face: true = white (the faces the matrix is built from). */
  white: boolean[];
  /** The full Goeritz matrix on white faces (rows sum to zero). */
  matrix: number[][];
  /** White face index → row of the matrix. */
  whiteIndex: number[];
  eta: (1 | -1)[];
  typeII: boolean[];
  /** Correction term μ = Σ η over type II crossings. */
  mu: number;
  signature: number;
  determinant: number;
}

/**
 * Builds the Goeritz matrix of a connected diagram. White faces are the colour class containing the
 * corners between positions 0 and 1 of crossing 0, unless `flip`.
 */
export function goeritz(d: Diagram, flip = false): Goeritz {
  const fs = faces(d);
  const n = d.x.length;
  const cornerFace = d.x.map(() => [0, 0, 0, 0]);
  // The face walk arrives at a crossing at position p + 1 and leaves at position p (a left turn), so
  // the face fills the corner between positions p and p + 1: corner index p.
  fs.forEach((f, fi) => f.forEach(([i, p]) => (cornerFace[i][p] = fi)));
  // Chessboard colouring: corners k and k+1 at a crossing have opposite colours.
  const colour = new Array(fs.length).fill(-1);
  colour[cornerFace[0]?.[0] ?? 0] = flip ? 1 : 0;
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
      const f = cornerFace[i][k];
      const g = cornerFace[i][(k + 1) % 4];
      if (colour[f] >= 0 && colour[g] < 0) {
        colour[g] = 1 - colour[f];
        changed = true;
      } else if (colour[g] >= 0 && colour[f] < 0) {
        colour[f] = 1 - colour[g];
        changed = true;
      }
    }
  }
  const white = colour.map((c) => c === 0);
  const whiteIndex = new Array(fs.length).fill(-1);
  let w = 0;
  white.forEach((isW, f) => {
    if (isW) whiteIndex[f] = w++;
  });
  const matrix = Array.from({ length: w }, () => new Array(w).fill(0));
  const eta: (1 | -1)[] = [];
  const typeII: boolean[] = [];
  let mu = 0;
  d.x.forEach((_, i) => {
    // White corners are 0 and 2, or 1 and 3.
    const wc = white[cornerFace[i][0]] ? 0 : 1;
    const e: 1 | -1 = wc === 0 ? 1 : -1;
    eta.push(e);
    const f1 = whiteIndex[cornerFace[i][wc]];
    const f2 = whiteIndex[cornerFace[i][wc + 2]];
    if (f1 !== f2) {
      matrix[f1][f2] -= e;
      matrix[f2][f1] -= e;
      matrix[f1][f1] += e;
      matrix[f2][f2] += e;
    }
    // A white corner between an incoming and an outgoing edge: the oriented smoothing runs round it.
    const mixed = isInPos(d.sign[i], wc) !== isInPos(d.sign[i], (wc + 1) % 4);
    typeII.push(mixed);
    if (mixed) mu += e;
  });
  const reduced = matrix.slice(1).map((r) => r.slice(1));
  const sig = symmetricSignature(reduced).signature;
  return { cornerFace, white, matrix, whiteIndex, eta, typeII, mu, signature: sig - mu, determinant: Math.abs(detSmall(reduced)) };
}

function detSmall(m: number[][]): number {
  const n = m.length;
  if (n === 0) return 1;
  const a = m.map((r) => r.map((v) => BigInt(v)));
  let sign = BigInt(1);
  let prev = BigInt(1);
  for (let k = 0; k < n - 1; k++) {
    if (a[k][k] === Z) {
      let r = k + 1;
      while (r < n && a[r][k] === Z) r++;
      if (r === n) return 0;
      [a[k], a[r]] = [a[r], a[k]];
      sign = -sign;
    }
    for (let i = k + 1; i < n; i++) for (let j = k + 1; j < n; j++) a[i][j] = (a[i][j] * a[k][k] - a[i][k] * a[k][j]) / prev;
    prev = a[k][k];
  }
  return Number(sign * a[n - 1][n - 1]);
}

/** The signature of a knot diagram, by Gordon–Litherland (crossingless diagrams give 0). */
export function signature(d: Diagram): number {
  if (d.x.length === 0) return 0;
  return goeritz(d).signature;
}
