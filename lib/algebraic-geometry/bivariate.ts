/** Two-variable polynomials seen as polynomials in y whose coefficients are polynomials in x. */
import { degree, make, primitive, terms, type Poly } from './poly';
import { B0, B1, q, type Q } from './rational';
import { determinant, interpolate, trim, udeg, udivide, ugcd, umul, uadd, uprimitive, sylvester, type UPoly } from './univariate';

/** Entry k is the coefficient of y^k. */
export type BPoly = UPoly[];

export function toBPoly(p: Poly): BPoly {
  const out: UPoly[] = [];
  for (const { e, c } of terms(primitive(p))) {
    while (out.length <= e[1]) out.push([]);
    while (out[e[1]].length <= e[0]) out[e[1]].push(B0);
    out[e[1]][e[0]] = c.n;
  }
  return out;
}
export const fromBPoly = (b: BPoly): Poly => make(2, b.flatMap((u, j) => u.map((c, i) => ({ e: [i, j], c: q(c) }))));

const btrim = (b: BPoly): BPoly => {
  let n = b.length;
  while (n && !trim(b[n - 1]).length) n--;
  return b.slice(0, n).map(trim);
};
/** The greatest common divisor of the coefficients: its roots are the vertical lines in the curve. */
export const content = (b: BPoly): UPoly => b.reduce<UPoly>((g, c) => (c.length ? (g.length ? ugcd(g, c) : uprimitive(c)) : g), []);

function divideByU(b: BPoly, u: UPoly): BPoly {
  if (udeg(u) < 1) return b;
  // Exact division coefficient by coefficient, keeping one common scale.
  const lead = u[u.length - 1];
  return b.map((c) => {
    let r = c.slice();
    const out = new Array<bigint>(Math.max(0, c.length - u.length + 1)).fill(B0);
    while (r.length >= u.length) {
      const top = r[r.length - 1] / lead;
      const shift = r.length - u.length;
      out[shift] = top;
      r = trim(r.map((v, i) => (i >= shift ? v - top * u[i - shift] : v)));
    }
    return trim(out);
  });
}
export function primitivePart(b: BPoly): BPoly {
  const p = divideByU(btrim(b), content(b));
  let g = B0;
  for (const c of p) for (const v of c) g = g === B0 ? (v < B0 ? -v : v) : gcdOf(g, v);
  return g > B1 ? p.map((c) => c.map((v) => v / g)) : p;
}
const gcdOf = (a: bigint, b: bigint): bigint => {
  let [x, y] = [a < B0 ? -a : a, b < B0 ? -b : b];
  while (y) [x, y] = [y, x % y];
  return x;
};
export const dy = (b: BPoly): BPoly => btrim(b.slice(1).map((c, i) => c.map((v) => v * BigInt(i + 1))));

function bprem(a: BPoly, b: BPoly): BPoly {
  let r = btrim(a);
  const lead = b[b.length - 1];
  while (r.length >= b.length) {
    const [top, shift] = [r[r.length - 1], r.length - b.length];
    r = btrim(r.map((c, i) => uadd(umul(c, lead), i >= shift ? umul(top, b[i - shift]) : [], -B1)));
  }
  return r;
}
/** The common factor that involves y. */
export function bgcdY(a: BPoly, b: BPoly): BPoly {
  let [x, y] = [primitivePart(a), primitivePart(b)];
  if (x.length < y.length) [x, y] = [y, x];
  if (y.length > 1) {
    // On one vertical line that keeps both leading terms, no common root means no common factor.
    const [u, v] = [slice(x, BigInt(3)), slice(y, BigInt(3))];
    if (u[u.length - 1] !== B0 && v[v.length - 1] !== B0 && determinant(sylvester(u, v)) !== B0) return [[B1]];
  }
  while (y.length > 1) [x, y] = [y, primitivePart(bprem(x, y))];
  return y.length ? [[B1]] : x;
}
/** a / b, for a b that divides a up to factors in x alone, primitive. */
export function bdivide(a: BPoly, b: BPoly): BPoly {
  let r = btrim(a);
  const lead = b[b.length - 1];
  let out: BPoly = Array.from({ length: Math.max(0, r.length - b.length + 1) }, () => []);
  while (r.length >= b.length) {
    const [top, shift] = [r[r.length - 1], r.length - b.length];
    out = out.map((c) => umul(c, lead));
    out[shift] = uadd(out[shift], top);
    r = btrim(r.map((c, i) => uadd(umul(c, lead), i >= shift ? umul(top, b[i - shift]) : [], -B1)));
  }
  return primitivePart(out);
}

const at = (u: UPoly, x: bigint) => u.reduceRight((v, c) => v * x + c, B0);
/** Coefficients in y at a whole number, keeping leading zeros. */
const slice = (b: BPoly, x: bigint): UPoly => b.map((c) => at(c, x));
/** Whole-number coefficients in y, up to a common factor, at a fraction x. */
export function sliceAt(b: BPoly, x: Q): UPoly {
  const top = b.reduce((m, c) => Math.max(m, udeg(c)), 0);
  return trim(b.map((c) => {
    let [v, w] = [B0, B1];
    for (let i = top; i >= 0; i--) {
      v = v * x.n + (c[i] ?? B0) * w;
      w *= x.d;
    }
    return v;
  }));
}

const total = (b: BPoly) => b.reduce((m, c, j) => (c.length ? Math.max(m, j + udeg(c)) : m), 0);

/** The resultant in y: a polynomial in x that vanishes where the two curves share a point (or share one at vertical infinity). Empty if they share a piece. */
export function resultantY(a: BPoly, b: BPoly): UPoly {
  if (a.length < 2 || b.length < 2) {
    // One of them does not involve y.
    const [flat, other] = a.length < 2 ? [a[0] ?? [], b] : [b[0] ?? [], a];
    let out: UPoly = [B1];
    for (let i = 1; i < other.length; i++) out = umul(out, flat);
    return uprimitive(out);
  }
  const N = total(a) * total(b);
  const start = -Math.floor(N / 2);
  const values = Array.from({ length: N + 1 }, (_, i) => {
    const x = BigInt(start + i);
    return determinant(sylvester(slice(a, x), slice(b, x)));
  });
  return interpolate(values, start);
}

/** A curve's equation without repeated factors, split into its vertical lines and the rest. */
export function reduceCurve(p: Poly): { vertical: UPoly; rest: BPoly } {
  const b = toBPoly(p);
  const c = content(b);
  const main = primitivePart(b);
  const vertical = udeg(c) > 0 ? udivide(c, ugcd(c, c.slice(1).map((v, i) => v * BigInt(i + 1)))) : [B1];
  if (main.length < 2) return { vertical, rest: [[B1]] };
  const g = bgcdY(main, dy(main));
  return { vertical, rest: g.length > 1 ? bdivide(main, g) : main };
}
export const curveDegree = (b: BPoly) => degree(fromBPoly(b));
