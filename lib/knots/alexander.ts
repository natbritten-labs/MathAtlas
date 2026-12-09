/**
 * The Alexander and Conway polynomials.
 *
 * Δ(t) comes from the Fox derivatives of the Wirtinger presentation: one row per crossing, one column
 * per arc, and any (n−1)×(n−1) minor gives Δ up to a unit ±tᵏ. Determinants over ℤ[t] use
 * fraction-free (Bareiss) elimination in exact BigInt arithmetic. The same polynomial also comes from a
 * Seifert matrix V as det(V − tVᵀ), which the tests use as an independent check. Δ is normalised to
 * be symmetric with Δ(1) = 1, and Conway's polynomial ∇(z) is the same invariant rewritten with
 * z = t^½ − t^−½.
 */
import { type Diagram, components, overInPos } from './diagram';
import { arcsOf } from './arcs';

/** Integer polynomial in t as BigInt coefficients from t⁰ up. */
type BPoly = bigint[];
const B0 = BigInt(0);
const B1 = BigInt(1);

function trim(p: BPoly): BPoly {
  let end = p.length;
  while (end > 0 && p[end - 1] === B0) end--;
  return p.slice(0, end);
}
const isZ = (p: BPoly) => trim(p).length === 0;
function badd(a: BPoly, b: BPoly): BPoly {
  const out: BPoly = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) out.push((a[i] ?? B0) + (b[i] ?? B0));
  return trim(out);
}
const bneg = (a: BPoly) => a.map((c) => -c);
function bmul(a: BPoly, b: BPoly): BPoly {
  if (!a.length || !b.length) return [];
  const out: BPoly = new Array(a.length + b.length - 1).fill(B0);
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) out[i + j] += a[i] * b[j];
  return trim(out);
}
function bdiv(a: BPoly, b: BPoly): BPoly {
  const num = trim(a.slice());
  const den = trim(b);
  if (!den.length) throw new Error('Division by zero polynomial');
  if (num.length < den.length) {
    if (!num.length) return [];
    throw new Error('Inexact polynomial division');
  }
  const q: BPoly = new Array(num.length - den.length + 1).fill(B0);
  const lead = den[den.length - 1];
  for (let i = num.length - den.length; i >= 0; i--) {
    const top = num[i + den.length - 1];
    if (top % lead !== B0) throw new Error('Inexact polynomial division');
    const c = top / lead;
    q[i] = c;
    for (let j = 0; j < den.length; j++) num[i + j] -= c * den[j];
  }
  if (!isZ(num)) throw new Error('Inexact polynomial division');
  return trim(q);
}

/** Determinant over ℤ[t] by Bareiss elimination. */
function polyDet(matrix: BPoly[][]): BPoly {
  const m = matrix.length;
  if (m === 0) return [B1];
  const a = matrix.map((row) => row.map((p) => p.slice()));
  let sign = B1;
  let prev: BPoly = [B1];
  for (let k = 0; k < m - 1; k++) {
    if (isZ(a[k][k])) {
      let r = k + 1;
      while (r < m && isZ(a[r][k])) r++;
      if (r === m) return [];
      [a[k], a[r]] = [a[r], a[k]];
      sign = -sign;
    }
    for (let i = k + 1; i < m; i++) {
      for (let j = k + 1; j < m; j++) a[i][j] = bdiv(badd(bmul(a[i][j], a[k][k]), bneg(bmul(a[i][k], a[k][j]))), prev);
    }
    prev = a[k][k];
  }
  return a[m - 1][m - 1].map((c) => c * sign);
}

/** Strips the factor tᵏ and fixes the sign so that Δ(1) > 0 (or the leading term is positive if Δ(1) = 0). */
function normalise(det: BPoly): number[] {
  const d = trim(det);
  if (!d.length) return [0];
  let low = 0;
  while (d[low] === B0) low++;
  const p = d.slice(low);
  const at1 = p.reduce((s, c) => s + c, B0);
  const flip = at1 < B0 || (at1 === B0 && p[p.length - 1] < B0);
  return p.map((c) => Number(flip ? -c : c));
}

/** The Alexander matrix from the Fox calculus: rows are crossings, columns arcs. */
export function alexanderMatrix(d: Diagram): BPoly[][] {
  const { arcOf, count } = arcsOf(d);
  const zero: BPoly = [];
  const matrix: BPoly[][] = d.x.map(() => Array.from({ length: count }, () => zero));
  d.x.forEach((q, row) => {
    const s = d.sign[row];
    const o = arcOf.get(q[overInPos(s)])!;
    const a = arcOf.get(q[0])!;
    const b = arcOf.get(q[2])!;
    // Wirtinger relation x_b = x_o^ε x_a x_o^(−ε); Fox derivatives, abelianised (and multiplied by t for ε = −1).
    const entries: [number, BPoly][] =
      s === 1
        ? [[o, [B1, -B1]], [a, [B0, B1]], [b, [-B1]]]
        : [[o, [-B1, B1]], [a, [B1]], [b, [B0, -B1]]];
    for (const [col, p] of entries) matrix[row][col] = badd(matrix[row][col], p);
  });
  return matrix;
}

