/**
 * Conway's polynomial ∇(z) for knots and links, from a Seifert matrix:
 *
 *     ∇(z) = det(t^½·V − t^(−½)·Vᵀ),   z = t^½ − t^(−½)   (up to z ↔ −z, fixed by the skein relation)
 *
 * (J. H. Conway, "An enumeration of knots and links, and some of their algebraic properties", 1970;
 * this determinant formula is Kauffman's). It satisfies Conway's skein relation
 * ∇(L₊) − ∇(L₋) = z·∇(L₀) with ∇(unknot) = 1, and for a knot ∇(t^½ − t^−½) = Δ(t). Split links have
 * ∇ = 0. The Seifert matrix comes from Seifert's algorithm in ./seifert, so this works for any
 * diagram, which is what the skein demo needs: smoothing a crossing of a knot gives a two-component link.
 */
import { type Diagram, componentCount, isConnected } from './diagram';
import { seifert } from './seifert';

const B0 = BigInt(0);
const B1 = BigInt(1);
type BPoly = bigint[];

const trim = (p: BPoly) => {
  let n = p.length;
  while (n > 0 && p[n - 1] === B0) n--;
  return p.slice(0, n);
};
function add(a: BPoly, b: BPoly): BPoly {
  return trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] ?? B0) + (b[i] ?? B0)));
}
function mul(a: BPoly, b: BPoly): BPoly {
  if (!a.length || !b.length) return [];
  const out = new Array<bigint>(a.length + b.length - 1).fill(B0);
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] += x * y)));
  return trim(out);
}
function divExact(a: BPoly, b: BPoly): BPoly {
  const num = trim(a.slice());
  const den = trim(b);
  if (!num.length) return [];
  const q = new Array<bigint>(Math.max(num.length - den.length + 1, 0)).fill(B0);
  const lead = den[den.length - 1];
  for (let i = num.length - den.length; i >= 0; i--) {
    const c = num[i + den.length - 1] / lead;
    q[i] = c;
    for (let j = 0; j < den.length; j++) num[i + j] -= c * den[j];
  }
  if (trim(num).length) throw new Error('Inexact polynomial division.');
  return trim(q);
}

/** det of a matrix over ℤ[x] by fraction-free (Bareiss) elimination. */
function det(m: BPoly[][]): BPoly {
  const n = m.length;
  if (n === 0) return [B1];
  const a = m.map((r) => r.map((p) => p.slice()));
  let sign = B1;
  let prev: BPoly = [B1];
  for (let k = 0; k < n - 1; k++) {
    if (!trim(a[k][k]).length) {
      let r = k + 1;
      while (r < n && !trim(a[r][k]).length) r++;
      if (r === n) return [];
      [a[k], a[r]] = [a[r], a[k]];
      sign = -sign;
    }
    for (let i = k + 1; i < n; i++) for (let j = k + 1; j < n; j++) a[i][j] = divExact(add(mul(a[i][j], a[k][k]), mul(a[i][k], a[k][j]).map((c) => -c)), prev);
    prev = a[k][k];
  }
  return a[n - 1][n - 1].map((c) => c * sign);
}

/** ∇(z) from a Seifert matrix, as coefficients of z⁰, z¹, z², …. */
export function conwayFromSeifert(V: readonly (readonly number[])[]): number[] {
  const n = V.length;
  if (n === 0) return [1];
  // det(s²V − Vᵀ) as a polynomial in x = s²; then ∇ = s^(−n)·det(s²V − Vᵀ).
  const P = det(V.map((row, i) => row.map((v, j) => trim([BigInt(-V[j][i]), BigInt(v)]))));
  // Coefficients of s^e for e = −n, −n + 2, …, n.
  const inS = new Map<number, bigint>();
  P.forEach((c, k) => {
    if (c !== B0) inS.set(2 * k - n, c);
  });
  const z = new Array<bigint>(n + 1).fill(B0);
  for (let e = n; e >= 0; e--) {
    const c = inS.get(e) ?? B0;
    if (c === B0) continue;
    z[e] = c;
    // z^e = Σ_j C(e, j)(−1)^j s^(e − 2j)
    let binom = B1;
    for (let j = 0; j <= e; j++) {
      const k = e - 2 * j;
      inS.set(k, (inS.get(k) ?? B0) - c * (j % 2 ? -binom : binom));
      binom = (binom * BigInt(e - j)) / BigInt(j + 1);
    }
  }
  for (const v of inS.values()) if (v !== B0) throw new Error('det(sV − Vᵀ/s) is not a polynomial in z.');
  // With the orientation conventions of ./seifert this determinant is ∇(−z); flip the odd powers so that
  // ∇(L₊) − ∇(L₋) = +z·∇(L₀) (knots only have even powers, so they are unaffected).
  const out = z.map((c, i) => Number(i % 2 ? -c : c));
  while (out.length > 1 && out[out.length - 1] === 0) out.pop();
  return out;
}

/** ∇(z) of any knot or link diagram (0 for a diagram that falls into separate pieces). */
export function conwayPolynomial(d: Diagram): number[] {
  if (d.x.length === 0) return componentCount(d) === 1 ? [1] : [0];
  if (d.loops > 0 || !isConnected(d)) return [0];
  return conwayFromSeifert(seifert(d).V);
}

/** Formats ∇(z), lowest power first, e.g. "1 + 2z²" or "−z". */
export function formatConwayZ(z: readonly number[]): string {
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
