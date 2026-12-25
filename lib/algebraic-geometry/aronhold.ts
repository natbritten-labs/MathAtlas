/** Aronhold's two invariants of a plane cubic, by contracting its symmetric tensor. They give the discriminant and j. */
import { coefficient, homogenize, add, scale, type Poly } from './poly';
import { bgcd, B0, B1, q, type Q } from './rational';
import { interpolateTimes, trim, type UPoly } from './univariate';

const EPS: [number, number, number, bigint][] = [[0, 1, 2, B1], [1, 2, 0, B1], [2, 0, 1, B1], [0, 2, 1, -B1], [2, 1, 0, -B1], [1, 0, 2, -B1]];
type Tensor = bigint[][][];
/** Six times the symmetric tensor of the cubic, cleared of fractions. */
function tensor(f: Poly): Tensor {
  const F = homogenize(f, 3);
  let den = B1;
  for (const t of F.t.values()) den = (den * t.c.d) / bgcd(den, t.c.d);
  return [0, 1, 2].map((i) => [0, 1, 2].map((j) => [0, 1, 2].map((k) => {
    const e = [0, 0, 0];
    for (const v of [i, j, k]) e[v]++;
    const c = coefficient(F, e);
    const orders = e.includes(3) ? 1 : e.includes(2) ? 3 : 6;
    return (c.n * den * BigInt(6 / orders)) / c.d;
  })));
}
/** S = (abc)(abd)(acd)(bcd) and T = (abc)(abd)(ace)(bcf)(def)², up to fixed factors. */
export function invariants(f: Poly): { S: bigint; T: bigint } {
  const A = tensor(f);
  // each letter's three slots are filled by the brackets it appears in
  let S = B0;
  for (const [a0, b0, c0, s1] of EPS) for (const [a1, b1, d0, s2] of EPS) for (const [a2, c1, d1, s3] of EPS) {
    const a = A[a0][a1][a2];
    if (a === B0) continue;
    for (const [b2, c2, d2, s4] of EPS) S += s1 * s2 * s3 * s4 * a * A[b0][b1][b2] * A[c0][c1][c2] * A[d0][d1][d2];
  }
  let T = B0;
  for (const [a0, b0, c0, s1] of EPS) for (const [a1, b1, d0, s2] of EPS) for (const [a2, c1, e0, s3] of EPS) {
    const a = A[a0][a1][a2];
    if (a === B0) continue;
    for (const [b2, c2, f0, s4] of EPS) {
      const v = s1 * s2 * s3 * s4 * a * A[b0][b1][b2] * A[c0][c1][c2];
      if (v === B0) continue;
      let inner = B0;
      for (const [d1, e1, f1, s5] of EPS) for (const [d2, e2, f2, s6] of EPS) inner += s5 * s6 * A[d0][d1][d2] * A[e0][e1][e2] * A[f0][f1][f2];
      T += v * inner;
    }
  }
  return { S, T };
}
/** A fixed multiple of the discriminant: zero exactly when the cubic has a singular point, complex ones included. */
export const cubicDiscriminant = (f: Poly) => combine(invariants(f));
const combine = ({ S, T }: { S: bigint; T: bigint }) => BigInt(6) * T * T - S * S * S;
/** The j-invariant, or null for a singular cubic. */
export function jOf(f: Poly): Q | null {
  const v = invariants(f);
  const d = combine(v);
  return d === B0 ? null : q(BigInt(-1728) * v.S ** BigInt(3), d);
}
/** The discriminant of F + tG as a polynomial in t. Its degree is 12, less the times G itself counts. */
export function pencilDiscriminant(f: Poly, g: Poly): UPoly {
  let den = B1;
  for (const p of [f, g]) for (const t of p.t.values()) den = (den * t.c.d) / bgcd(den, t.c.d);
  const [F, G] = [scale(f, q(den)), scale(g, q(den))];
  const at = Array.from({ length: 7 }, (_, i) => invariants(add(F, scale(G, q(i - 3)))));
  const through = (v: bigint[]) => {
    const { p, times } = interpolateTimes(v, -3);
    return p.map((c) => c / times);
  };
  const [S, T] = [through(at.slice(0, 5).map((v) => v.S)), through(at.map((v) => v.T))];
  const product = (a: UPoly, b: UPoly) => {
    const out: UPoly = Array.from({ length: a.length + b.length }, () => B0);
    a.forEach((x, i) => b.forEach((y, j) => (out[i + j] += x * y)));
    return trim(out);
  };
  const [tt, sss] = [product(T, T), product(S, product(S, S))];
  return trim(Array.from({ length: 13 }, (_, i) => BigInt(6) * (tt[i] ?? B0) - (sss[i] ?? B0)));
}