/**
 * The Alexander polynomial of a knot diagram, as coefficients from the lowest power up, normalised so
 * Δ(1) = 1. It reads the same forwards and backwards (Δ(t) = Δ(1/t) up to a power of t).
 */
export function alexanderPolynomial(d: Diagram): number[] {
  if (components(d).length + d.loops !== 1) throw new Error('This Alexander polynomial is computed for knots.');
  const n = d.x.length;
  if (n <= 1) return [1];
  const matrix = alexanderMatrix(d);
  const minor = matrix.slice(0, n - 1).map((row) => row.slice(0, row.length - 1));
  return normalise(polyDet(minor));
}

/** det(V − tVᵀ) for an integer Seifert matrix V, normalised like alexanderPolynomial. */
export function alexanderFromSeifert(V: readonly (readonly number[])[]): number[] {
  if (V.length === 0) return [1];
  const m = V.map((row, i) => row.map((v, j) => trim([BigInt(v), BigInt(-V[j][i])])));
  return normalise(polyDet(m));
}

/** The knot determinant |Δ(−1)|. */
export function determinantOf(delta: readonly number[]): number {
  return Math.abs(delta.reduce((s, c, i) => s + (i % 2 === 0 ? c : -c), 0));
}

/** Half the span of Δ: a lower bound for the genus. */
export const genusBound = (delta: readonly number[]) => (delta.length - 1) / 2;

/**
 * Conway's polynomial ∇(z), coefficients from z⁰ up, from a symmetric Δ with Δ(1) = 1, using
 * t + t⁻¹ = z² + 2.
 */
export function conwayFromAlexander(delta: readonly number[]): number[] {
  const g = (delta.length - 1) / 2;
  if (!Number.isInteger(g)) throw new Error('Δ must have odd length to be symmetric.');
  // Chebyshev-style: Tk = t^k + t^-k as polynomials in u = t + 1/t; T0 = 2, T1 = u, Tk = u·T(k−1) − T(k−2).
  const T: number[][] = [[2], [0, 1]];
  for (let k = 2; k <= g; k++) {
    const a = [0, ...T[k - 1]];
    const b = T[k - 2];
    T.push(a.map((v, i) => v - (b[i] ?? 0)));
  }
  // Δ = a0 + Σ ak·Tk(u), with ak = delta[g + k].
  let inU: number[] = [delta[g]];
  for (let k = 1; k <= g; k++) {
    const t = T[k].map((v) => v * delta[g + k]);
    inU = Array.from({ length: Math.max(inU.length, t.length) }, (_, i) => (inU[i] ?? 0) + (t[i] ?? 0));
  }
  // Substitute u = w + 2 with w = z²: expand Σ c_i (w + 2)^i.
  const inW = new Array(inU.length).fill(0);
  inU.forEach((c, i) => {
    let binom = 1;
    for (let j = 0; j <= i; j++) {
      inW[j] += c * binom * Math.pow(2, i - j);
      binom = (binom * (i - j)) / (j + 1);
    }
  });
  const z = new Array(2 * inW.length - 1).fill(0);
  inW.forEach((c, i) => (z[2 * i] = c));
  while (z.length > 1 && z[z.length - 1] === 0) z.pop();
  return z;
}

/** Formats Δ symmetrically, highest power first, e.g. "t − 1 + t⁻¹". */
export function formatAlexander(delta: readonly number[]): string {
  const sup = (k: number) =>
    String(k)
      .split('')
      .map((ch) => '⁰¹²³⁴⁵⁶⁷⁸⁹⁻'['0123456789-'.indexOf(ch)])
      .join('');
  const half = (delta.length - 1) / 2;
  let out = '';
  for (let i = delta.length - 1; i >= 0; i--) {
    const c = delta[i];
    if (c === 0) continue;
    const k = i - half;
    const mag = Math.abs(c);
    const power = k === 0 ? '' : k === 1 ? 't' : `t${sup(k)}`;
    const body = k === 0 ? String(mag) : mag === 1 ? power : `${mag}${power}`;
    if (out === '') out = c < 0 ? `−${body}` : body;
    else out += c < 0 ? ` − ${body}` : ` + ${body}`;
  }
  return out || '0';
}

/** Formats ∇(z), lowest power first, e.g. "1 + z²". */
export function formatConway(z: readonly number[]): string {
  const sup = (k: number) => String(k).split('').map((ch) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(ch)]).join('');
  let out = '';
  z.forEach((c, i) => {
    if (c === 0) return;
    const power = i === 0 ? '' : i === 1 ? 'z' : `z${sup(i)}`;
    const mag = Math.abs(c);
    const body = i === 0 ? String(mag) : mag === 1 ? power : `${mag}${power}`;
    if (out === '') out = c < 0 ? `−${body}` : body;
    else out += c < 0 ? ` − ${body}` : ` + ${body}`;
  });
  return out || '0';
}
