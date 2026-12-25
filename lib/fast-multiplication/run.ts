/**
 * Fast matrix multiplication that really runs, counting every scalar multiplication and addition.
 * Matrices are square, side by side in Float64Arrays along the rows.
 */
import { STRASSEN, WINOGRAD, exponentOf, plainAdditions, rankOf, type Scheme } from './scheme';

export interface Tally {
  mul: number;
  add: number;
}

/** The ordinary method on blocks held inside larger arrays, in an order that suits the cache. */
function leaf(n: number, a: Float64Array, b: Float64Array, c: Float64Array, t: Tally) {
  c.fill(0, 0, n * n);
  for (let i = 0; i < n; i++)
    for (let k = 0; k < n; k++) {
      const x = a[i * n + k];
      const at = k * n;
      const to = i * n;
      for (let j = 0; j < n; j++) c[to + j] += x * b[at + j];
    }
  t.mul += n * n * n;
  t.add += n * n * (n - 1);
}

type Terms = readonly (readonly [index: number, coefficient: number])[];
interface Plan {
  side: number;
  u: Terms[];
  v: Terms[];
  /** For each block of the answer, the products it needs. */
  w: Terms[];
}
const plans = new Map<Scheme, Plan>();
function planOf(s: Scheme): Plan {
  let plan = plans.get(s);
  if (!plan) {
    const terms = (r: readonly number[]): Terms => r.flatMap((x, i) => (x ? [[i, x] as const] : []));
    plan = { side: s.n, u: s.u.map(terms), v: s.v.map(terms), w: Array.from({ length: s.m * s.p }, (_, c) => terms(s.w.map((r) => r[c]))) };
    plans.set(s, plan);
  }
  return plan;
}

function cut(n: number, side: number, x: Float64Array): Float64Array[] {
  const h = n / side;
  const out: Float64Array[] = [];
  for (let bi = 0; bi < side; bi++)
    for (let bj = 0; bj < side; bj++) {
      const y = new Float64Array(h * h);
      for (let i = 0; i < h; i++) y.set(x.subarray((bi * h + i) * n + bj * h, (bi * h + i) * n + bj * h + h), i * h);
      out.push(y);
    }
  return out;
}

function paste(n: number, side: number, blocks: readonly Float64Array[], x: Float64Array) {
  const h = n / side;
  blocks.forEach((y, q) => {
    const bi = Math.floor(q / side);
    const bj = q % side;
    for (let i = 0; i < h; i++) x.set(y.subarray(i * h, i * h + h), (bi * h + i) * n + bj * h);
  });
}

/** Σ coefficient × block. Reuses the block itself when there is only one term with coefficient 1. */
function combine(blocks: readonly Float64Array[], terms: Terms, size: number, t: Tally): Float64Array {
  if (terms.length === 1 && terms[0][1] === 1) return blocks[terms[0][0]];
  const y = new Float64Array(size);
  terms.forEach(([i, c], first) => {
    const x = blocks[i];
    if (c === 1) for (let e = 0; e < size; e++) y[e] += x[e];
    else if (c === -1) for (let e = 0; e < size; e++) y[e] -= x[e];
    else for (let e = 0; e < size; e++) y[e] += c * x[e];
    if (first) t.add += size;
  });
  return y;
}

function recurse(plan: Plan, n: number, a: Float64Array, b: Float64Array, c: Float64Array, stop: number, t: Tally) {
  if (n <= stop || n % plan.side) return leaf(n, a, b, c, t);
  const h = n / plan.side;
  const as = cut(n, plan.side, a);
  const bs = cut(n, plan.side, b);
  const products = plan.u.map((u, k) => {
    const y = new Float64Array(h * h);
    recurse(plan, h, combine(as, u, h * h, t), combine(bs, plan.v[k], h * h, t), y, stop, t);
    return y;
  });
  paste(n, plan.side, plan.w.map((w) => combine(products, w, h * h, t)), c);
}

