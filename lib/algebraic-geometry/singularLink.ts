/** The knot or link that a complex curve cuts out of a small sphere round a point, as a closed braid. */
import { abs, cx, sub, type Complex } from '@/lib/complex/arithmetic';
import { cyclesOf, follow, permutation, sheetsOf, slicePoly } from './monodromy';
import { polyRoots } from '@/lib/complex/polynomial';
import { substitute, variable, add, terms, type Poly } from './poly';

export interface SingularLink {
  /** For each step round the circle of x, the values of y, strand by strand. */
  y: Complex[][];
  /** The strands of each component, in the order they are met. */
  components: number[][];
  /** How often each pair of components is linked. */
  linking: number[][];
  /** Crossings of the braid, all of the same sign. */
  crossings: number;
  /** Milnor's number: how many independent loops the smooth curve nearby has. */
  milnor: number;
  size: number;
}
const STEPS = 240;
export function singularLink(f: Poly): SingularLink | null {
  // tilt until x = 0 is not a tangent direction or a part of the curve
  let g = f;
  const m = terms(f).reduce((d, t) => Math.min(d, t.e[0] + t.e[1]), Infinity);
  for (let k = 0; k < 4 && !terms(g).some((t) => t.e[0] === 0 && t.e[1] === m); k++) g = substitute(f, [add(variable(2, 0), mulInt(variable(2, 1), k + 1)), variable(2, 1)]);
  const s = sheetsOf(g);
  if (s.n < 1) return null;
  const near = Math.min(3, ...s.branch.map(abs).filter((r) => r > 1e-7));
  const rho = 0.45 * near;
  const start = polyRoots(slicePoly(s, cx(rho)));
  // the strands that run into the point are the ones that shrink with x
  const inward = follow(s, start, [cx(rho), cx(rho / 12)]);
  if (!inward) return null;
  const ids = inward.end.map((y, i) => ({ i, r: abs(y) })).sort((a, b) => a.r - b.r).slice(0, m).map((v) => v.i);
  const round = follow(s, start, Array.from({ length: STEPS + 1 }, (_, k) => cx(rho * Math.cos((2 * Math.PI * k) / STEPS), rho * Math.sin((2 * Math.PI * k) / STEPS))));
  if (!round) return null;
  const y = round.walk.y.map((row) => ids.map((i) => row[i]));
  const perm = permutation(y[0], y[STEPS]);
  if (new Set(perm).size !== m) return null;
  const components = cyclesOf(perm);
  const turns = (i: number, j: number) => {
    let total = 0;
    for (let k = 1; k <= STEPS; k++) {
      const [a, b] = [sub(y[k - 1][i], y[k - 1][j]), sub(y[k][i], y[k][j])];
      total += Math.atan2(a.re * b.im - a.im * b.re, a.re * b.re + a.im * b.im);
    }
    return total / (2 * Math.PI);
  };
  let crossings = 0;
  const linking = components.map(() => components.map(() => 0));
  const home = ids.map((_, i) => components.findIndex((c) => c.includes(i)));
  for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) {
    const t = turns(i, j);
    crossings += 2 * t;
    if (home[i] !== home[j]) {
      linking[home[i]][home[j]] += t;
      linking[home[j]][home[i]] += t;
    }
  }
  const c = Math.round(crossings);
  return { y, components, linking: linking.map((r) => r.map(Math.round)), crossings: c, milnor: c - m + 1, size: Math.max(...y.flat().map(abs)) };
}
const mulInt = (p: Poly, k: number) => ({ n: p.n, t: new Map([...p.t].map(([key, t]) => [key, { e: t.e, c: { n: t.c.n * BigInt(k), d: t.c.d } }])) });
