/**
 * Fox n-colourings. Give every arc a number mod n so that at each crossing twice the over-arc equals
 * the sum of the two under-arcs: 2·o ≡ a + b (mod n). For n = 3 this is tricolourability: at every
 * crossing the three arcs are all the same colour or all different. Constant colourings always
 * exist; the knot is n-colourable when there is a non-constant one.
 *
 * The count of colourings comes from the Smith normal form of the colouring matrix (rows crossings,
 * columns arcs, entries 2, −1, −1): with nonzero diagonal entries d₁, …, d_r it is
 * n^(arcs − r) · Π gcd(dᵢ, n). For a knot the product of the dᵢ is the determinant |Δ(−1)|, so a knot is
 * p-colourable for a prime p exactly when p divides its determinant.
 */
import type { Diagram } from './diagram';
import { arcsOf } from './arcs';

/** The colouring matrix: one row per crossing, one column per arc. */
export function colouringMatrix(d: Diagram): number[][] {
  const { count, roles } = arcsOf(d);
  return roles.map(([o, a, b]) => {
    const row = new Array(count).fill(0);
    row[o] += 2;
    row[a] -= 1;
    row[b] -= 1;
    return row;
  });
}

const babs = (x: bigint) => (x < BigInt(0) ? -x : x);

/** Diagonal of the Smith normal form (nonzero entries only, as positive BigInts, in divisibility order). */
export function smithDiagonal(matrix: readonly (readonly number[])[]): bigint[] {
  const a = matrix.map((r) => r.map((v) => BigInt(v)));
  const rows = a.length;
  const cols = rows ? a[0].length : 0;
  const diag: bigint[] = [];
  let t = 0;
  const Z = BigInt(0);
  while (t < rows && t < cols) {
    // Find the smallest nonzero entry in the remaining block.
    let best: [number, number] | null = null;
    for (let i = t; i < rows; i++) for (let j = t; j < cols; j++) {
      if (a[i][j] !== Z && (!best || babs(a[i][j]) < babs(a[best[0]][best[1]]))) best = [i, j];
    }
    if (!best) break;
    [a[t], a[best[0]]] = [a[best[0]], a[t]];
    for (const r of a) [r[t], r[best[1]]] = [r[best[1]], r[t]];
    let clean = false;
    while (!clean) {
      clean = true;
      for (let i = t + 1; i < rows; i++) {
        const q = a[i][t] / a[t][t];
        if (q !== Z) for (let j = t; j < cols; j++) a[i][j] -= q * a[t][j];
        if (a[i][t] !== Z) {
          clean = false;
          [a[t], a[i]] = [a[i], a[t]];
        }
      }
      for (let j = t + 1; j < cols; j++) {
        const q = a[t][j] / a[t][t];
        if (q !== Z) for (let i = t; i < rows; i++) a[i][j] -= q * a[i][t];
        if (a[t][j] !== Z) {
          clean = false;
          for (const r of a) [r[t], r[j]] = [r[j], r[t]];
        }
      }
      if (clean) {
        // Divisibility: the pivot must divide every remaining entry.
        outer: for (let i = t + 1; i < rows; i++) for (let j = t + 1; j < cols; j++) {
          if (a[i][j] % a[t][t] !== Z) {
            for (let k = t; k < cols; k++) a[t][k] += a[i][k];
            clean = false;
            break outer;
          }
        }
      }
    }
    diag.push(babs(a[t][t]));
    t++;
  }
  return diag;
}

const gcd = (a: bigint, b: bigint): bigint => (b === BigInt(0) ? a : gcd(b, a % b));

/** Number of n-colourings, constant ones included. */
export function countColourings(d: Diagram, n: number): number {
  const m = colouringMatrix(d);
  const arcs = arcsOf(d).count;
  if (arcs === 0) return n; // a crossingless loop is one arc
  const diag = smithDiagonal(m);
  const N = BigInt(n);
  let count = BigInt(1);
  for (const di of diag) count *= gcd(di, N);
  for (let i = diag.length; i < arcs; i++) count *= N;
  return Number(count);
}

/** The knot determinant from the colouring matrix: the product of the nonzero Smith entries (0 if the rank drops). */
export function colouringDeterminant(d: Diagram): number {
  const arcs = arcsOf(d).count;
  if (arcs <= 1) return 1;
  const diag = smithDiagonal(colouringMatrix(d));
  if (diag.length < arcs - 1) return 0;
  return Number(diag.reduce((p, v) => p * v, BigInt(1)));
}

/** The minor of the colouring matrix with the last row and column removed (for display). */
export function colouringMinor(d: Diagram): number[][] {
  const m = colouringMatrix(d);
  return m.slice(0, -1).map((r) => r.slice(0, -1));
}

/** Integer determinant by Bareiss elimination (exact). */
export function integerDeterminant(matrix: readonly (readonly number[])[]): number {
  const n = matrix.length;
  if (n === 0) return 1;
  const a = matrix.map((r) => r.map((v) => BigInt(v)));
  let sign = BigInt(1);
  let prev = BigInt(1);
  const Z = BigInt(0);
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

/**
 * Lists n-colourings with arc 0 coloured 0 (every colouring is one of these plus a constant), up to
 * `limit`, by propagating the crossing rule and branching only where it does not decide.
 */
export function listColourings(d: Diagram, n: number, limit = 64): number[][] {
  const { count, roles } = arcsOf(d);
  if (count === 0) return [[0]];
  const out: number[][] = [];
  const col = new Array(count).fill(-1);
  col[0] = 0;
  const mod = (v: number) => ((v % n) + n) % n;
  const propagate = (c: number[]): boolean => {
    let changed = true;
    while (changed) {
      changed = false;
      for (const [o, a, b] of roles) {
        const ko = c[o] >= 0, ka = c[a] >= 0, kb = c[b] >= 0;
        if (ko && ka && kb) {
          if (mod(2 * c[o] - c[a] - c[b]) !== 0) return false;
        } else if (ko && ka) {
          c[b] = mod(2 * c[o] - c[a]);
          changed = true;
        } else if (ko && kb) {
          c[a] = mod(2 * c[o] - c[b]);
          changed = true;
        }
      }
    }
    return true;
  };
  const search = (c: number[]) => {
    if (out.length >= limit) return;
    const cc = c.slice();
    if (!propagate(cc)) return;
    const free = cc.indexOf(-1);
    if (free < 0) {
      out.push(cc);
      return;
    }
    for (let v = 0; v < n && out.length < limit; v++) {
      cc[free] = v;
      search(cc);
    }
  };
  search(col);
  return out;
}

/** True when the colouring satisfies 2·o ≡ a + b at every crossing. */
export function isColouring(d: Diagram, colours: readonly number[], n: number): boolean {
  const { roles } = arcsOf(d);
  return roles.every(([o, a, b]) => (((2 * colours[o] - colours[a] - colours[b]) % n) + n) % n === 0);
}

/** Crossings where a colouring breaks the rule. */
export function badCrossings(d: Diagram, colours: readonly (number | null)[], n: number): number[] {
  const { roles } = arcsOf(d);
  const bad: number[] = [];
  roles.forEach(([o, a, b], i) => {
    const co = colours[o], ca = colours[a], cb = colours[b];
    if (co === null || ca === null || cb === null || co === undefined || ca === undefined || cb === undefined) return;
    if ((((2 * co - ca - cb) % n) + n) % n !== 0) bad.push(i);
  });
  return bad;
}