/** Winograd's form with its sums shared, 15 block additions at each level. */
function winograd(n: number, a: Float64Array, b: Float64Array, c: Float64Array, stop: number, t: Tally) {
  if (n <= stop || n % 2) return leaf(n, a, b, c, t);
  const h = n / 2;
  const size = h * h;
  const [a11, a12, a21, a22] = cut(n, 2, a);
  const [b11, b12, b21, b22] = cut(n, 2, b);
  const op = (x: Float64Array, y: Float64Array, sign: 1 | -1) => {
    const z = new Float64Array(size);
    if (sign === 1) for (let e = 0; e < size; e++) z[e] = x[e] + y[e];
    else for (let e = 0; e < size; e++) z[e] = x[e] - y[e];
    t.add += size;
    return z;
  };
  const go = (x: Float64Array, y: Float64Array) => {
    const z = new Float64Array(size);
    winograd(h, x, y, z, stop, t);
    return z;
  };
  const s1 = op(a21, a22, 1);
  const s2 = op(s1, a11, -1);
  const s3 = op(a11, a21, -1);
  const s4 = op(a12, s2, -1);
  const t1 = op(b12, b11, -1);
  const t2 = op(b22, t1, -1);
  const t3 = op(b22, b12, -1);
  const t4 = op(t2, b21, -1);
  const p1 = go(a11, b11);
  const p5 = go(s1, t1);
  const u2 = op(p1, go(s2, t2), 1);
  const u3 = op(u2, go(s3, t3), 1);
  const c11 = op(p1, go(a12, b21), 1);
  const c12 = op(op(u2, p5, 1), go(s4, b22), 1);
  const c21 = op(u3, go(a22, t4), -1);
  paste(n, 2, [c11, c12, c21, op(u3, p5, 1)], c);
}

/**
 * Multiply two n × n matrices with a scheme used on blocks, switching to the ordinary method when a block
 * is `stop` wide or narrower, or cannot be cut evenly. Pass null for the ordinary method throughout.
 */
export function runScheme(s: Scheme | null, n: number, a: Float64Array, b: Float64Array, stop = 1): { c: Float64Array; tally: Tally } {
  const c = new Float64Array(n * n);
  const tally = { mul: 0, add: 0 };
  if (!s) leaf(n, a, b, c, tally);
  else if (s === WINOGRAD) winograd(n, a, b, c, stop, tally);
  else recurse(planOf(s), n, a, b, c, stop, tally);
  return { c, tally };
}

/** The same counts by formula, for sizes too large to run. */
export function countWork(side: number, products: number, additions: number, n: number, stop = 1): Tally {
  if (n <= stop || n % side) return { mul: n ** 3, add: n * n * (n - 1) };
  const inner = countWork(side, products, additions, n / side, stop);
  return { mul: products * inner.mul, add: products * inner.add + additions * (n / side) ** 2 };
}

export interface Method {
  id: string;
  name: string;
  side: number;
  products: number;
  additions: number;
  scheme: Scheme | null;
}

export function methodFrom(id: string, name: string, s: Scheme): Method {
  return { id, name, side: s.n, products: rankOf(s), additions: s === WINOGRAD ? 15 : plainAdditions(s), scheme: s };
}

export const ORDINARY: Method = { id: 'ordinary', name: 'Ordinary', side: 2, products: 8, additions: 4, scheme: null };
export const STRASSEN_METHOD = methodFrom('strassen', 'Strassen', STRASSEN);
export const WINOGRAD_METHOD = methodFrom('winograd', 'Winograd', WINOGRAD);

export const methodExponent = (m: Method): number => (m.scheme ? exponentOf(m.side, m.side, m.side, m.products) : 3);

/** Choose the best stopping size by formula: the smallest total work over all depths of recursion. */
export function bestDepth(side: number, products: number, additions: number, n: number): { depth: number; work: number; plain: number } {
  const total = (t: Tally) => t.mul + t.add;
  const plain = total(countWork(side, products, additions, n, n));
  let best = { depth: 0, work: plain, plain };
  let size = n;
  for (let d = 1; size % side === 0 && size >= side; d++) {
    size /= side;
    const work = total(countWork(side, products, additions, n, size));
    if (work < best.work) best = { depth: d, work, plain };
  }
  return best;
}

/** The smallest power side^L at which some depth of recursion does less total work than the ordinary method, if L ≤ 40. */
export function firstWin(side: number, products: number, additions: number): { levels: number; n: number } | null {
  if (products >= side ** 3) return null;
  for (let levels = 1; levels <= 40; levels++) {
    const n = side ** levels;
    const { work, plain } = bestDepth(side, products, additions, n);
    if (work < plain) return { levels, n };
  }
  return null;
}

/** The first even size at which one step of a 2 × 2 scheme does less total work than the ordinary method. */
export function oneStepCrossover(additions: number): number {
  for (let n = 2; ; n += 2) {
    const h = n / 2;
    if (7 * (2 * h ** 3 - h * h) + additions * h * h < 2 * n ** 3 - n * n) return n;
  }
}

/** A matrix of small whole numbers from a generator. */
export function randomMatrix(n: number, rand: () => number, size = 9): Float64Array {
  return Float64Array.from({ length: n * n }, () => Math.floor(rand() * (2 * size + 1)) - size);
}
