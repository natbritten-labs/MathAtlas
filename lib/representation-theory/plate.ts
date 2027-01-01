/**
 * The notes of a square brass plate whose edges are free, and how the eight symmetries of the square act on them.
 *
 * A thin plate (Kirchhoff) has the energy
 *   U = D/2 ∫ w_xx² + w_yy² + 2ν w_xx w_yy + 2(1 − ν) w_xy²,
 * and its notes are the shapes that make U stationary while ∫w² stays the same. Walther Ritz found them in 1909 by
 * trying sums of simple shapes. Here the simple shapes are products of Legendre polynomials on [−1, 1]², sorted
 * beforehand by what the eight symmetries do to them, so that each kind is a small problem of its own.
 */

import { D4_ELEMENTS } from './symmetry-actions';

/** Poisson's ratio of brass. Published values run from about 0.33 to 0.37. */
export const BRASS = 0.34;
/** Polynomials of degree 0 to 27 along each side */
const DEGREES = 28;
const HALF = DEGREES / 2;

/** Rows of the character table, in the order and with the names of the lesson on character tables */
export const KINDS = ['trivial', 'sign', 'χ₂', 'χ₃', 'standard'] as const;
/** One row for each kind, one column for each of e, r, r², r³, s, rs, r²s, r³s */
export const CHARACTERS = [
  [1, 1, 1, 1, 1, 1, 1, 1],
  [1, 1, 1, 1, -1, -1, -1, -1],
  [1, -1, 1, -1, 1, -1, 1, -1],
  [1, -1, 1, -1, -1, 1, -1, 1],
  [2, 0, -2, 0, 0, 0, 0, 0],
];

/** How far each point of the plate stands from rest. Both coordinates run from −1 to 1, with y up. */
type Motion = (x: number, y: number) => number;

/** The motion `w` carried along by symmetry number `g` of the square */
export function carried(w: Motion, g: number): Motion {
  // The value at p comes from g⁻¹p, and these matrices are turned backwards by transposing them
  const [a, b, c, d] = D4_ELEMENTS[g].matrix;
  return (x, y) => w(a * x + c * y, b * x + d * y);
}

/** The part of a motion that belongs to one kind: size/8 × Σ character(g) · (g carried) */
export function partOf(w: Motion, kind: number): Motion {
  const row = CHARACTERS[kind];
  const moved = D4_ELEMENTS.map((_, g) => carried(w, g));
  return (x, y) => (row[0] / 8) * moved.reduce((sum, m, g) => sum + row[g] * m(x, y), 0);
}

/** Legendre polynomials at x, scaled so that ∫p² = 1 over [−1, 1] */
export function legendre(x: number): Float64Array {
  const p = new Float64Array(DEGREES);
  p[0] = 1;
  p[1] = x;
  for (let n = 1; n + 1 < DEGREES; n++) p[n + 1] = ((2 * n + 1) * x * p[n] - n * p[n - 1]) / (n + 1);
  return p.map((v, n) => v * Math.sqrt(n + 0.5));
}

/** The derivative of each scaled polynomial, written in the scaled polynomials: P′ₙ = Σ (2k + 1) Pₖ over k = n − 1, n − 3, … */
function slopes(): Float64Array[] {
  return Array.from({ length: DEGREES }, (_, n) => {
    const row = new Float64Array(DEGREES);
    for (let k = n - 1; k >= 0; k -= 2) row[k] = (2 * k + 1) * Math.sqrt((n + 0.5) / (k + 0.5));
    return row;
  });
}

