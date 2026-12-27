/** Solving equations by taking averages over turns of the roots, as Lagrange did in 1770. */
import { abs, add, cx, div, mul, polar, powInt, scale, sqrt, sub, type Complex } from '@/lib/complex/arithmetic';
import { cycles, cycleType, type Perm } from '@/lib/group-theory/perm';
import { deg, monic, Z0, Z1, type Poly } from './exact';
import { integral, type Finding } from './finder';
import { expand, lengthB, preciseRoots, type Fix } from './precise';

export const unit = (n: number, k = 1): Complex => polar(1, (2 * Math.PI * k) / n);
/** r₀ + ζʲr₁ + ζ²ʲr₂ + … for j = 0, …, n − 1. */
export const resolvents = (r: readonly Complex[]): Complex[] => r.map((_, j) => r.reduce((s, z, k) => add(s, mul(z, unit(r.length, j * k))), cx(0)));
export function nthRoots(z: Complex, n: number): Complex[] {
  const w = polar(abs(z) ** (1 / n), Math.atan2(z.im + 0, z.re) / n);
  return Array.from({ length: n }, (_, k) => mul(w, unit(n, k)));
}
export interface CubicWork { half: number; under: number; root: Complex; u3: Complex; v3: Complex; u: Complex; v: Complex; roots: Complex[] }
/** x³ + px + q = 0 by the formula of 1545: x = u + v with uv = −p/3. */
export function cardano(p: number, q: number): CubicWork {
  const half = -q / 2;
  const under = (q / 2) ** 2 + (p / 3) ** 3;
  const root = sqrt(cx(under));
  // Take the sum that does not cancel.
  const s = half < 0 && under >= 0 ? -1 : 1;
  const u3 = add(cx(half), scale(root, s));
  const v3 = sub(cx(half), scale(root, s));
  const u = nthRoots(u3, 3)[0];
  const v = abs(u) < 1e-150 ? cx(0) : div(cx(-p / 3), u);
  const roots = [0, 1, 2].map((k) => add(mul(u, unit(3, k)), mul(v, unit(3, -k))));
  return { half, under, root, u3, v3, u, v, roots };
}
export interface QuarticWork { a: number; b: number; c: number; /** ab + cd, ac + bd, ad + bc for the shifted roots, up to order. */ pairs: Complex[]; halves: Complex[]; roots: Complex[] }
/** The complex cube-root formula for a cubic with complex coefficients, x³ + px + q. */
export function cubicC(p: Complex, q: Complex): Complex[] {
  const h = scale(q, -0.5);
  const d = sqrt(add(mul(h, h), powInt(scale(p, 1 / 3), 3)));
  const [a, b] = [add(h, d), sub(h, d)];
  const u3 = abs(a) > abs(b) ? a : b;
  if (abs(u3) < 1e-200) return [cx(0), cx(0), cx(0)];
  const u = nthRoots(u3, 3);
  return u.map((w) => sub(w, div(scale(p, 1 / 3), w)));
}
/** x⁴ + ax² + bx + c = 0: the cubic for the three pairings, then three square roots. */
export function ferrari(a: number, b: number, c: number): QuarticWork {
  // With s = (r₁+r₂)², the three values solve s³ + 2as² + (a² − 4c)s − b² = 0.
  const shift = (-2 * a) / 3;
  const P = a * a - 4 * c - (4 * a * a) / 3;
  const Q = (2 * (2 * a) ** 3) / 27 - (2 * a * (a * a - 4 * c)) / 3 - b * b;
  const squares = cubicC(cx(P), cx(Q)).map((z) => add(z, cx(shift)));
  const halves = squares.map(sqrt);
  // The product of the three sums is −b, which fixes the last sign.
  const prod = halves.reduce(mul, cx(1));
  if (abs(add(prod, cx(b))) > abs(sub(prod, cx(b)))) halves[2] = scale(halves[2], -1);
  const [x, y, z] = halves;
  const half = (w: Complex) => scale(w, 0.5);
  const roots = [add(add(x, y), z), sub(sub(x, y), z), sub(sub(y, x), z), sub(sub(z, x), y)].map(half);
  // ab + cd = a − (sum of a and b)²·(−1) … from r₁r₂ + r₃r₄ = a + s.
  return { a, b, c, pairs: squares.map((s) => add(s, cx(a))), halves, roots };
}
export interface QuinticRadicals {
  /** x is the root of the monic whole-number polynomial, divided by this. */
  scale: bigint;
  /** Sum of its roots. */
  sum: bigint;
  /** The quartic with whole coefficients whose roots stand under the fifth-root signs. */
  quartic: bigint[];
  under: Complex[];
  fifth: Complex[];
  roots: Complex[];
}
/**
 * The roots of a solvable irreducible quintic with fifth roots: with the roots in the order of a five-cycle,
 * l_k = (Σ ζ^{jk} r_j)⁵ are the four roots of a quartic with whole coefficients, and 5x is the sum of the roots
 * and one fifth root of each l_k. The quartic is found with a proven rounding.
 */
export function quinticRadicals(p: Poly, g: Finding): QuinticRadicals | null {
  if (g.degree !== 5 || g.factors.length !== 1 || g.order > 20 || deg(p) !== 5) return null;
  const turn = g.perms.find((q) => cycleType(q)[0] === 5) as Perm;
  const order = cycles(turn)[0];
  const { f, a } = integral(monic(p));
  const reach = Math.max(...f.map((c, i) => Math.ceil(lengthB(c) / Math.max(1, 5 - i)))) + 4;
  const bits = 200 + 60 * reach;
  const r = preciseRoots(f, bits);
  const z = preciseRoots([Z1, Z1, Z1, Z1, Z1], bits);
  if (!r || !z) return null;
  const { F } = r;
  // preciseRoots starts from the same approximations as the finder, so the numbering agrees.
  const first = z.roots.map((w) => ({ w, n: F.number(w) })).find(({ n }) => n.re > 0 && n.im > 0)!.w;
  const zeta: Fix[] = [F.int(Z1)];
  for (let k = 1; k < 5; k++) zeta.push(F.mul(zeta[k - 1], first));
  const lines = [1, 2, 3, 4].map((k) => order.reduce<Fix>((s, i, j) => F.add(s, F.mul(r.roots[i], zeta[(j * k) % 5])), F.int(Z0)));
  const fifths = lines.map((l) => { const s = F.mul(l, l); return F.mul(F.mul(s, s), l); });
  const c = expand(F, fifths).map((v) => F.near(v));
  if (c.some((v) => v.gap > -20)) return null;
  const sum = -f[4];
  const L = lines.map((l) => F.number(l));
  const roots = [0, 1, 2, 3, 4].map((j) => scale(L.reduce((s, l, k) => add(s, mul(l, unit(5, -j * (k + 1)))), cx(Number(sum))), 1 / (5 * Number(a))));
  return { scale: a, sum, quartic: c.map((v) => v.n), under: fifths.map((v) => F.number(v)), fifth: L, roots };
}
export const bigText = (n: bigint) => String(n).replace('-', '−').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
