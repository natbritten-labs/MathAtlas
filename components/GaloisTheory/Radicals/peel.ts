import { abs, add, cx, mul, polar, powInt, scale, sub, type Complex } from '@/lib/complex/arithmetic';
import { allPerms } from '@/lib/galois/symmetric';
import type { Perm } from '@/lib/group-theory/perm';

const W = polar(1, (2 * Math.PI) / 3);
type Roots = readonly Complex[];
const pairs = ([a, b, c, d]: Roots) => [add(mul(a, b), mul(c, d)), add(mul(a, c), mul(b, d)), add(mul(a, d), mul(b, c))];
export interface Peel { name: string; text: string; power: 2 | 3; of: (r: Roots) => Complex }
/** Four numbers. Each has a power that all remaining shuffles leave alone, and taking its root leaves fewer of them. */
export const PEELS: Peel[] = [
  { name: 'δ', text: '(A−B)(A−C)(A−D)(B−C)(B−D)(C−D)', power: 2, of: (r) => r.reduce((s, a, i) => r.slice(i + 1).reduce((t, b) => mul(t, sub(a, b)), s), cx(1)) },
  { name: 'L', text: '(AB+CD) + ω(AC+BD) + ω²(AD+BC)', power: 3, of: (r) => { const [x, y, z] = pairs(r); return add(x, add(mul(W, y), mul(mul(W, W), z))); } },
  { name: 'M', text: 'A + B − C − D', power: 2, of: ([a, b, c, d]) => sub(add(a, b), add(c, d)) },
  { name: 'N', text: 'A + C − B − D', power: 2, of: ([a, b, c, d]) => sub(add(a, c), add(b, d)) },
];
export const ORDERS: readonly Perm[] = allPerms(4);
const GENERIC = [cx(0.31, 1.27), cx(-1.13, 0.42), cx(0.77, -0.59), cx(-0.23, -1.71)];
export const shuffle = (r: Roots, p: Perm) => p.map((j) => r[j]);
const near = (a: Complex, b: Complex) => abs(sub(a, b)) < 1e-9 * (1 + abs(a));
/** Which shuffles leave the first k numbers alone, tested on four roots with no relation between them. */
export const LEFT: number[][] = [ORDERS.map((_, i) => i)];
for (const q of PEELS) LEFT.push(LEFT[LEFT.length - 1].filter((i) => near(q.of(shuffle(GENERIC, ORDERS[i])), q.of(GENERIC))));
/** The factor by which a shuffle multiplies the k-th number, as a power of −1 or ω; null if it does something else to it. */
export function factorOf(k: number, i: number): number | null {
  const { of, power } = PEELS[k];
  const [a, b] = [of(GENERIC), of(shuffle(GENERIC, ORDERS[i]))];
  for (let j = 0; j < power; j++) if (near(mul(a, polar(1, (2 * Math.PI * j) / power)), b)) return j;
  return null;
}
/** The four roots back from their sum, M, N and the coefficient that fixes the last sign. */
export function rebuild(r: Roots): Complex[] {
  const s = r.reduce(add, cx(0));
  const [M, N] = [PEELS[2].of(r), PEELS[3].of(r)];
  const P = sub(add(r[0], r[3]), add(r[1], r[2]));
  return [add(add(M, N), P), sub(sub(M, N), P), sub(sub(N, M), P), sub(sub(P, M), N)].map((v) => scale(add(s, v), 0.25));
}
export const powered = (k: number, r: Roots) => powInt(PEELS[k].of(r), PEELS[k].power);