/** Energies between one polynomial and another along one side */
function tables() {
  const first = slopes();
  const second = first.map((row) => {
    const out = new Float64Array(DEGREES);
    row.forEach((v, k) => { if (v) first[k].forEach((u, j) => { out[j] += v * u; }); });
    return out;
  });
  const dot = (a: Float64Array, b: Float64Array) => a.reduce((s, v, i) => s + v * b[i], 0);
  const table = (f: (i: number, k: number) => number) => Array.from({ length: DEGREES }, (_, i) => Float64Array.from({ length: DEGREES }, (_, k) => f(i, k)));
  return {
    bend: table((i, k) => dot(second[i], second[k])),
    tilt: table((i, k) => dot(first[i], first[k])),
    /** ∫ pᵢ″ pₖ */
    cross: table((i, k) => second[i][k]),
  };
}

/** Eigenvalues, rising, and eigenvectors of a symmetric matrix: Householder's reduction, then QL with shifts (EISPACK's tred2 and tql2). `a` is used up. */
function eigen(a: Float64Array, n: number): { values: Float64Array; vectors: Float64Array } {
  const d = new Float64Array(n), e = new Float64Array(n);
  for (let i = n - 1; i > 0; i--) {
    const l = i;
    let h = 0;
    if (l > 1) {
      let scale = 0;
      for (let k = 0; k < l; k++) scale += Math.abs(a[i * n + k]);
      if (scale === 0) e[i] = a[i * n + l - 1];
      else {
        for (let k = 0; k < l; k++) { a[i * n + k] /= scale; h += a[i * n + k] ** 2; }
        const f = a[i * n + l - 1], g = f >= 0 ? -Math.sqrt(h) : Math.sqrt(h);
        e[i] = scale * g;
        h -= f * g;
        a[i * n + l - 1] = f - g;
        // p = A u / h, using the lower half only
        for (let j = 0; j < l; j++) e[j] = 0;
        for (let j = 0; j < l; j++) {
          const u = a[i * n + j];
          a[j * n + i] = u / h;
          let s = e[j] + a[j * n + j] * u;
          for (let k = 0; k < j; k++) { const v = a[j * n + k]; s += v * a[i * n + k]; e[k] += v * u; }
          e[j] = s;
        }
        let both = 0;
        for (let j = 0; j < l; j++) { e[j] /= h; both += e[j] * a[i * n + j]; }
        const hh = both / (h + h);
        for (let j = 0; j < l; j++) e[j] -= hh * a[i * n + j];
        for (let j = 0; j < l; j++) {
          const u = a[i * n + j], g2 = e[j];
          for (let k = 0; k <= j; k++) a[j * n + k] -= u * e[k] + g2 * a[i * n + k];
        }
      }
    } else e[i] = a[i * n + l - 1];
    d[i] = h;
  }
  d[0] = e[0] = 0;
  const g = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    if (d[i] !== 0) {
      g.fill(0, 0, i);
      for (let k = 0; k < i; k++) { const u = a[i * n + k]; for (let j = 0; j < i; j++) g[j] += u * a[k * n + j]; }
      for (let k = 0; k < i; k++) { const u = a[k * n + i]; for (let j = 0; j < i; j++) a[k * n + j] -= g[j] * u; }
    }
    d[i] = a[i * n + i];
    a[i * n + i] = 1;
    for (let j = 0; j < i; j++) a[j * n + i] = a[i * n + j] = 0;
  }
  // Rotations act on rows that lie together in memory
  const v = new Float64Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) v[j * n + i] = a[i * n + j];
  for (let i = 1; i < n; i++) e[i - 1] = e[i];
  e[n - 1] = 0;
  for (let l = 0; l < n; l++) {
    for (;;) {
      let m = l;
      while (m < n - 1 && Math.abs(e[m]) > Number.EPSILON * (Math.abs(d[m]) + Math.abs(d[m + 1]))) m++;
      if (m === l) break;
      let q = (d[l + 1] - d[l]) / (2 * e[l]);
      let r = Math.hypot(q, 1);
      q = d[m] - d[l] + e[l] / (q + (q >= 0 ? r : -r));
      let s = 1, c = 1, p = 0, i = m - 1;
      for (; i >= l; i--) {
        const f = s * e[i], b = c * e[i];
        r = e[i + 1] = Math.hypot(f, q);
        if (r === 0) { d[i + 1] -= p; e[m] = 0; break; }
        s = f / r;
        c = q / r;
        q = d[i + 1] - p;
        r = (d[i] - q) * s + 2 * c * b;
        p = s * r;
        d[i + 1] = q + p;
        q = c * r - b;
        const [lo, hi] = [i * n, (i + 1) * n];
        for (let k = 0; k < n; k++) { const t = v[hi + k]; v[hi + k] = s * v[lo + k] + c * t; v[lo + k] = c * v[lo + k] - s * t; }
      }
      if (r === 0 && i >= l) continue;
      d[l] -= p;
      e[l] = q;
      e[m] = 0;
    }
  }
  const order = Array.from(d.keys()).sort((i, j) => d[i] - d[j]);
  const vectors = new Float64Array(n * n);
  order.forEach((from, to) => vectors.set(v.subarray(from * n, (from + 1) * n), to * n));
  return { values: Float64Array.from(order, (i) => d[i]), vectors };
}

/** A shape as a table of weights: w(x, y) = Σ c[i·DEGREES + k] pᵢ(x) pₖ(y), with ∫w² = 1 */
export type Shape = Float64Array;

export function at(shape: Shape, x: number, y: number): number {
  const p = legendre(x), q = legendre(y);
  let sum = 0;
  for (let i = 0; i < DEGREES; i++) for (let k = 0; k < DEGREES; k++) sum += shape[i * DEGREES + k] * p[i] * q[k];
  return sum;
}

/** The shape at n × n points, row by row from y = −1, with the first and last on the edges */
export function sampled(shape: Shape, n: number): Float32Array {
  const p = Array.from({ length: n }, (_, i) => legendre((2 * i) / (n - 1) - 1));
  const out = new Float32Array(n * n);
  const across = new Float64Array(DEGREES);
  for (let row = 0; row < n; row++) {
    across.fill(0);
    for (let i = 0; i < DEGREES; i++) for (let k = 0; k < DEGREES; k++) across[i] += shape[i * DEGREES + k] * p[row][k];
    for (let x = 0; x < n; x++) {
      let sum = 0;
      for (let i = 0; i < DEGREES; i++) sum += across[i] * p[x][i];
      out[row * n + x] = sum;
    }
  }
  return out;
}

/** The shape carried along by symmetry number `g`. Pₙ(−x) = (−1)ⁿPₙ(x), so this only swaps weights and changes their signs. */
export function carry(shape: Shape, g: number): Shape {
  const [a, b, c, d] = D4_ELEMENTS[g].matrix;
  const out = new Float64Array(shape.length);
  for (let i = 0; i < DEGREES; i++) for (let k = 0; k < DEGREES; k++) {
    // pᵢ(ax + cy) pₖ(bx + dy), where one of a and c is 0
    const sign = (a + c < 0 && i % 2 ? -1 : 1) * (b + d < 0 && k % 2 ? -1 : 1);
    out[a ? i * DEGREES + k : k * DEGREES + i] = sign * shape[i * DEGREES + k];
  }
  return out;
}

/** ∫ a b over the plate: 1 for the same motion, −1 for the reversed one, 0 for two that have nothing in common */
export const overlap = (a: Shape, b: Shape): number => a.reduce((sum, v, i) => sum + v * b[i], 0);

export const blend = (a: Shape, p: number, b: Shape, q: number): Shape => a.map((v, i) => p * v + q * b[i]);

/** One note of the plate. A double note has two shapes, and every blend of them sounds at the same pitch. */
export interface Note {
  kind: number;
  /** ω a² √(ρh/D), for a plate of side a: proportional to the pitch */
  frequency: number;
  shapes: [Shape] | [Shape, Shape];
}

/** The traces of the eight symmetries on the shapes of a note: how much of each comes back */
export const traces = (shapes: readonly Shape[]): number[] =>
  D4_ELEMENTS.map((_, g) => shapes.reduce((sum, s) => sum + overlap(carry(s, g), s), 0));

/** The row of the character table that the traces match, or −1 */
export const kindOf = (found: readonly number[]): number =>
  CHARACTERS.findIndex((row) => row.every((v, g) => Math.abs(v - found[g]) < 1e-6));

/** Every note up to a frequency, from the lowest up. The three ways of moving without bending are left out. */
export function notesOf(poisson: number, highest: number): Note[] {
  const { bend, tilt, cross } = tables();
  const energy = (i: number, j: number, k: number, l: number) =>
    (i === k ? bend[j][l] : 0) + (j === l ? bend[i][k] : 0)
    + poisson * (cross[i][k] * cross[l][j] + cross[k][i] * cross[j][l])
    + 2 * (1 - poisson) * tilt[i][k] * tilt[j][l];

  const notes: Note[] = [];
  /** Solve among sums of pᵢ(x)pₖ(y) + swap·pₖ(x)pᵢ(y), or among plain products if swap is 0 */
  const solve = (oddX: 0 | 1, oddY: 0 | 1, swap: -1 | 0 | 1) => {
    const pairs: [number, number][] = [];
    for (let i = 0; i < HALF; i++) for (let k = swap ? i : 0; k < HALF; k++) if (swap !== -1 || i !== k) pairs.push([2 * i + oddX, 2 * k + oddY]);
    const n = pairs.length;
    const weight = pairs.map(([i, k]) => (!swap ? 1 : i === k ? Math.SQRT1_2 * Math.SQRT1_2 : Math.SQRT1_2));
    const matrix = new Float64Array(n * n);
    for (let a = 0; a < n; a++) for (let b = 0; b <= a; b++) {
      const [i, j] = pairs[a], [k, l] = pairs[b];
      const plain = energy(i, j, k, l);
      // Both halves of a swapped sum give the same, so two of the four terms are enough
      matrix[a * n + b] = matrix[b * n + a] = swap ? 2 * weight[a] * weight[b] * (plain + swap * energy(i, j, l, k)) : plain;
    }
    const { values, vectors } = eigen(matrix, n);
    for (let m = 0; m < n; m++) {
      // The side is 2 here, so a² = 4
      const frequency = 4 * Math.sqrt(Math.max(0, values[m]));
      if (frequency < 1) continue;
      if (frequency > highest) break;
      const shape: Shape = new Float64Array(DEGREES * DEGREES);
      pairs.forEach(([i, k], a) => {
        const v = vectors[m * n + a] * weight[a];
        shape[i * DEGREES + k] += v;
        if (swap) shape[k * DEGREES + i] += swap * v;
      });
      // The partner of a shape of a double note is the same shape after a quarter turn
      const shapes: Note['shapes'] = swap ? [shape] : [shape, carry(shape, 1)];
      notes.push({ kind: kindOf(traces(shapes)), frequency, shapes });
    }
  };
  for (const swap of [1, -1] as const) { solve(0, 0, swap); solve(1, 1, swap); }
  solve(1, 0, 0);
  return notes.sort((a, b) => a.frequency - b.frequency);
}

/**
 * How the energy of a blow at (x, y) is shared among the five kinds. A note starts with an amount proportional to how
 * far it moves at that place, and a soft hammer starts the high notes less. Adds up to 1.
 */
export function strike(notes: readonly Note[], x: number, y: number, softness: number): { starts: number[][]; shares: number[] } {
  const shares = KINDS.map(() => 0);
  const starts = notes.map(({ kind, frequency, shapes }) => shapes.map((s) => {
    const speed = at(s, x, y) * Math.exp(-((frequency / softness) ** 2));
    shares[kind] += speed * speed;
    return speed;
  }));
  const total = shares.reduce((a, b) => a + b, 0) || 1;
  return { starts, shares: shares.map((v) => v / total) };
}
